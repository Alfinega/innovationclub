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
