import type { Metadata } from "next";
import "@fontsource-variable/syne";
import "@fontsource-variable/outfit";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Innovation Club — Alffy (Alfinega)", template: "%s — Innovation Club" },
  description:
    "Advanced ICT and software development for secondary school students in Kampala, Uganda. An Alffy (Alfinega) initiative.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
