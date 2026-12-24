import Link from "next/link";
import LookButton from "@/components/LookButton";

const link = "inline-flex min-h-11 items-center text-ink-muted hover:text-ink hover:underline underline-offset-4 md:min-h-9";

export default function Footer() {
  return (
    <footer className="mt-24 border-t border-line bg-surface">
      <div className="mx-auto grid max-w-6xl gap-8 px-5 py-12 sm:grid-cols-2 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <p className="text-lg font-bold">Innovation Club</p>
          <p className="mt-2 max-w-xs text-ink-faint">Run by Alffy (Alfinega), a digital agency in Makindye, Kampala, Uganda.</p>
          <ul className="mt-3">
            <li><a href="tel:+256747113059" className={link}>+256 747 113 059</a></li>
            <li><a href="mailto:innovation@alfinega.com" className={link}>innovation@alfinega.com</a></li>
          </ul>
        </div>
        <nav aria-label="Club pages">
          <h2 className="font-bold">The club</h2>
          <ul className="mt-2">
            <li><Link href="/#programme" className={link}>What you build</Link></li>
            <li><Link href="/lessons" className={link}>Lessons</Link></li>
            <li><Link href="/projects" className={link}>Projects</Link></li>
            <li><Link href="/makss/zayed/soilSkeleton" className={link}>Vascular Earth Initiative</Link></li>
            <li><Link href="/register" className={link}>Join the club</Link></li>
            <li><Link href="/login" className={link}>Sign in</Link></li>
          </ul>
        </nav>
        <nav aria-label="Alffy">
          <h2 className="font-bold">Alffy (Alfinega)</h2>
          <ul className="mt-2">
            <li><a href="https://alffy.alfinega.com" className={link}>Agency site</a></li>
            <li><a href="https://alffy.alfinega.com/about" className={link}>About</a></li>
            <li><a href="https://alffy.alfinega.com/contact" className={link}>Contact</a></li>
          </ul>
        </nav>
      </div>
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 px-5 pb-6 text-ink-faint sm:px-6">
        <p>© 2026 Alffy (Alfinega). Est. 2025. All rights reserved.</p>
        <LookButton className="flex min-h-11 items-center gap-2 hover:text-ink" />
      </div>
    </footer>
  );
}
