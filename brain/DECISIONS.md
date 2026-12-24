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

## Amendments, 2026-12-24, Python practice

| ID | Decision | Why |
|---|---|---|
| D-2026-12-24-16 | Python runs in the student's browser with Pyodide 314.0.8, which is the real Python 3.14 | MicroPython is far smaller (0.22 MB against about 6 MB) but was tried and gives wrong or missing results for things students are taught, such as reversed slices, `title()` and the order of a dictionary |
| D-2026-12-24-17 | The Python files come from our own site, cut into parts of 1 MB, and each part is kept on the device as it arrives | No other company sees the students. When a connection breaks, only the missing parts are fetched again, with three more tries before the student is told |
| D-2026-12-24-18 | Python runs in a module worker that stays open between runs, and is thrown away after an endless loop or a crash | Starting it is slow, so it is started ahead of the next run. Pyodide refuses the older kind of worker |
| D-2026-12-24-19 | A Python challenge with no function name is a whole program: it gets lines of input and its printed text is compared. Spaces at line ends and empty lines at the end don't count | It is how beginners write Python, and an extra space is not a wrong answer |
| D-2026-12-24-20 | The language follows the subject: Python for PYTHON, JavaScript for the rest | It needs no new column and no migration |
| D-2026-12-24-21 | A streak day is a day, in Kampala time, with a lesson finished, a challenge tried or work handed in. Today only breaks the streak once it is over | It rewards trying, not only being right |
| D-2026-12-24-22 | Three easy Python challenges are open from the first day. The others open after their lesson, as before | The Python lessons are in Trimester 3, and a new student should be able to try it at once |

## Amendments, 2026-12-24, JavaScript and STEM

| ID | Decision | Why |
|---|---|---|
| D-2026-12-24-23 | STEM is a subject of its own in the database, and its questions are single multiple-choice quizzes with the topic in the title | It uses the question type that exists. A quiz with many questions and one score is still only a suggestion |
| D-2026-12-24-24 | Every STEM answer is worked out a second time, without the answer key, and the test suite holds that second working | A wrong key teaches something wrong |
| D-2026-12-24-25 | JavaScript code is loaded as a script of its own, and starts afresh for every case | It is the way to get true line numbers in every browser, and nothing is left over from one case to the next |

## Amendment, 2026-12-24, one club

| ID | Decision | Why |
|---|---|---|
| D-2026-12-24-26 | There is one club, Innovation Club, and AI is part of its lessons. No form offers "AI Club". The columns `innovation` and `ai` stay in the database, unused | The owner's words. Dropping columns would lose what earlier students answered |

## Amendment, 2026-12-24, live classes

| ID | Decision | Why |
|---|---|---|
| D-2026-12-24-27 | Live classes run inside the site on Cloudflare Realtime, as EDUCOM's do. No links to calls in other apps | The owner's words. One place to join, and the club decides who is in the room |
| D-2026-12-24-28 | Every request goes through one address, `/api/class/[id]`, which checks the person, their school and their seat each time. The page is never trusted, and what an offer carries is read from the offer itself | A hidden button protects nothing |
| D-2026-12-24-29 | Students never send video, and send sound only while staff allow it. They see each other as a first name and one initial | They are children. There is no private picture or call between them |
| D-2026-12-24-30 | Picture and sound are not recorded. Chat is kept with the session, and staff can read it afterwards, hidden messages too | Someone must be able to look into a complaint |
| D-2026-12-24-31 | Only `/class/...` may use the camera, the microphone or the screen. Links to it load the page afresh, because a browser keeps the rights of the page it first opened | Every other page stays locked, as before |

## Amendment, 2026-12-24, the new design

| ID | Decision | Why |
|---|---|---|
| D-2026-12-24-32 | The 3D scene is a hill climbed in six terraces. It replaces the Babylon scene, and the design note that made that one "core identity" | Makindye is a hill, and the club is a climb in six steps. The scene now says what the club does without reading |
| D-2026-12-24-33 | The hill is drawn with our own small WebGL code, over a still picture that shows first. Weak phones, data saver, slow links, reduced motion and browsers without 3D keep the picture | Most visitors are on phones and pay for data |
| D-2026-12-24-34 | Light colours first, dark by the device or by choice | It is read outdoors. The dark page looked like many others |
| D-2026-12-24-35 | Home pages lead with the next thing to do, and numbers come after | Numbers told people how they stood, not what to do |
| D-2026-12-24-36 | Gold is only for points and demo day, blue means "you can press this" | A colour that means one thing can be read at a glance |

## Amendment, 2026-12-24, the rest of the class features and the home pages

| ID | Decision | Why |
|---|---|---|
| D-2026-12-24-37 | The server decides who is in which room, who waits and who may draw. A page is told only about people it may see and hear | Same rule as D-28 |
| D-2026-12-24-38 | Breakout rooms are off until staff open them, staff can visit any room, and chat in a room is kept with the class | Children are never alone with each other unseen |
| D-2026-12-24-39 | The word filter stops a message and tells the student why. It raises no alarm | An alarm needs someone whose job it is to answer it. Nobody has that job here yet |
| D-2026-12-24-40 | A staff meeting is a session students never see, and every member of staff in it can run it | The club's staff meetings are small |
| D-2026-12-24-41 | Each role's home answers what that person came to do on the first phone screen. Numbers come last | Continues D-35 |
