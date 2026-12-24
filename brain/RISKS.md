# Risks

| ID | Risk | Size | What is done about it |
|---|---|---|---|
| R-2026-12-24-01 | The live site changes when `rebuild/fresh-start` is merged into `alffy` | High | Merge only on the owner's yes. Going back is one redeploy, because the old tables are untouched |
| R-2026-12-24-02 | A student can send made-up outputs and score without solving, because code runs in their own browser | Medium | The code is kept with every attempt, so a patron or admin can check it. Use points for fun and practice, not for prizes, until code runs on the server |
| R-2026-12-24-03 | Someone can lock another person out for 15 minutes with 8 wrong tries | Low | A new code from the patron clears it |
| R-2026-12-24-04 | There is no limit on how many registrations one visitor can send | Medium | Hidden trap field and approval by a person. Add a rate limit if junk arrives |
| R-2026-12-24-05 | Nothing is sent by email or text, so a forgotten password needs the patron | Low | The patron makes a new code in one tap |
| R-2026-12-24-06 | Student records are personal data about children | High | Roles are checked on every page and action, names are shortened for other students, sensitive steps are logged. The owner should decide how long to keep records of students who leave |
| R-2026-12-24-07 | Starter lessons were written by an AI assistant and not yet read by a teacher | Medium | An admin can edit or hide each one |

## Amendment, 2026-12-24

| ID | Risk | Size | What is done about it |
|---|---|---|---|
| R-2026-12-24-08 | Anyone can create a school name through the public form, and it then shows in the form's list | Medium, accepted by the owner on 2026-08-30 | Admins get a notice and can merge or rename it |
