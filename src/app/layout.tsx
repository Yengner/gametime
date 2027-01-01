import type { Metadata } from "next";
import localFont from "next/font/local";
import Link from "next/link";
import "./globals.css";

const inter = localFont({ src: "./fonts/inter.woff2", weight: "100 900", variable: "--font-inter" });
const barlow = localFont({ src: "./fonts/barlow-condensed-bold.woff2", weight: "700", variable: "--font-barlow" });

export const metadata: Metadata = {
  title: "GameTime",
  description: "Scores and play-by-play",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${barlow.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <header className="border-b border-slate-800 px-4">
          <Link href="/" className="mx-auto flex min-h-14 max-w-xl items-center font-display text-2xl uppercase tracking-wide text-lime-300">
            GameTime
          </Link>
        </header>
        <main className="mx-auto w-full max-w-xl flex-1 px-4 py-6">{children}</main>
        <footer className="px-4 py-6 text-center text-sm text-slate-400">
          Data from{" "}
          <a href="https://github.com/nflverse/nflverse-data" className="underline">
            nflverse
          </a>
          ,{" "}
          <a href="https://creativecommons.org/licenses/by/4.0/" className="underline">
            CC BY 4.0
          </a>
        </footer>
      </body>
    </html>
  );
}
