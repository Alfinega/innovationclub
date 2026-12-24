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
