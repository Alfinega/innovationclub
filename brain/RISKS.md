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

## Amendments, 2026-12-24, Python practice

| ID | Risk | Size | What is done about it |
|---|---|---|---|
| R-2026-12-24-09 | Any new preview branch gets a copy of the live database, real accounts included | High | Reuse the branch `rebuild/fresh-start`, whose database holds invented people only. Before other branches are used, set Neon to start previews from a branch without real people. That is a setting for the owner to approve |
| R-2026-12-24-10 | The first Python run downloads about 6.4 MB on each device, which costs the student data | Medium | The page says so before the first run, shows how far it is, and keeps the files |
| R-2026-12-24-11 | Python needs Chrome 80, Safari 15, Firefox 114 or newer, and enough memory | Medium | An older browser gets a plain message. No real low-end phone was tried |
| R-2026-12-24-12 | R-2026-12-24-02 holds for Python too: answers are produced in the browser, so points can be faked | Medium | As in R-2026-12-24-02. No prizes on points yet |
| R-2026-12-24-13 | `npm audit` lists 4 high notices in a package that Prisma uses itself | Low | The fix needs Prisma 8, a breaking change, so it is left for its own task |

## Amendments, 2026-12-24, JavaScript and STEM

| ID | Risk | Size | What is done about it |
|---|---|---|---|
| R-2026-12-24-14 | For up to a minute during the release, the older version runs while STEM questions already exist, and it can't read them. Going back to it later has the same problem | Low now, no students yet | Release at a quiet time. To go back, first delete the STEM questions |
| R-2026-12-24-15 | STEM questions follow general secondary science, and no teacher has compared them with the national syllabus | Medium | The owner or a science teacher reads them. An admin can edit or hide each one |

## Amendment, 2026-12-24, one club and the release of JavaScript

| ID | Risk | Size | What is done about it |
|---|---|---|---|
| R-2026-12-24-16 | JavaScript that fills the memory with big lists can close the browser tab before the 5 second limit. Ordinary endless loops, and lists or text that grow in one, are stopped safely | Low | The browser gives no way to cap a worker's memory. The code is kept and put back with an explanation |
| R-2026-12-24-17 | The programme promises AI apps in Trimester 6, and only 1 of the 18 lessons is about AI: how to ask well and check the answer. Two quizzes go with it | Medium | Write lessons on using AI in an app before Trimester 6 is taught, or say less on the public pages |

## Amendment, 2026-12-24, live classes

| ID | Risk | Size | What is done about it |
|---|---|---|---|
| R-2026-12-24-18 | Live classes have been tested only against a stand-in for the video service, because there are no keys yet. The real service can behave differently, above all the two picture sizes | High until tested | After the keys are in the preview, hold one real class with two phones before going live |
| R-2026-12-24-19 | Video costs money past the free part: 1,000 GB out a month free, then $0.05 a GB (Cloudflare's prices on 2026-12-20). The free part is shared with EDUCOM if both use one Cloudflare account. One hour with 30 students on the clear picture is about 7.5 GB, on the small one about 2.4 GB | Low now | Students start on the small picture. A class closes by itself one hour after its planned length |
| R-2026-12-24-20 | Every page in a class checks in every 3 to 5 seconds. Thirty students for 90 minutes make about 34,000 requests, and each one asks the database a few things | Medium | Watch use in Vercel and Neon after the first real classes, and check in less often if it matters |
| R-2026-12-24-21 | Children write to each other in the chat, and there is no word filter | Medium | Staff can pause it, hide a message and remove a student, and the chat is kept for staff |

## Amendment, 2026-12-24, the new design

| ID | Risk | Size | What is done about it |
|---|---|---|---|
| R-2026-12-24-22 | The prize page looks different from the day the application was sent: same address and words, new colours and letters | Low, the owner decides | Told to the owner before going live |
| R-2026-12-24-23 | The still pictures of the hill are made from the 3D model. If the model changes, they must be made again | Low | Noted here. The six files are `public/hill/1.webp` to `6.webp` |

## Amendment, 2026-12-24, the rest of the class features

| ID | Risk | Size | What is done about it |
|---|---|---|---|
| R-2026-12-24-24 | A student who changes the page's code could go on hearing one person for a while after being moved to another room, because the sound already agreed is not cut by the server | Low | Removing a student does cut everything at the service |
| R-2026-12-24-25 | A message about self-harm in the chat is not brought to anyone's attention | Medium | Staff read the chat in class. An alert needs a named person first, the owner decides |
| R-2026-12-24-26 | A word filter misses new spellings and other languages | Medium | It is a help, not a guard. Staff can hide a message, pause the chat and remove a student |

R-2026-12-24-21 is reduced: there is a word filter now.

R-2026-12-24-18 is reduced: a class of three has run against Cloudflare itself, V-2026-12-24-10. Real phones and a slow mobile line are still to be tried.
