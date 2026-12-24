# Verification

## V-2026-12-24-01: checks for C-2026-12-24-01

All on a local Postgres 16 with invented people.

| Check | How | Result |
|---|---|---|
| Types | `npm run typecheck` | VERIFIED |
| Lint | `npm run lint` | VERIFIED |
| Scoring, judging, ranking, balances, codes, dates, database choice, content | `npm test`, 22 pass, 0 fail | VERIFIED |
| Production build | `npm run build` | VERIFIED |
| Starter content is added once | `npm run db:content` twice: 18, 23 and 7 added, then 0 | VERIFIED |
| Every page opens for admin, patron and student at 1280 and 390 pixels, with no script error, no sideways scroll and one main heading | Browser run over all pages | VERIFIED. Three sideways scrolls and one missing heading were found and fixed first |
| Pages outside a role are refused | Same run: admin 1, operator 9, patron 10, student 12 pages refused as planned | VERIFIED |
| Register, approve school, accept, activate, lesson, practice, hand in, mark, fee, payment, team, session, support | Browser run, 44 checks | VERIFIED. 42 passed. The other 2 were mistakes in the test itself, and both behaviours were then confirmed separately |
| A patron can't open or change another school's records by changing an id | Same run | VERIFIED |
| A code works once, a student who left is signed out, 8 wrong tries lock the account | Same run | VERIFIED |
| Codes stayed on screen after accepting students | Same run | VERIFIED. They were lost at first, found while reading the code, and fixed |
| Real phones, screen reader, slow connection, many users at once | | NOT VERIFIED |
| Preview on Vercel | | NOT VERIFIED when this was written, see amendments below |
| Live site on this version | | NOT VERIFIED, not swapped |

## V-2026-12-24-02: checks for C-2026-12-24-02, and the first preview

| Check | How | Result |
|---|---|---|
| Types, lint, 22 tests, build | `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` | VERIFIED |
| Main tasks in a browser, now with an unchecked school and a merge | Browser run on a fresh database, 45 checks, 45 passed | VERIFIED |
| Every page again as admin, patron and student, two widths | Browser run | VERIFIED |
| Neon makes a separate database for each preview | A branch `preview/rebuild/fresh-start` appeared, and the build changed only that one | VERIFIED |
| The first commit builds on Vercel | Deployment for commit `049cb6c` is ready | VERIFIED |

### Amendment, 2026-12-24, preview for commit `32c1d81`

| Check | How | Result |
|---|---|---|
| Preview builds and has its own demo people | Vercel deployment ready, 12 accounts, 2 schools, 18 lessons and 23 challenges in the preview's own database | VERIFIED |
| The live database is unchanged | It has no `club` schema | VERIFIED |
| Preview pages that read the database open, and a signed-out visitor to a dashboard page is sent to sign in | Fetched `/register` and `/dashboard/fees` | VERIFIED |
| Signing in on the preview | | NOT VERIFIED there. The same steps pass locally. The owner tries it with a one-time code |

## V-2026-12-24-03: checks after going live

| Check | How | Result |
|---|---|---|
| Live build | Vercel deployment for `7411a95` ready | VERIFIED |
| Live database | 18 lessons, 23 challenges, 7 links, and no schools or students at the start | VERIFIED |
| Home, register, activate and projects pages, and the prize page at its old address | Opened in a browser | VERIFIED |
| A signed-out visitor to `/dashboard/students` is sent to sign in | Opened in a browser | VERIFIED |
| Signing in with a one-time code on the preview | The owner did it with the demo admin at 14:04 Kampala | VERIFIED |
| Signing in on the live site, and a real registration there | | NOT VERIFIED, the owner's first sign-in will show it |
| Errors since going live | Vercel runtime errors: only a notice from the database driver about a future version | VERIFIED |

## V-2026-12-24-04: Python practice, streak and weekly points

Run on the builder's computer, against a fresh local database, in Chromium. The connection speeds were made by a proxy.

| Check | How | Result |
|---|---|---|
| Types, lint, build | `npm run typecheck`, `npm run lint`, `next build` | VERIFIED |
| Unit tests | `npm test`, 54 of 54 | VERIFIED |
| Every model answer is accepted, and its starting code refused, through the real page and the real Submit | 33 code challenges, 25 of them Python | VERIFIED |
| Python page at 1280 and 390 px: first run, syntax and running errors with line and hint, too many `input()`, endless loop, endless printing, very large output, filling the memory, working again after each, nothing left over between runs, no network from student code, switching challenge during a loop, indenting, Windows line ends, second visit | Browser run, no failures at either width | VERIFIED |
| Connection cut: message, code kept, works on the next press. Short break: mends itself. Silent connection: gives up after 47 s and says so. Submit with no connection: message, answer kept, sends later | Browser run | VERIFIED |
| First run at 5 Mbit/s: 13.7 s. At 1 Mbit/s: 59.9 s. 6.4 MB both times. Next visit: under 0.2 s when Python had 4.5 s to start | Browser run | VERIFIED |
| JavaScript challenges: answer, endless loop, both kinds of error | Browser run | VERIFIED |
| The 45 checks of version 2, and every page as admin, patron and student at two widths | Browser run | VERIFIED |
| Streak and chart in light and dark, computer and phone width | Looked at | VERIFIED |
| Memory filled by student code | Stopped each time, but the message is sometimes the one about 5 seconds | PARTIALLY VERIFIED |
| A real low-end phone, Safari, Firefox | | NOT VERIFIED |
| The preview on Vercel | | NOT VERIFIED yet, see the amendment below once added |

### Amendment, 2026-12-24, preview for commit `ca33022`

| Check | How | Result |
|---|---|---|
| Preview builds, and its own database gets the 25 new challenges (48 in all) | Vercel status, and a count in the preview database, which holds the 12 invented accounts only | VERIFIED |
| Python's files are there, compressed and kept for a year | Fetched the start file from the preview. The large parts were not fetched | PARTIALLY VERIFIED |
| Invented tries added, so the streak shows | 65 rows, in the preview database only | VERIFIED |
| Running Python on the preview while signed in, and the real download size there | | NOT VERIFIED. The owner tries it first |

## V-2026-12-24-05: checks after Python practice went live

| Check | How | Result |
|---|---|---|
| Live build | Vercel deployment for `d12de3b` ready | VERIFIED |
| Existing accounts, 18 lessons and 23 older challenges are unchanged | Fingerprints of the rows before and after are the same | VERIFIED |
| No invented people on the live site | 0 demo accounts, schools, students or tries | VERIFIED |
| Home, register, sign-in, and the prize page at its old address | Opened in a browser | VERIFIED |
| A signed-out visitor to a practice page is sent to sign in | Opened in a browser | VERIFIED |
| The live site serves Python | All 13 large parts and the main program file opened. A part that doesn't exist gives "not found" | VERIFIED |
| Errors in the first minutes | Vercel runtime errors: only the known notice from the database driver | VERIFIED |
| A student running Python on the live site, a real phone, Safari, Firefox | | NOT VERIFIED |

## V-2026-12-24-06: JavaScript, STEM and clearer errors

Run on the builder's computer, against a fresh local database, in Chromium.

| Check | How | Result |
|---|---|---|
| Types, lint, build, unit tests | `npm run typecheck`, `npm run lint`, `next build`, `npm test`, 82 of 82 | VERIFIED |
| Every model answer accepted and its starting code refused, through the real page and Submit | 59 code challenges: 34 JavaScript, 25 Python | VERIFIED |
| Every STEM question: a wrong choice is refused without showing the answer, the right one is accepted and explained | 40 of 40 on the real page, phone width | VERIFIED |
| Every STEM answer agrees with a second working done without the key | 40 of 40, 26 of them by calculation in `tests/stem.test.ts` | VERIFIED |
| JavaScript mistakes: 21 kinds, among them open brackets and quotes, spelling, no return, endless loops, filling the memory, and the code working again after each | Browser run at 390 and 1280 px | VERIFIED |
| JavaScript: nothing left over between cases, no network, switching challenge during a loop, indenting | Browser run | VERIFIED |
| Filters: JavaScript 35, Python 28, STEM 40 | Browser run | VERIFIED |
| Python page, the 45 checks of version 2, every page for each role at two widths | Browser runs | VERIFIED |
| Error wording in Safari and Firefox, a real phone | | NOT VERIFIED |

## V-2026-12-24-07: one club, and the release checks for JavaScript and STEM

Run on the builder's computer, against a fresh local database, in Chromium.

| Check | How | Result |
|---|---|---|
| Types, lint, build, unit tests | 82 of 82 | VERIFIED |
| No form or table shows the choice: register, students, registrations, a student's page | Browser run | VERIFIED |
| A full registration: form, patron accepts, one-time code, first sign-in. The student is in Innovation Club | Browser run and the database row | VERIFIED |
| An `ai` field added to the form by hand is ignored, and editing keeps an older stored value | Browser run and the database row | VERIFIED |
| 59 code challenges and 40 STEM questions, Python and JavaScript pages at 390 and 1280 px, the checks of version 2, every page for each role | Browser runs | VERIFIED |
| Filling the memory with JavaScript | Correction to V-2026-12-24-06: it can close the tab. The typed code comes back after a reload | PARTIALLY VERIFIED |
| A real phone, Safari, Firefox | | NOT VERIFIED |

## V-2026-12-24-08: live classes

Run on the builder's computer, against a fresh local database, with `next start` so that the live headers apply. Four people in three Chromium processes, with a fake camera, and a stand-in for the video service that passes on real WebRTC media.

| Check | How | Result |
|---|---|---|
| Types, lint, build, unit tests | 89 of 89 | VERIFIED |
| A student's own requests to create, start, end, allow, lower, remove, let back in, pause the chat or hide a message are refused | Direct requests with a student's sign-in | VERIFIED |
| A student can't send sound before being allowed, nor camera or screen ever, nor a camera called sound | Direct requests with real offers | VERIFIED |
| Another school's patron, someone signed out, and another website get nothing | 404, 401, 403 | VERIFIED |
| Plan, start, join from Home and from the waiting page, picture moving and sound heard at the other end | Browser run, 390 and 1280 px, frames counted and sound level measured | VERIFIED |
| Raise a hand, speak, be heard, be muted; chat, hide, pause; camera off and on; share a screen; sound only | Browser run | VERIFIED |
| A dropped video link is built again; joining on a second screen stops the first; remove and let back in | Browser run | VERIFIED |
| End, attendance marks, minutes, kept chat, cancel | Browser run and database rows | VERIFIED |
| Camera, microphone and screen blocked on other pages and allowed in a class, under the live headers | `Permissions-Policy` in the browser, `getUserMedia`, and a unit test | VERIFIED |
| Without keys: staff are told live classes are not switched on, can still plan, and can't start one by request | Browser run | VERIFIED |
| No key in anything a browser received, and browsers talk only to this site | All responses searched | VERIFIED |
| Accessibility of the new screens, light and dark | axe, WCAG 2.2 AA | VERIFIED |
| Earlier features: 45 checks of version 2, every page for each role | Browser runs | VERIFIED |
| The real Cloudflare service, its two picture sizes, TURN on strict networks | Needs the keys | BLOCKED |
| Real phones, Safari, Firefox, slow mobile data, more than 3 people in a class | | NOT VERIFIED |

## V-2026-12-24-09: the new design, with live classes in it

Run on the builder's computer, against a fresh local database, in Chromium.

| Check | How | Result |
|---|---|---|
| Types, lint, build, unit tests | 89 of 89 | VERIFIED |
| The hill: moves, draws nothing at rest, keys, drag, buttons, and the still picture for weak phones, data saver, slow links, reduced motion, no 3D and a lost picture | Browser run | VERIFIED |
| Accessibility, light and dark, 390 and 1280 px, 32 pages and four roles | axe, no faults | VERIFIED |
| Live classes in the new design | The 82 checks of V-2026-12-24-08 | VERIFIED |
| No club choice, the 45 checks of version 2, every page for each role | Browser runs | VERIFIED |
| 59 code challenges, 40 STEM questions, Python and JavaScript pages at 390 and 1280 px | Browser runs | VERIFIED |
| Found and mended: on a phone, pressing Run right after typing did nothing, because the tab bar came back under the finger and took the press | JavaScript run at 390 px, 44 failures before and none after | VERIFIED |
| Weight of the front page on a phone | 598 KB in all before, 252 KB now, in Chromium at a slowed 4G speed | VERIFIED |
| A real phone, Safari, Firefox | | NOT VERIFIED |

## V-2026-12-24-10: the rest of the class features

Run on the builder's computer in Chromium with a stand-in for the video service, then in a preview build against Cloudflare itself.

| Check | How | Result |
|---|---|---|
| Types, lint, build, unit tests | 97 of 97 | VERIFIED |
| Everything a class can do, with a patron, an operator, an admin, students and another school's patron, and students sending requests they may not | 90 checks at 390 px and at 1280 px | VERIFIED |
| Whiteboard, breakout rooms, waiting room, open microphones, staff meetings, class only for some, word filter, sleeping and offline, accessibility of those screens | 94 checks at 390 px and at 1280 px | VERIFIED |
| Without the keys, a class can be planned and not started | Browser run | VERIFIED |
| **Against Cloudflare itself**, with the preview's keys: a teacher and two students in three browsers, one student allowed only the TURN relay over TLS on port 443, as on a strict network. Camera, sound both ways, camera off and on, screen shared twice, raise a hand, speak, be muted and speak again, sound only and back, the clear picture, breakout rooms open and closed, a reload, the end | A temporary script in the preview build, taken out again | VERIFIED |
| Two faults found by that run, see C-2026-12-24-11 | Failed before the fix, passed after | VERIFIED |
| Real phones, a slow mobile line, more than three people at once, Safari, Firefox | | NOT VERIFIED |

## V-2026-12-24-11: home pages and tables

| Check | How | Result |
|---|---|---|
| Each role's main jobs on a phone: what waits is on the first screen, and each job ends where it should | 18 checks, `jobs` run | VERIFIED |
| No table hides a column at 390 px, on 19 pages | Browser run | VERIFIED |
| Every page for each role, light and dark, 390 and 1280 px | axe, no faults | VERIFIED |
| A site with an admin and nothing else | Browser run | VERIFIED |
| Real people doing their own work with it | | NOT VERIFIED |

## V-2026-12-24-12: after going live

| Check | How | Result |
|---|---|---|
| The front page, joining, sign in, and the prize page at its old address | Opened on the live site | VERIFIED |
| The four live class settings are there, and Cloudflare accepts them | The live build's own check, which prints no value | VERIFIED |
| Pages outside a class may not use the camera or microphone | The header on the live sign-in page | VERIFIED |
| The same number of accounts, schools, lessons and challenges as before, and no invented people | Counted before and after | VERIFIED |
| No errors on the live site after the release | Vercel's error list | VERIFIED |
| A class on the live site, and any page behind the sign-in there | | NOT VERIFIED, T-2026-12-24-23 |
