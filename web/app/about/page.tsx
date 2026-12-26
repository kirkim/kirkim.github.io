import type { Metadata } from "next";
import { StaticPage } from "@/app/_components/StaticPage";
import { getSitePage } from "@/lib/site-pages";

/** 구 Jekyll about.md를 옮긴 독립 페이지. 정적 export 결과는 out/about/index.html. */
export const metadata: Metadata = {
  title: "About · KirKim",
  alternates: { canonical: "/about/" },
};

export default async function AboutPage() {
  const page = await getSitePage("about");
  return <StaticPage title={page.title} html={page.html} />;
}
