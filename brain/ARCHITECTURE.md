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

## Amendment, 2026-12-24, Python practice

| Path | What it holds |
|---|---|
| `src/lib/python.ts` | Python's version, its file parts, and the Python code that runs a student's work and explains errors |
| `src/lib/python-runner.ts` | The worker: download with retries, start, run with a 5 second limit, restart |
| `scripts/python-files.ts` | Copies and cuts Python from `node_modules` into `public/python/<version>/`, at each build. Not kept in git |
| `content/python-challenges.ts` | The Python challenges, with their model answers |
| `src/components/Rhythm.tsx` | The streak and the weekly points chart |

To update Python: change the version in `package.json`, then `PYTHON_BUILD` and `PYTHON_SIZES`. The build stops if they don't match.

## Amendment, 2026-12-24, live classes

`/class/[id]` is a page of its own, outside the dashboard frame. It asks `/api/class/[id]` for everything, about every 3 seconds for staff and 5 for students. `live-rules.ts` reads each request and holds the rules, `live.ts` checks the person and changes the database, and `realtime.ts` talks to Cloudflare Realtime with the keys. Media goes between the browser and Cloudflare, never through this site. A person's place is a row in `live_seats`; each join writes a new `visit`, so an older tab stops speaking for them.

## Amendment, 2026-12-24, the front page scene

`src/components/hill/model.ts` holds the shapes, `scene.ts` draws them with plain WebGL and only while something moves, and `Hill.tsx` shows the still picture first and starts the scene when the page is quiet. No 3D package is used any more.

## Amendment, 2026-12-24, whiteboard, rooms and home pages

`board.ts` reads each drawing step a page sends, and rebuilds the board from the steps in `live_strokes`, so someone who joins late sees the same board. Rooms are a number on `live_seats` (0 is the class itself) and on `live_messages`. `live-rules.ts` holds who hears whom. `word-filter.ts` runs on the server before a message is kept.

The class page is split: `Room.tsx` holds the logic, `Stage.tsx` the picture or the board, `Panels.tsx` people, rooms and chat, `Signal.tsx` the connection check, `rtc.ts` the link to the service.

A table marked as cards (`Table` in `src/components/ui.tsx`) takes each cell's label from its column heading on a phone.
