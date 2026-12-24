# Changes

Earlier changes are in [[changelog/_index]].

## C-2026-12-24-01: the club, rebuilt from a clean start

- **Asked for by the owner:** back up the database and the repository, clear them, and start afresh, using what two learning portals showed is missing.
- **Before the change:** the database was exported and copied, and the repository was bundled. Both copies were checked, then the live records were cleared. The live tables and site were left in place. Counts and personal details are kept out of this public repository.
- **Files:** everything except `brain/`, `public/logo-nav.png`, `.gitignore`, the curriculum text and the prize page content.
- **New:** lessons, practice with points, leaderboard, assignments, sessions and attendance, progress, teams, fee records, library, support, notifications, gallery, content editing, activity log, light look.
- **Changed:** registration now waits for approval, one-time codes replace the shared password, tables live in schema `club`.
- **Removed:** Auth.js, bcrypt, the BREAK_GLASS role.
- **Decisions:** D-2026-12-24-01 to 11. **Risks:** R-2026-12-24-01 to 07. **Checks:** V-2026-12-24-01.
- **Not done:** the live site still runs the first version. See [[TASKS]].

## C-2026-12-24-02: open school registration, demo people in previews

- **Why:** see D-2026-12-24-12 and 14.
- **Files:** `prisma/schema.prisma`, migration `20261224105500_open_school_registration` (renames `approvedAt` to `checkedAt`), the register, schools, students, people and gallery pages and actions, `src/lib/auth.ts`, `scripts/seed-demo.ts`, `scripts/build.ts`, `package.json` (Node.js 24, as set in Vercel).
- **Checks:** V-2026-12-24-02.

## C-2026-12-24-03: version 2 goes live

- **Approved by the owner** on 2026-12-24 at 14:10 Kampala, in the words "Put it live". Pull request 1 was merged as `7411a95`.
- **Effect:** the live build created the schema `club` and added the starter lessons, challenges and links. The first version's tables stay in `public`, empty.
- **First admin:** one account made with a one-time code, given to the owner only.
- **To go back:** redeploy commit `b9a2cf9` in Vercel. Its tables are still there.
- **Checks:** V-2026-12-24-03.
