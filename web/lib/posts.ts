import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { legacyPostAliasRedirects } from "./legacy-post-aliases.ts";

const POSTS_DIR = path.join(process.cwd(), "content", "posts");

export interface Post {
  /** 새 URL 세그먼트, 예: ["42seoul","gnl","gnl_util_func"] */
  slug: string[];
  slugPath: string;
  /** front matter categories (없으면 최상위 폴더) */
  category: string;
  title: string;
  subtitle: string;
  /** 파일명에서 뽑은 YYYY-MM-DD (Jekyll URL 기준과 동일) */
  date: string;
  tags: string[];
  /** 구 Jekyll URL, 예: /c/2021/02/18/title.html */
  oldPath: string;
  filePath: string;
}

const FILENAME_RE = /^(\d{4})-(\d{2})-(\d{2})-(.+)\.md$/;

function listMarkdownFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listMarkdownFiles(full));
    else if (entry.isFile() && entry.name.endsWith(".md")) out.push(full);
  }
  return out;
}

function toTags(v: unknown): string[] {
  if (Array.isArray(v)) return v.map(String);
  if (typeof v === "string") return v.split(/[,\s]+/).filter(Boolean);
  return [];
}

function firstCategory(v: unknown, fallback: string): string {
  if (typeof v === "string" && v.trim()) return v.trim();
  if (Array.isArray(v) && v.length) return String(v[0]).trim();
  return fallback;
}

/**
 * 구 Jekyll URL의 날짜는 front matter date(+0900)의 **UTC 날짜** 기준이다.
 * (파일명 날짜=KST라 00~09시 글은 하루 어긋남 → 라이브 sitemap과 UTC가 165/165 일치)
 * 파싱 실패 시 fallback(파일명 날짜) 사용.
 */
function utcYmd(
  fmDate: unknown,
  fallback: { y: string; m: string; d: string },
): { y: string; m: string; d: string } {
  let dt: Date | null = null;
  if (fmDate instanceof Date && !Number.isNaN(fmDate.valueOf())) {
    dt = fmDate;
  } else if (typeof fmDate === "string") {
    const parsed = new Date(fmDate);
    if (!Number.isNaN(parsed.valueOf())) dt = parsed;
  }
  if (!dt) return fallback;
  return {
    y: String(dt.getUTCFullYear()),
    m: String(dt.getUTCMonth() + 1).padStart(2, "0"),
    d: String(dt.getUTCDate()).padStart(2, "0"),
  };
}

let cache: Post[] | null = null;

export function getAllPosts(): Post[] {
  if (cache) return cache;
  const posts: Post[] = [];
  for (const filePath of listMarkdownFiles(POSTS_DIR)) {
    const rel = path.relative(POSTS_DIR, filePath);
    const relDir = path.dirname(rel);
    const base = path.basename(rel);
    const m = base.match(FILENAME_RE);
    if (!m) continue;
    const [, y, mm, dd, titlePart] = m;

    const { data } = matter(fs.readFileSync(filePath, "utf8"));
    const dirSegs = relDir === "." ? [] : relDir.split(path.sep);
    const category = firstCategory(data.categories, dirSegs[0] ?? "etc");
    const slug = [...dirSegs, titlePart];
    // 표시용 날짜는 파일명(KST) 기준, 구 URL 날짜는 UTC 기준
    const u = utcYmd(data.date, { y, m: mm, d: dd });

    posts.push({
      slug,
      slugPath: slug.join("/"),
      category,
      title: typeof data.title === "string" ? data.title : titlePart,
      subtitle: typeof data.subtitle === "string" ? data.subtitle : "",
      date: `${y}-${mm}-${dd}`,
      tags: toTags(data.tags),
      oldPath: `/${category}/${u.y}/${u.m}/${u.d}/${titlePart}.html`,
      filePath,
    });
  }
  posts.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  cache = posts;
  return posts;
}

export function getPostBySlug(slug: string[]): Post | undefined {
  const target = slug.join("/");
  return getAllPosts().find((p) => p.slugPath === target);
}

export function getPostBody(post: Post): string {
  return matter(fs.readFileSync(post.filePath, "utf8")).content;
}

/**
 * 구 Jekyll URL → 새 경로 매핑 (리다이렉트·본문 링크 변환용).
 * 글마다 현재 구 주소(oldPath) 1개 + 카테고리 변경 전 주소의 명시 별칭(legacy-post-aliases.ts).
 * RSS GUID 등 "글의 대표 구 주소"가 필요한 곳은 이 목록이 아니라 Post.oldPath를 쓴다.
 */
export function getRedirects(): { source: string; destination: string }[] {
  const posts = getAllPosts();
  return [
    ...posts.map((p) => ({
      source: p.oldPath,
      destination: `/posts/${p.slugPath}`,
    })),
    ...legacyPostAliasRedirects(posts),
  ];
}

/** 카테고리 목록 (글 수 내림차순) */
export function getCategories(): { name: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const p of getAllPosts()) {
    counts.set(p.category, (counts.get(p.category) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);
}

export function getPostsByCategory(category: string): Post[] {
  return getAllPosts().filter((p) => p.category === category);
}
