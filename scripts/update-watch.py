#!/usr/bin/env python3
"""Collect only titles, dates and links from official RSS/Atom feeds.
Retain last successful data on source-specific failure; run locally or in Actions."""
import concurrent.futures
import datetime as dt
import email.utils
import html
import json
import re
import sys
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "watch.json"
SOURCES = json.loads((ROOT / "src/data/watch-sources.json").read_text(encoding="utf-8"))
LIMIT = 8
MAX_BYTES = 8_000_000

def iso(value):
    return value.astimezone(dt.timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z")

def date(value):
    try:
        stamp = dt.datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError:
        stamp = email.utils.parsedate_to_datetime(value)
    if stamp.tzinfo is None:
        stamp = stamp.replace(tzinfo=dt.timezone.utc)
    return iso(stamp)

def field(node, *names):
    for name in names:
        for child in node:
            if child.tag.split("}")[-1] == name:
                val = "".join(child.itertext()).strip()
                if val:
                    return val
    return ""

def link(node):
    for child in node:
        if child.tag.split("}")[-1] == "link" and child.get("rel", "alternate") == "alternate":
            return child.get("href") or (child.text or "").strip()
    return ""

def safe_url(url, source):
    try:
        p = urllib.parse.urlsplit(url)
        return p.scheme == "https" and p.hostname == source["host"] and not p.username and not p.password and p.port in (None, 443) and p.path not in ("", "/")
    except ValueError:
        return False

def parse(data, source):
    root = ET.fromstring(data)
    if root.tag.split("}")[-1] not in ("rss", "feed", "RDF"):
        raise ValueError("not RSS/Atom")
    result = {}
    for node in root.iter():
        if node.tag.split("}")[-1] not in ("item", "entry"):
            continue
        url = urllib.parse.urljoin(source["feed"], link(node))
        if not safe_url(url, source):
            continue
        title = " ".join(html.unescape(re.sub(r"<[^>]*>", "", field(node, "title"))).split())
        if not title or len(title) > 500:
            continue
        try:
            published = date(field(node, "pubDate", "published", "date", "updated"))
        except (ValueError, TypeError, OverflowError):
            continue
        result[url] = {"source": source["id"], "title": title, "url": url, "published": published}
    if not result:
        raise ValueError("no valid entries")
    return sorted(result.values(), key=lambda x: x["published"], reverse=True)[:LIMIT]

def fetch(source):
    request = urllib.request.Request(source["feed"], headers={"User-Agent": "LexAscend-RSS/0.4 (+https://github.com/IbraDevWeb/LexAscend)", "Accept": "application/rss+xml, application/atom+xml, application/xml, text/xml, */*"})
    with urllib.request.urlopen(request, timeout=18) as res:
        if not safe_url(res.geturl(), source):
            raise ValueError("unexpected redirect")
        data = res.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES or b"<!DOCTYPE" in data.upper() or b"<!ENTITY" in data.upper():
        raise ValueError("invalid or oversized XML")
    return parse(data, source)

def main():
    old = json.loads(OUT.read_text(encoding="utf-8")) if OUT.exists() else {"articles": [], "sources": {}}
    now = iso(dt.datetime.now(dt.timezone.utc))
    current = {"version": 1, "checkedAt": now, "sources": {}, "articles": []}
    successes = 0
    with concurrent.futures.ThreadPoolExecutor(max_workers=5) as executor:
        futures = {executor.submit(fetch, src): src for src in SOURCES}
        for future in concurrent.futures.as_completed(futures):
            src = futures[future]
            sid = src["id"]
            try:
                entries = future.result()
                status = {"status": "ok", "lastSuccess": now}
                successes += 1
                print(f"{sid}: {len(entries)} entries")
            except Exception as exc:
                entries = [a for a in old["articles"] if a.get("source") == sid]
                status = {"status": "error", "lastSuccess": old.get("sources", {}).get(sid, {}).get("lastSuccess")}
                print(f"{sid}: {type(exc).__name__}; kept {len(entries)} prior entries", file=sys.stderr)
            current["sources"][sid] = status
            current["articles"].extend(entries)
    current["sources"] = {k: current["sources"][k] for k in sorted(current["sources"])}
    current["articles"].sort(key=lambda x: (x["published"], x["url"]), reverse=True)
    data = json.dumps(current, ensure_ascii=False, indent=2) + "\n"
    OUT.write_text(data, encoding="utf-8")
    (ROOT / "watch.json").write_text(data, encoding="utf-8")
    if (ROOT / "dist").is_dir():
        (ROOT / "dist/watch.json").write_text(data, encoding="utf-8")
    return 0 if successes else 1

if __name__ == "__main__":
    sys.exit(main())
