"""Pages artifact 업로드 직전, 정적 산출물(out/)의 sitemap·robots·RSS 배포 계약을 검사한다.

실패하면 exit 1 → CI가 artifact를 올리지 않는다. Python 3 표준 라이브러리만 쓴다.
데이터 개수는 검사하지 않는다(글 수가 바뀌어도 그대로 동작).

- sitemap.xml: XML 파싱, 루트 <urlset> 바로 아래 <url>마다 <loc> 1개, 1개 이상, 중복 URL 없음, 각 URL이 out/의 HTML 실파일로 열림
- robots.txt: `Sitemap: <운영 주소>/sitemap.xml` 줄
- feed.xml: XML 파싱, <rss version="2.0"> > <channel> > <item> 1개 이상, <link>가 out/의 글 상세 HTML로 열림, <guid> 중복 없음
  (guid는 구 Jekyll 주소 보존이 목적이라 중복만 본다)

일부러 보지 않는 것: HTML 본문 링크·iframe, 이미지 개수(macOS/Linux NFC·NFD 차이).
홈·글·이미지 실파일·symlink 검사는 CI의 기존 셸 단계가 맡는다.

실행: cd web && python3 scripts/verify_export.py out https://kirkim.github.io
운영 주소 인자는 lib/site-config.ts의 siteConfig.url과 같아야 한다.
"""

import os
import sys
import urllib.parse
import xml.etree.ElementTree as ET

SITEMAP_NS = "{http://www.sitemaps.org/schemas/sitemap/0.9}"


def url_to_file(url, site_url, out_dir):
    """운영 URL → out/ 파일 경로. `/a/b/` → a/b/index.html.
    운영 주소 밖, query·fragment 포함, HTML 경로(`/`로 끝나거나 `.html`)가 아니면 None."""
    base = site_url.rstrip("/")
    if not url.startswith(base + "/"):
        return None
    parts = urllib.parse.urlsplit(url[len(base):])
    if parts.query or parts.fragment or "?" in url or "#" in url:
        return None
    path = urllib.parse.unquote(parts.path)
    rel = path.lstrip("/")
    if path.endswith("/"):
        rel += "index.html"
    elif not path.endswith(".html"):
        return None
    full = os.path.normpath(os.path.join(out_dir, rel))
    if os.path.commonpath([full, os.path.normpath(out_dir)]) != os.path.normpath(out_dir):
        return None
    return full


def parse(out_dir, name, problems):
    path = os.path.join(out_dir, name)
    if not os.path.isfile(path):
        problems.append(f"{name}: 파일 없음")
        return None
    try:
        return ET.parse(path).getroot()
    except ET.ParseError as e:
        problems.append(f"{name}: XML 파싱 실패: {e}")
        return None


def check_target(label, url, site_url, out_dir, problems):
    full = url_to_file(url, site_url, out_dir)
    if full is None:
        problems.append(f"{label}: 운영 주소({site_url}) 아래 query·fragment 없는 HTML 경로가 아님: {url}")
    elif not os.path.isfile(full):
        problems.append(f"{label}: 파일 없음: {url} → {os.path.relpath(full, out_dir)}")


def check_sitemap(out_dir, site_url, problems):
    root = parse(out_dir, "sitemap.xml", problems)
    if root is None:
        return 0
    if root.tag != SITEMAP_NS + "urlset":
        problems.append(f"sitemap.xml: 루트가 sitemap 0.9 <urlset>이 아님: {root.tag}")
        return 0
    locs = []
    for idx, url in enumerate(root.findall(SITEMAP_NS + "url")):
        loc = url.findall(SITEMAP_NS + "loc")
        if len(loc) != 1 or not (loc[0].text or "").strip():
            problems.append(f"sitemap.xml url[{idx}]: <loc>가 정확히 1개가 아님(또는 비어 있음)")
            continue
        locs.append(loc[0].text.strip())
    if not locs:
        problems.append("sitemap.xml: <url><loc> 없음")
    seen = set()
    for loc in locs:
        if loc in seen:
            problems.append(f"sitemap.xml: 중복 URL: {loc}")
            continue
        seen.add(loc)
        check_target("sitemap.xml", loc, site_url, out_dir, problems)
    return len(locs)


def check_robots(out_dir, site_url, problems):
    path = os.path.join(out_dir, "robots.txt")
    if not os.path.isfile(path):
        problems.append("robots.txt: 파일 없음")
        return
    expected = site_url.rstrip("/") + "/sitemap.xml"
    with open(path, encoding="utf-8") as f:
        values = [
            line.split(":", 1)[1].strip()
            for line in f
            if line.lower().startswith("sitemap:")
        ]
    if expected not in values:
        problems.append(f"robots.txt: 'Sitemap: {expected}' 없음 (현재: {values or '없음'})")


def check_feed(out_dir, site_url, problems):
    root = parse(out_dir, "feed.xml", problems)
    if root is None:
        return 0
    if root.tag != "rss" or root.get("version") != "2.0":
        problems.append(f"feed.xml: 루트가 <rss version=\"2.0\">이 아님: {root.tag}")
        return 0
    channels = root.findall("channel")
    if len(channels) != 1:
        problems.append(f"feed.xml: <rss> 바로 아래 <channel>이 1개가 아님({len(channels)}개)")
        return 0
    items = channels[0].findall("item")
    if not items:
        problems.append("feed.xml: <item> 없음")
    post_prefix = site_url.rstrip("/") + "/posts/"
    guids = set()
    for idx, item in enumerate(items):
        label = f"feed.xml item[{idx}]"
        link = (item.findtext("link") or "").strip()
        guid = (item.findtext("guid") or "").strip()
        if not link.startswith(post_prefix):
            problems.append(f"{label}: <link>가 글 상세({post_prefix}...)가 아님: {link or '없음'}")
        else:
            check_target(f"{label} <link>", link, site_url, out_dir, problems)
        if not guid:
            problems.append(f"{label}: <guid> 없음")
        elif guid in guids:
            problems.append(f"{label}: 중복 guid: {guid}")
        guids.add(guid)
    return len(items)


def verify(out_dir, site_url):
    problems = []
    sitemap_count = check_sitemap(out_dir, site_url, problems)
    check_robots(out_dir, site_url, problems)
    feed_count = check_feed(out_dir, site_url, problems)
    return problems, f"sitemap URL {sitemap_count}개, feed item {feed_count}개"


def main(argv):
    if len(argv) != 3:
        print("사용법: python3 scripts/verify_export.py <out 디렉터리> <운영 주소>", file=sys.stderr)
        return 2
    out_dir, site_url = argv[1], argv[2]
    if not os.path.isdir(out_dir):
        print(f"[verify-export] out 디렉터리 없음: {out_dir}", file=sys.stderr)
        return 1
    problems, summary = verify(out_dir, site_url)
    if problems:
        print(f"[verify-export] 실패 {len(problems)}건 ({summary}):", file=sys.stderr)
        for p in problems[:50]:
            print(f"  - {p}", file=sys.stderr)
        if len(problems) > 50:
            print(f"  … 외 {len(problems) - 50}건", file=sys.stderr)
        return 1
    print(f"[verify-export] 통과: {summary}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
