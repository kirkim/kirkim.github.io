import type { Metadata, Viewport } from "next";
import { siteConfig } from "@/lib/site-config";
import { Geist, Geist_Mono } from "next/font/google";
import { SiteHeader } from "@/app/_components/SiteHeader";
import { SiteFooter } from "@/app/_components/SiteFooter";
import { getAllPosts, getCategories } from "@/lib/posts";
import { buildCategoryMenu } from "@/lib/taxonomy";
import { GoogleIntegrations } from "@/app/_components/GoogleIntegrations";
import { googleIntegrations } from "@/lib/google-integrations";
import { ServiceWorkerRegister } from "@/app/_components/ServiceWorkerRegister";
import { pwa } from "@/lib/pwa";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  // canonical 같은 URL 메타데이터를 상대 경로로 쓰면 이 주소 기준의 절대 URL이 된다
  metadataBase: new URL(siteConfig.url),
  title: siteConfig.title,
  description: siteConfig.description,
  // 구 Jekyll `_includes/head.html`의 Search Console 소유권 확인 meta를 그대로 유지한다
  verification: { google: googleIntegrations.searchConsoleVerification },
  // iOS 홈 화면 추가 아이콘. manifest 아이콘과 같은 브랜드 로고를 쓴다.
  icons: { apple: pwa.icons[0].src },
};

// 브라우저 UI(주소창·설치 앱 제목 표시줄) 색. 라이트/다크 바탕 토큰과 맞춘다.
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: pwa.colors.lightBackground },
    { media: "(prefers-color-scheme: dark)", color: pwa.colors.darkBackground },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const categories = buildCategoryMenu(getAllPosts(), getCategories());
  return (
    <html
      lang={siteConfig.lang}
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-background text-foreground">
        {/*
          RSS 발견 링크. metadata.alternates.types에 두면 alternates(canonical)를 따로 정한
          카테고리·아카이브 페이지에서 객체째 덮어써져 사라진다(얕은 병합).
          React 19는 <link>를 어디서 렌더링해도 <head>로 옮기므로 모든 페이지에 하나씩 붙는다.
        */}
        <link
          rel="alternate"
          type="application/rss+xml"
          title={siteConfig.title}
          href={`${siteConfig.url}/feed.xml`}
        />
        <SiteHeader categories={categories} />
        <div className="flex-1">{children}</div>
        <SiteFooter />
        <GoogleIntegrations />
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
