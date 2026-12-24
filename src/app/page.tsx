import Link from "next/link";
import Navbar from "@/components/site/Navbar";
import Footer from "@/components/site/Footer";
import Hill from "@/components/hill/Hill";
import { CURRICULUM } from "@/lib/curriculum";
import { buttonClass, linkClass, secondButtonClass } from "@/components/ui";

const wide = "mx-auto max-w-6xl px-5 sm:px-6";
const big = "text-3xl font-bold sm:text-4xl";

export default function HomePage() {
  return (
    <>
      <Navbar />
      <main id="main">
        <section className={`${wide} grid items-center gap-x-12 gap-y-6 pb-12 pt-8 lg:grid-cols-[1fr_1.05fr] lg:pt-12`}>
          <div>
            <h1 className="text-[2.35rem] font-extrabold leading-[1.05] tracking-tight sm:text-6xl lg:text-[3.4rem]">Every trimester, you build something that works.</h1>
            <p className="mt-5 max-w-lg text-lg text-ink-muted sm:text-xl">
              Innovation Club teaches computing to secondary school students in Uganda, S1 to S6. You start with how a computer works, and
              finish six trimesters later with your own AI app on demo day.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/register" className={`${buttonClass} !min-h-12 text-lg`}>Join the club</Link>
              <Link href="/#join" className={`${secondButtonClass} !min-h-12 text-lg`}>Costs and how to join</Link>
            </div>
          </div>
          <Hill stops={CURRICULUM.map(({ build, how }) => ({ build, how }))} />
        </section>

        <section id="programme" className="border-y border-line bg-surface py-14 sm:py-20">
          <div className={wide}>
            <h2 className={big}>Six trimesters, six things you made</h2>
            <p className="mt-3 max-w-2xl text-lg text-ink-muted">Each one builds on the last. At the end of each, you show your work to parents and guests.</p>
            <ol className="mt-8 grid gap-x-12 md:grid-cols-2">
              {CURRICULUM.map((t) => (
                <li key={t.n} className="flex items-center gap-5 border-t border-line py-4">
                  <span className="w-8 text-center text-5xl font-extrabold leading-none text-soil" aria-hidden>{Number(t.n)}</span>
                  <div>
                    <h3 className="text-xl font-bold">{t.build}</h3>
                    <p className="text-ink-faint">{t.title}</p>
                  </div>
                </li>
              ))}
            </ol>
            <Link href="/lessons" className={`${linkClass} mt-2 inline-flex min-h-11 items-center`}>Read every topic, trimester by trimester</Link>
          </div>
        </section>

        <section className={`${wide} grid items-center gap-10 py-14 sm:py-20 md:grid-cols-[1.2fr_1fr]`}>
          <div>
            <h2 className={big}>Practise on any phone with a browser</h2>
            <p className="mt-3 max-w-xl text-lg text-ink-muted">Members get an account for the days between sessions. There is nothing to install.</p>
            <dl className="mt-6 max-w-xl space-y-5">
              {[
                ["Write code and run it", "Python and JavaScript run right on the page. When something breaks, you see which line and what to try."],
                ["Earn points and keep a streak", "Each challenge you solve pays points, and your school has its own leaderboard."],
                ["Hand in work and get marks", "Your patron sets assignments, marks them and answers your questions."],
              ].map(([t, d]) => (
                <div key={t}><dt className="text-lg font-bold">{t}</dt><dd className="mt-0.5 text-ink-muted">{d}</dd></div>
              ))}
            </dl>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element -- already the right size */}
          <img src="/practice.webp" width={390} height={600} loading="lazy" alt="A Python challenge in the club's app on a phone: the code, a Run button, and the first case passing." className="mx-auto w-full max-w-[300px] rounded-2xl border border-line" />
        </section>

        <section className="border-y border-line bg-surface py-14 sm:py-20">
          <div className={`${wide} grid gap-x-12 gap-y-10 md:grid-cols-2`}>
            <div>
              <h2 className={big}>For parents and schools</h2>
              <ul className="mt-6 space-y-4 text-lg text-ink-muted">
                <li><strong className="text-ink">You can see the results.</strong> Every trimester ends with students presenting what they built, on a link that opens on your own phone.</li>
                <li><strong className="text-ink">Working people teach it.</strong> Alffy (Alfinega) is a digital agency in Kampala. The instructors, tools and standards come from its work for clients.</li>
                <li><strong className="text-ink">They learn how to work, too.</strong> Students keep a record of changes, write their work up and present it, every trimester.</li>
              </ul>
              <p className="mt-6 text-lg text-ink-muted">Questions? Call <a href="tel:+256747113059" className={linkClass}>+256 747 113 059</a> or write to <a href="mailto:innovation@alfinega.com" className={linkClass}>innovation@alfinega.com</a>.</p>
            </div>
            <div>
              <h2 className={big}>A student project</h2>
              <h3 className="mt-6 text-xl font-bold">The Vascular Earth Initiative</h3>
              <p className="mt-2 text-lg text-ink-muted">
                Students at Makindye Secondary School designed a watering system that runs under the soil and switches itself on when the ground is dry.
                It aims to save 70% of the water, and to let places in Uganda that are short of food farm all year.
              </p>
              <p className="mt-3 text-gold">Entered for the Zayed Sustainability Prize 2027</p>
              <Link href="/makss/zayed/soilSkeleton" className={`${linkClass} mt-2 inline-flex min-h-11 items-center text-lg`}>See the project</Link>
            </div>
          </div>
        </section>

        <section id="join" className={`${wide} grid gap-x-12 gap-y-10 pt-14 sm:pt-20 md:grid-cols-2`}>
          <div>
            <h2 className={big}>How to join</h2>
            <ol className="mt-6 space-y-5 text-lg">
              {[
                ["Send the form.", "It asks for your name, school and class."],
                ["Your patron checks it.", "That is the person who runs the club at your school. They give you a username and a one-time code."],
                ["Choose a password and start.", "Your first lesson is open straight away."],
              ].map(([t, d], i) => (
                <li key={t} className="flex gap-4">
                  <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-full bg-leaf/15 font-bold text-good">{i + 1}</span>
                  <p className="text-ink-muted"><strong className="text-ink">{t}</strong> {d}</p>
                </li>
              ))}
            </ol>
            <Link href="/register" className={`${buttonClass} mt-8 !min-h-12 text-lg`}>Join the club</Link>
          </div>
          <div>
            <h2 className={big}>What it costs</h2>
            <dl className="mt-6 divide-y divide-line border-y border-line">
              <div className="py-4"><dt className="text-lg">Membership, each year</dt><dd><span className="text-3xl font-bold">UGX 50,000</span><span className="mt-1 block text-ink-muted">Comes with a club T-shirt and membership card.</span></dd></div>
              <div className="py-4"><dt className="text-lg">Lessons, each trimester</dt><dd><span className="text-3xl font-bold">UGX 150,000</span><span className="mt-1 block text-ink-muted">This can change with guest lecturers, outside services or class size. You are always told in advance.</span></dd></div>
            </dl>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
