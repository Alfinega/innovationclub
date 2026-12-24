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
