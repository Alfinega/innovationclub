# Decisions

| ID | Decision | Why |
|---|---|---|
| D-2026-12-24-01 | Start again from a clean tree on the branch `rebuild/fresh-start`, and keep all earlier history | The owner asked for a fresh start after a backup. History is needed to look back |
| D-2026-12-24-02 | Build from what a coding club needs, after a read-only look at two learning portals the owner uses. All words, questions, code and design here are original | Copying another company's lessons or look would be wrong and risky |
| D-2026-12-24-03 | Put every table in the Postgres schema `club` | The live site keeps working on its own tables until the owner approves the swap, and going back is easy |
| D-2026-12-24-04 | Own sessions and scrypt passwords in place of Auth.js and bcrypt | Only username sign-in is needed. Fewer packages, no secret to lose, and an account can be cut off at once |
| D-2026-12-24-05 | One-time codes in place of a shared starting password | A shared password lets any student open another's account before they do |
| D-2026-12-24-06 | A school typed into the public form waits for an admin | Anyone can type anything. A mistyped name can be merged into the right school |
| D-2026-12-24-07 | No shop, no online payment, no exam module | Nobody has asked for them, and money needs its own decision |
| D-2026-12-24-08 | The BREAK_GLASS role is gone. `npm run admin:create` does its job | An account that is rarely used and very powerful is a risk. The script needs access to the database itself |
| D-2026-12-24-09 | Fees and payments are never deleted. A mistake is cancelled and stays visible | Money records must be able to explain themselves |
| D-2026-12-24-10 | Students see each other as a first name and one initial | They are mostly under 18 |
| D-2026-12-24-11 | A preview may only migrate a database that is known not to be live | Earlier, previews shared the live database settings |

## Amendments, 2026-12-24

**D-2026-12-24-06 is withdrawn, replaced by D-2026-12-24-12.** It added an approval step for new schools and so went against the owner's decision of 2026-08-30 ([[changelog/2026-08-30-register-school-field]]): open registration is fine for now. The builder found that record only after the first push. It was corrected the same day, before anyone used it.

| ID | Decision | Why |
|---|---|---|
| D-2026-12-24-12 | A school typed into the public form joins at once. Admins see the new name and can confirm it or move its students to the right school. Nothing waits on that | Keeps the owner's decision of 2026-08-30, and gives a way to tidy up names typed twice |
| D-2026-12-24-13 | Practice and a leaderboard are now built | On 2026-07-08 they were declined until "a real scoring source is defined". There is one now: 23 challenges judged against stored answers. The owner's request of 2026-12-24 asked for what the portals have |
| D-2026-12-24-14 | A preview gets the invented demo people, with no password set | It lets the owner try each role without touching real records |
| D-2026-12-24-15 | The 3D hero stays, now on `@babylonjs/core` directly | It is the core of the look. One package fewer to keep in step with React |
