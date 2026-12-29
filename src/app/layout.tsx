import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "GameTime",
  description: "Scores and play-by-play",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col font-sans">
        <main className="mx-auto w-full max-w-xl flex-1 px-4 py-6">{children}</main>
        <footer className="px-4 py-6 text-center text-sm text-zinc-400">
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
