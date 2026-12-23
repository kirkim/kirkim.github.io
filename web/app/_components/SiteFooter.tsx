import { siteConfig } from "@/lib/site-config";

/** 모든 페이지 공통 푸터. */
export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-line">
      <div className="mx-auto flex w-full max-w-5xl flex-wrap justify-between gap-2 px-5 py-6 text-xs text-muted">
        <span>
          {siteConfig.title} · {siteConfig.description}
        </span>
        <span>© {new Date().getFullYear()} {siteConfig.title}</span>
      </div>
    </footer>
  );
}
