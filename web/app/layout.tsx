import type { Metadata } from "next";
import { siteConfig } from "@/lib/site-config";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import { getCategories } from "@/lib/posts";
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
  title: siteConfig.title,
  description: siteConfig.description,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const categories = getCategories();
  return (
    <html
      lang={siteConfig.lang}
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <header className="border-b border-zinc-200 dark:border-zinc-800">
          <div className="mx-auto flex w-full max-w-3xl flex-wrap items-center gap-x-4 gap-y-1 px-5 py-4">
            <Link href="/" className="text-lg font-bold tracking-tight">
              KirKim
            </Link>
            <nav className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-zinc-500">
              {categories.map((c) => (
                <Link
                  key={c.name}
                  href={`/category/${c.name}`}
                  className="hover:text-zinc-900 dark:hover:text-zinc-100"
                >
                  {c.name}
                </Link>
              ))}
            </nav>
          </div>
        </header>

        <div className="flex-1">{children}</div>

        <footer className="border-t border-zinc-200 py-6 text-center text-xs text-zinc-500 dark:border-zinc-800">
          © {new Date().getFullYear()} KirKim
        </footer>
      </body>
    </html>
  );
}
