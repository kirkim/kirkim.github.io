"""verify_export.py fixture 테스트. 임시 디렉터리에 작은 out/을 만들어 성공·의도적 실패를 확인한다.

실행: cd web && python3 -m unittest discover -s scripts -p "test_*.py"
"""

import os
import shutil
import tempfile
import unittest
import urllib.parse

from verify_export import verify

SITE = "https://example.test"
HANGUL = urllib.parse.quote("한글 글")


def sitemap(paths):
    urls = "".join(f"<url><loc>{SITE}{p}</loc></url>" for p in paths)
    return f'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{urls}</urlset>'


def feed(items):
    body = "".join(
        f"<item><title>A &amp; B</title><description>&lt;p&gt;x&lt;/p&gt;</description>"
        f"<link>{SITE}{link}</link><guid isPermaLink=\"true\">{SITE}{guid}</guid></item>"
        for link, guid in items
    )
    return f'<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>T</title>{body}</channel></rss>'


GOOD_FEED = [
    ("/posts/c/inout/filefunc(1)/", "/c/2021/02/17/filefunc(1).html"),
    (f"/posts/etc/{HANGUL}/", f"/etc/2022/01/01/{HANGUL}.html"),
]


class VerifyExportTest(unittest.TestCase):
    def setUp(self):
        self.out = tempfile.mkdtemp(prefix="verify-export-")
        for rel in ["index.html", "category/c/index.html", "posts/c/inout/filefunc(1)/index.html", "posts/etc/한글 글/index.html"]:
            self.write(rel, "<!doctype html>")
        self.write("robots.txt", f"User-Agent: *\nAllow: /\n\nSitemap: {SITE}/sitemap.xml\n")
        self.write("sitemap.xml", sitemap(["/", "/category/c/", "/posts/c/inout/filefunc(1)/", f"/posts/etc/{HANGUL}/"]))
        self.write("feed.xml", feed(GOOD_FEED))

    def tearDown(self):
        shutil.rmtree(self.out)

    def write(self, rel, body):
        path = os.path.join(self.out, rel)
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, "w", encoding="utf-8") as f:
            f.write(body)

    def assert_fails(self, needle):
        problems, _ = verify(self.out, SITE)
        self.assertTrue(any(needle in p for p in problems), f"'{needle}' 없음: {problems}")

    def test_good_out_passes(self):
        self.assertEqual(verify(self.out, SITE)[0], [])

    def test_sitemap_missing(self):
        os.remove(os.path.join(self.out, "sitemap.xml"))
        self.assert_fails("sitemap.xml: 파일 없음")

    def test_sitemap_broken_xml(self):
        self.write("sitemap.xml", "<urlset><url><loc>x</loc></urlset>")
        self.assert_fails("sitemap.xml: XML 파싱 실패")

    def test_sitemap_duplicate(self):
        self.write("sitemap.xml", sitemap(["/", "/category/c/", "/category/c/"]))
        self.assert_fails("중복 URL")

    def test_sitemap_missing_html(self):
        os.remove(os.path.join(self.out, "category/c/index.html"))
        self.assert_fails("파일 없음: https://example.test/category/c/")

    def test_sitemap_other_host(self):
        self.write("sitemap.xml", sitemap(["/"]).replace(SITE, "https://other.test"))
        self.assert_fails("HTML 경로가 아님")

    def test_sitemap_wrong_root(self):
        self.write("sitemap.xml", "<urlset><url><loc>https://example.test/</loc></url></urlset>")
        self.assert_fails("<urlset>이 아님")

    def test_sitemap_url_without_loc(self):
        self.write("sitemap.xml", sitemap(["/"]).replace("</urlset>", "<url></url></urlset>"))
        self.assert_fails("<loc>가 정확히 1개가 아님")

    def test_sitemap_query_fragment_non_html(self):
        for bad in ["/?a=1", "/category/c/#x", "/feed.xml"]:
            self.write("sitemap.xml", sitemap(["/", bad]))
            self.assert_fails("HTML 경로가 아님")

    def test_feed_wrong_structure(self):
        self.write("feed.xml", "<feed><item/></feed>")
        self.assert_fails("rss version")
        self.write("feed.xml", '<rss version="2.0"><item/></rss>')
        self.assert_fails("<channel>이 1개가 아님")

    def test_robots_sitemap_url(self):
        self.write("robots.txt", "Sitemap: https://other.test/sitemap.xml\n")
        self.assert_fails("robots.txt: 'Sitemap:")

    def test_feed_broken_xml(self):
        self.write("feed.xml", '<rss version="2.0"><channel><item><description><p>raw</description></item></channel></rss>')
        self.assert_fails("feed.xml: XML 파싱 실패")

    def test_feed_no_items(self):
        self.write("feed.xml", feed([]))
        self.assert_fails("<item> 없음")

    def test_feed_duplicate_guid(self):
        self.write("feed.xml", feed([GOOD_FEED[0], (GOOD_FEED[1][0], GOOD_FEED[0][1])]))
        self.assert_fails("중복 guid")

    def test_feed_link_missing_post(self):
        os.remove(os.path.join(self.out, "posts/c/inout/filefunc(1)/index.html"))
        self.assert_fails("<link>: 파일 없음")

    def test_feed_link_not_post(self):
        self.write("feed.xml", feed([("/category/c/", GOOD_FEED[0][1])]))
        self.assert_fails("글 상세")


if __name__ == "__main__":
    unittest.main()
