# Architecture

## A-2026-12-24-01: version 2

Next.js 16 App Router, React 19, TypeScript, Tailwind 4, Prisma 7 with the `pg` adapter, Postgres on Neon, hosted on Vercel. Exact versions are in `package-lock.json`.

| Where | What |
|---|---|
| `src/app/` | Public pages |
| `src/app/dashboard/<area>/` | One folder for each area: `page.tsx` reads, `actions.ts` writes |
| `src/lib/auth.ts` | Sessions, `requireUser`, `mayUseSchool` |
| `src/lib/actions.ts` | `act()` wraps every write: role check, input reading, friendly errors |
| `src/lib/rules.ts` | Scoring, judging, ranking, balances. No database, so it is fully tested |
| `src/lib/runner.ts` | Runs student code in a worker with a 3 second limit |
| `src/lib/database-url.ts` | Which database is migrated, and when a preview may do it |
| `content/` | Starter lessons and challenges. Added once, never overwritten |
| `scripts/build.ts` | Migrate, add missing starter content, build |

**Access.** Every page and every action checks the role itself. Every record that belongs to a school is checked with `mayUseSchool`, whatever id a form sends. The session is read from the database on each request, so switching an account off works at once.

**Practice.** The server sends the inputs. The browser runs the student's function. The server compares the outputs with answers it keeps, and never sends a hidden answer. See R-2026-12-24-02.

**Data.** All tables live in the Postgres schema `club`. The first version's tables stay in `public`, unused by this version.
