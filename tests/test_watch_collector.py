"""Offline regression tests for the actual RSS/Atom collector."""
import contextlib
import importlib.util
import io
import unittest
from pathlib import Path
spec=importlib.util.spec_from_file_location("watch",Path(__file__).resolve().parents[1]/"scripts/update-watch.py")
watch=importlib.util.module_from_spec(spec);spec.loader.exec_module(watch)
src=next(s for s in watch.SOURCES if s["id"]=="judiciary")
class CollectorTests(unittest.TestCase):
 def test_atom_date_and_safe_html(self):
  xml=b'''<feed xmlns="http://www.w3.org/2005/Atom"><entry><title>Example &amp; decision</title><link rel="alternate" type="application/xml" href="https://www.judiciary.uk/a.xml"/><link rel="alternate" type="text/html" href="https://www.judiciary.uk/a#part"/><updated>2026-12-20T12:00:00+01:00</updated></entry></feed>'''
  item=watch.parse(xml,src)[0];self.assertEqual(item["url"],"https://www.judiciary.uk/a");self.assertEqual(item["published"],"2026-12-20T11:00:00Z");self.assertEqual(item["dateKind"],"updated")
 def test_rss_dedup_and_date(self):
  xml=b'''<rss><channel><item><title>Older</title><link>https://www.judiciary.uk/a</link><pubDate>Sat, 19 Dec 2026 10:00:00 GMT</pubDate></item><item><title>Newer</title><link>https://www.judiciary.uk/a</link><pubDate>Sun, 20 Dec 2026 10:00:00 GMT</pubDate></item><item><title>Bad</title><link>https://evil.example/a</link><pubDate>Sun, 20 Dec 2026 10:00:00 GMT</pubDate></item></channel></rss>'''
  out=watch.parse(xml,src);self.assertEqual(len(out),1);self.assertEqual(out[0]["title"],"Newer");self.assertEqual(out[0]["dateKind"],"published")
 def test_block_dtd_and_nonfeed(self):
  for xml in [b'<!DOCTYPE rss [<!ENTITY foo "x">]><rss/>',b'<html/>',b'<rss/>']:
   with self.assertRaises(ValueError):watch.parse(xml,src)
 def test_https_upgrade_only_legacy_legislation(self):
  legislation=next(s for s in watch.SOURCES if s["id"]=="legislation")
  self.assertEqual(watch.article_url("http://www.legislation.gov.uk/ukpga/2026/31",legislation),"https://www.legislation.gov.uk/ukpga/2026/31")
  self.assertEqual(watch.article_url("http://www.judiciary.uk/a",src),"")
  self.assertEqual(watch.article_url("http://evil.example/a",legislation),"")
 def test_archives_on_success_and_failure(self):
  now="2026-12-26T00:00:00Z";last="2026-12-25T00:00:00Z"
  older={"source":src["id"],"title":"Prior","url":"https://www.judiciary.uk/older","published":"2026-12-23T00:00:00Z"}
  old={"articles":[older],"checkedAt":last}
  fresh={"source":src["id"],"title":"New","url":"https://www.judiciary.uk/new","published":"2026-12-26T00:00:00Z","dateKind":"published"}
  merged=watch.merge_entries(old,src,[fresh],now,last);self.assertEqual([x["lastSeen"] for x in merged],[now,last])
  fail=watch.merge_entries(old,src,None,now,last);self.assertEqual(fail[0]["lastSeen"],last)
 def test_archive_bound(self):
  old={"articles":[{"source":src["id"],"title":str(i),"url":f"https://www.judiciary.uk/t{i}","published":f"2026-12-{i:02}T00:00:00Z"} for i in range(1,29)],"checkedAt":"2026-12-29T00:00:00Z"}
  items=watch.merge_entries(old,src,[],old["checkedAt"],old["checkedAt"]);self.assertEqual(len(items),20);self.assertEqual(items[0]["title"],"28")
 def test_collect_partial_failure(self):
  now="2026-12-26T00:00:00Z";last="2026-12-25T00:00:00Z"
  old={"articles":[{"source":"judiciary","title":"Prior","url":"https://www.judiciary.uk/older","published":last}],"checkedAt":last,"sources":{"judiciary":{"status":"ok","lastSuccess":last}}}
  def fetcher(s):
   if s["id"]=="wto":return [{"source":s["id"],"title":"New","url":"https://www.wto.org/english/news_e/new.htm","published":now}]
   raise ValueError("fixture failure")
  with contextlib.redirect_stdout(io.StringIO()),contextlib.redirect_stderr(io.StringIO()):data,n=watch.collect(old,now,fetcher)
  self.assertEqual(n,1);self.assertEqual(data["sources"]["judiciary"]["lastSuccess"],last);self.assertEqual(data["sources"]["wto"]["status"],"ok");self.assertEqual(len(data["articles"]),2)
if __name__=="__main__":unittest.main()
