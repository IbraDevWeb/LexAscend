#!/usr/bin/env python3
"""Collect official RSS/Atom headlines; retain a bounded, dated local archive.
A failed source never replaces the last successful articles with synthetic data.
"""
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
LIMIT = 12
RETAIN = 20
MAX_BYTES = 8_000_000

def iso(value):
    return value.astimezone(dt.timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z")

def date(value):
    if not value:
        raise ValueError("missing date")
    try:
        stamp = dt.datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError:
        stamp = email.utils.parsedate_to_datetime(value)
    if stamp.tzinfo is None:
        # A timestamp lacking an explicit timezone is not reliably comparable.
        raise ValueError("missing timezone")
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
    # Atom frequently includes alternate XML, RDF and PDF links. Prefer HTML,
    # then the untyped alternate; RSS link elements have no type.
    candidates = []
    for child in node:
        if child.tag.split("}")[-1] == "link" and child.get("rel", "alternate") == "alternate":
            mime = child.get("type", "")
            href = child.get("href") or (child.text or "").strip()
            if href and mime in ("", "text/html", "application/xhtml+xml"):
                candidates.append((0 if mime == "text/html" else 1, href))
    return min(candidates, key=lambda x:x[0])[1] if candidates else ""

def safe_url(url, hosts):
    try:
        p = urllib.parse.urlsplit(url)
        return p.scheme == "https" and p.hostname in hosts and not p.username and not p.password and p.port in (None, 443) and p.path not in ("", "/")
    except ValueError:
        return False

def article_url(raw, source):
    if not raw:
        return ""
    url = urllib.parse.urljoin(source["feed"], raw)
    p = urllib.parse.urlsplit(url)
    # Legislation.gov.uk still emits legacy http links; its official HTTPS
    # endpoint is verified. Never upgrade or accept any other arbitrary host.
    if source.get("upgradeHttp") and p.scheme=="http" and p.hostname==source["host"] and not p.username and not p.password and p.port is None:
        p = p._replace(scheme="https")
    url = urllib.parse.urlunsplit(p._replace(fragment=""))
    return url if safe_url(url, {source["host"]}) else ""

def parse(data, source):
    if len(data)>MAX_BYTES or b"<!DOCTYPE" in data.upper() or b"<!ENTITY" in data.upper():
        raise ValueError("invalid or oversized XML")
    root = ET.fromstring(data)
    if root.tag.split("}")[-1] not in ("rss", "feed", "RDF"):
        raise ValueError("not RSS/Atom")
    result = {}
    for node in root.iter():
        if node.tag.split("}")[-1] not in ("item", "entry"):
            continue
        try:
            url = article_url(link(node), source)
        except ValueError:
            continue
        if not url:
            continue
        title = " ".join(re.sub(r"<[^>]*>", "", html.unescape(field(node, "title"))).split())
        if not title or len(title)>500:
            continue
        # The source controls the timestamp; we record which field was used.
        published = field(node, "pubDate", "published", "date")
        updated = field(node, "updated")
        stamp = published or updated
        kind = "published" if field(node,"pubDate","published") else "dated" if published else "updated"
        try:
            timestamp = date(stamp)
        except (ValueError,TypeError,OverflowError):
            continue
        entry = {"source":source["id"],"title":title,"url":url,"published":timestamp,"dateKind":kind}
        if url not in result or result[url]["published"]<timestamp:
            result[url]=entry
    if not result:
        raise ValueError("no valid entries")
    return sorted(result.values(),key=lambda x:(x["published"],x["url"]),reverse=True)[:LIMIT]

class SafeRedirect(urllib.request.HTTPRedirectHandler):
    def __init__(self, hosts):
        self.hosts=hosts
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if not safe_url(newurl,self.hosts):
            raise ValueError("unexpected redirect")
        return super().redirect_request(req,fp,code,msg,headers,newurl)

def fetch(source):
    hosts=set(source.get("feedHosts",[source["host"]]))
    if not safe_url(source["feed"],hosts):
        raise ValueError("invalid configured feed")
    request=urllib.request.Request(source["feed"],headers={"User-Agent":"LexAscend-RSS/0.12 (+https://github.com/IbraDevWeb/LexAscend)","Accept":"application/rss+xml, application/atom+xml, application/xml, text/xml, */*"})
    opener=urllib.request.build_opener(SafeRedirect(hosts))
    with opener.open(request,timeout=18) as res:
        if not safe_url(res.geturl(),hosts):
            raise ValueError("unexpected redirect")
        data=res.read(MAX_BYTES+1)
    return parse(data,source)

def previous_entries(old,source):
    out={}
    for entry in old.get("articles",[]):
        if entry.get("source")!=source["id"]:
            continue
        try:
            url=article_url(entry.get("url",""),source)
            stamp=date(entry.get("published",""))
        except (TypeError,ValueError,OverflowError):
            continue
        title=entry.get("title","")
        if not url or not isinstance(title,str) or not title.strip() or len(title)>500:
            continue
        out[url]={k:v for k,v in entry.items() if k in ("source","title","url","published","dateKind","lastSeen")}
        out[url].update(url=url,published=stamp)
    return out

def merge_entries(old,source,entries,now,last_success):
    """entries=None denotes failure; current feed membership never fabricated."""
    saved=previous_entries(old,source)
    fallback_seen=last_success or old.get("checkedAt")
    for item in saved.values():
        if not item.get("lastSeen") and fallback_seen:
            item["lastSeen"]=fallback_seen
    current_urls=set()
    if entries is not None:
        for entry in entries:
            current_urls.add(entry["url"])
            saved[entry["url"]]={**entry,"lastSeen":now}
    order=lambda x:(x["published"],x["url"])
    active=sorted((saved[u] for u in current_urls),key=order,reverse=True)[:RETAIN]
    archive=sorted((v for u,v in saved.items() if u not in current_urls),key=order,reverse=True)[:max(0,RETAIN-len(active))]
    return sorted(active+archive,key=order,reverse=True)

def collect(old,now,fetcher=fetch):
    current={"version":1,"checkedAt":now,"sources":{},"articles":[]}
    successes=0
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as executor:
        futures={executor.submit(fetcher,src):src for src in SOURCES}
        for future in concurrent.futures.as_completed(futures):
            src=futures[future];sid=src["id"]
            last_success=old.get("sources",{}).get(sid,{}).get("lastSuccess")
            try:
                entries=future.result()
                status={"status":"ok","lastSuccess":now,"feedCount":len(entries)}
                successes+=1
                print(f"{sid}: {len(entries)} current entries")
            except Exception as exc:
                entries=None
                status={"status":"error","lastSuccess":last_success,"feedCount":0}
                print(f"{sid}: {type(exc).__name__}; prior entries retained",file=sys.stderr)
            collection=merge_entries(old,src,entries,now,last_success)
            current["sources"][sid]=status
            current["articles"].extend(collection)
    current["sources"]={k:current["sources"][k] for k in sorted(current["sources"])}
    current["articles"].sort(key=lambda x:(x["published"],x["url"]),reverse=True)
    return current,successes

def main():
    old=json.loads(OUT.read_text(encoding="utf-8")) if OUT.exists() else {"articles":[],"sources":{}}
    now=iso(dt.datetime.now(dt.timezone.utc))
    current,successes=collect(old,now)
    data=json.dumps(current,ensure_ascii=False,indent=2)+"\n"
    destinations=[OUT,ROOT/"watch.json"]
    if (ROOT/"dist").is_dir():
        destinations.append(ROOT/"dist/watch.json")
    for target in destinations:
        # Replace atomically to avoid serving a partially written JSON file.
        tmp=target.with_suffix(".json.tmp")
        tmp.write_text(data,encoding="utf-8")
        tmp.replace(target)
    return 0 if successes else 1

if __name__=="__main__":
    sys.exit(main())
