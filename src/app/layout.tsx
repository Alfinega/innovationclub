import type { Metadata, Viewport } from "next";
import "@fontsource-variable/ubuntu-sans/wght.css";
import "@fontsource-variable/jetbrains-mono/wght.css";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Innovation Club — Alffy (Alfinega)", template: "%s — Innovation Club" },
  description:
    "A computing club for secondary school students in Uganda. Six trimesters, and in each one you build something that works. By Alffy (Alfinega), Kampala.",
};
export const viewport: Viewport = {
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#f3f7fd" }, { media: "(prefers-color-scheme: dark)", color: "#0b1427" }],
};

/** Runs before anything is drawn, so nobody sees a flash of the wrong colours. */
const LOOK = `(function(){var m=document.cookie.match(/(?:^|; )look=(light|dark)/);if(m?m[1]==="dark":matchMedia("(prefers-color-scheme: dark)").matches)document.documentElement.classList.add("dark")})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html data-scroll-behavior="smooth" lang="en" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: LOOK }} /></head>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
