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
- **First admin:** made for the owner.
- **To go back:** redeploy commit `b9a2cf9` in Vercel. Its tables are still there.
- **Checks:** V-2026-12-24-03.

## C-2026-12-24-04: Python practice, a streak and weekly points

- **Asked for by the owner** on 2026-12-24 at 14:25 Kampala ("Yes, build those"), and at 14:30: students must be able to practise there, with code that runs without errors that are not their own. Built for a preview. Going live needs a separate yes.
- **New files:** `src/lib/python.ts`, `src/lib/python-runner.ts`, `src/components/Rhythm.tsx`, `content/python-challenges.ts`, `scripts/python-files.ts`, `tests/python.test.ts`.
- **Changed:** the practice pages and actions, the student Home page, the challenge editor, `src/lib/rules.ts`, `src/lib/runner.ts`, `src/lib/scores.ts`, `content/challenges.ts`, the seed and build scripts, `next.config.ts`, `package.json` (adds `pyodide` 314.0.8), `.gitignore`.
- **What a student sees:** 25 Python challenges, 9 of them whole programs that read `input()` and print, and 16 functions. Errors give the line, the reason and a hint. A near miss says whether only capitals, spaces or decimal places differ. Home shows a streak and the points of the last 12 weeks.
- **Faults found by testing in a real browser, and mended:** Python refused the older kind of worker; fast typing after Enter put letters in the wrong place; a run left on another challenge used up the next one's time; one slow or broken download lost everything that had arrived.
- **No database migration.** Starter content only adds challenges that are missing.
- **Decisions:** D-2026-12-24-16 to 22. **Risks:** R-2026-12-24-09 to 13. **Checks:** V-2026-12-24-04.
- **Note:** C-2026-12-24-03 is on the branch `brain/live-2026-12-24`, which waits for the owner. Both add to the ends of the same files, so whichever is merged second needs both sets of lines kept.

## C-2026-12-24-05: Python practice goes live

- **Approved by the owner** on 2026-12-24 at 15:39 Kampala, in the words "Put it live". Pull request 3 was merged as `d12de3b`.
- **Before:** a copy of the live database was made, S-2026-12-24-05.
- **Effect:** 25 Python challenges were added, 48 in all. No table changed, and accounts, lessons and older challenges are the same as before.
- **To go back:** redeploy `7411a95` in Vercel, and hide the 25 Python challenges, because that version would try to run them as JavaScript.
- **Checks:** V-2026-12-24-05.

## C-2026-12-24-06: more JavaScript, a STEM subject, clearer JavaScript errors

- **Asked for by the owner** on 2026-12-24 at 15:56 Kampala ("add js and stem to the list"). Built for a preview. Going live needs a separate yes.
- **New files:** `content/javascript-challenges.ts` (26 challenges), `content/stem-challenges.ts` (40 questions), `tests/stem.test.ts`, migration `20261224131500_stem_subject`.
- **Changed:** `src/lib/runner.ts`, the challenge page, `src/lib/format.ts`, `content/challenges.ts`, `scripts/seed-content.ts`, `prisma/schema.prisma`.
- **What a student sees:** 34 JavaScript code challenges in place of 8, easy to hard. A STEM subject with ten questions each in physics, chemistry, biology and maths, open from the first day. JavaScript mistakes now give the line, the reason and a hint, as Python's do.
- **Decisions:** D-2026-12-24-23 to 25. **Risks:** R-2026-12-24-14, 15. **Checks:** V-2026-12-24-06.

## C-2026-12-24-07: an admin account reset on the live site

- **Asked for by the owner** on 2026-12-24 at 15:57 Kampala ("Reset it"). One account got a new one-time code, its earlier code stopped working, and no other account changed. It is in the activity log. The code went to the owner only.

## C-2026-12-24-08: one club, no choice on forms, and JavaScript and STEM go live

- **Asked for by the owner** on 2026-12-24 at 16:34 Kampala: "both now, but remove the selection for ai club and innovation club from all forms because, its the innovation club that intergrates ai into the lessons".
- **Changed:** the registration form and its action, the form a patron uses to add or edit a student, the students table (its Clubs column is gone), and the invented people for previews. New students belong to Innovation Club without being asked.
- **Kept:** the two old columns and every value in them. Nothing reads them any more, and editing a student leaves them alone.
- **Also:** what a student typed is put back if a run closes the tab (`Workspace.tsx`).
- **Goes live with:** C-2026-12-24-06.
- **Decision:** D-2026-12-24-26. **Risk:** R-2026-12-24-16. **Checks:** V-2026-12-24-07.

## C-2026-12-24-09: live classes inside the site

- **Asked for by the owner** on 2026-12-24, 16:50 to 16:54 Kampala: "add live sessions to anyone but the student", "use the same service with educom, dont use external links, lets have the live class service, i will insert the keys". Built for a preview. Going live needs a separate yes, and the keys.
- **Was there already:** staff could plan and edit sessions and take a register, and paste a link to a call in another app.
- **New files:** `src/lib/live-rules.ts` (the rules, no database), `src/lib/live.ts` (who may do what), `src/lib/realtime.ts` (the video service, server only), `src/app/api/class/[id]/route.ts`, `src/app/class/[id]/` (page, `Room.tsx`, `rtc.ts`), `tests/live.test.ts`, migration `20261224170000_live_classes`. `realtime.ts` and `rtc.ts` are adapted from EDUCOM, the owner's own code.
- **Changed:** the Sessions pages and actions, Home, the form (the joining link is gone, a "live class" tick is new), `next.config.ts`, `prisma/schema.prisma`, the light green in `globals.css` (it was too pale on a tint).
- **What staff get:** plan a live class, start it, send camera, microphone and screen, see raised hands, let a student speak, mute or remove them and let them back in, pause the chat, hide a message, end the class, cancel a planned session.
- **What students get:** "Live now" on Home and Sessions with Join, a notice when it starts, picture and sound with three data settings, a raised hand, chat. They join with nothing sent, and never send video.
- **Attendance:** when staff end a class, students who were in it for at least half the time are marked present, unless staff had marked them already. Minutes show in the register. Nobody is marked absent by the site.
- **Database:** five new columns on `club_sessions` and two new tables, `live_seats` and `live_messages`. Nothing dropped. `joinUrl` stays, unused.
- **Not included, though EDUCOM has them:** whiteboard, breakout rooms, waiting room.
- **Decisions:** D-2026-12-24-27 to 31. **Risks:** R-2026-12-24-18 to 21. **Checks:** V-2026-12-24-08.

## C-2026-12-24-10: a new design for the whole site

- **Asked for by the owner** on 2026-12-24 at 15:59 Kampala: "make the 3d design at the website front carry sense, infact employ ui and ux sklills and please redesign the interface". Built for a preview. Going live needs a separate yes.
- **The front page:** the 3D ball is gone. In its place is a hill with six terraces, one for each trimester, and on each terrace stands what students build in it. A student in the club's blue walks up between them. Six buttons, the arrow keys or a drag move the view. `src/components/hill/`.
- **The look:** daylight colours, dark when the device asks for it or the person chooses it, one family of letters (Ubuntu Sans), text of 16 px and more, buttons 44 px high.
- **On a phone:** a menu on the public pages, and a tab bar with More on the signed-in ones.
- **Menus:** the 17 links an admin had in one list are in named groups. A page's title is the word in the menu that leads to it.
- **Home:** a student sees the next lesson, what is coming up and their climb before any number. Staff see what waits for them first, with "Set work", "Plan a session" and "Add a student" beside it.
- **Practice:** 114 challenges are grouped by subject and level.
- **Not changed:** what any feature does, the curriculum, the club's name, the prize page's address and words. The prize page takes the new colours and letters.
- **Removed packages:** `@babylonjs/core`, Syne, Outfit. **Added:** `@fontsource-variable/ubuntu-sans`.
- **Decisions:** D-2026-12-24-32 to 36. **Risks:** R-2026-12-24-22, 23. **Checks:** V-2026-12-24-09.

Amendment to C-2026-12-24-09 and 10, 2026-12-24 at 17:53 Kampala: the owner added the keys and said "push straight to production", for live classes and the new design together, and for the rest of EDUCOM's live class features as they are built. `scripts/check-live-keys.ts` is new: the build log says whether the four settings are there and whether Cloudflare accepts them, never a value.

Amendment to C-2026-12-24-09, 2026-12-24: the line "Not included, though EDUCOM has them: whiteboard, breakout rooms, waiting room" no longer holds. They are built, see C-2026-12-24-11.

## C-2026-12-24-11: the rest of EDUCOM's live class features

- **Asked for by the owner** on 2026-12-24 at 17:53 Kampala ("i need all the features that were in the educom live here ... push straight to production") and 17:59 ("release all that at once, not piece by piece").
- **New for staff:** a whiteboard (pen, eraser, shapes, text, graphs, undo, kept with the class), breakout rooms with sharing out and visiting, a waiting room, open microphones, a class for some classes only, staff meetings students never see, an agenda, starting a class now without planning it.
- **New for everyone in a class:** full screen, a sound meter, a connection check with details, and a word filter on the chat.
- **New files:** `src/lib/board.ts`, `src/lib/word-filter.ts`, `src/app/class/[id]/{Board,Stage,Panels,Signal}.tsx`, `look.ts`, `tests/board.test.ts`, migration `20261224190000_class_rooms_and_board`.
- **Database:** six new columns on `club_sessions`, two on `live_seats`, one on `live_messages`, and a new table `live_strokes`. Nothing dropped.
- **Mended while testing against Cloudflare itself,** where the stand-in had shown nothing wrong, all in `rtc.ts`: (1) turning the camera off broke the teacher's whole connection, because the browser refuses the service's answer when a camera sent in two sizes is only paused, so nothing could be sent again; what a person sent is now ended for good and sent anew. (2) A picture that came back was put in a place the student's side had closed, and stayed away; that place is now opened again. (3) An offer that gets no answer is taken back.
- **Not included, with the reason:** joining by a parent for a child (no parent accounts here), a lesson's subject (sessions have none), safeguarding cases and alerts, a switch for a whole school, the app and API addresses, translations.
- **Not recorded.** EDUCOM's live classes have no recording either.
- **Decisions:** D-2026-12-24-37 to 40. **Risks:** R-2026-12-24-24 to 26. **Checks:** V-2026-12-24-10.

## C-2026-12-24-12: a home page for each role, and tables that fit a phone

- **Asked for by the owner** on 2026-12-24 at 18:12 Kampala: "think about the ui and ux of the dashdoards too".
- **Student:** a class that is live comes first, then the next lesson and work due. Work that is late but can still be handed in stays there for 14 days.
- **Patron:** what waits, the next session with "Start the class" once it may start, then who has been quiet for a week, by name.
- **Operator:** the same for the school, and each patron with the day they were last here.
- **Admin:** problems across schools first (no patron, new school names, registrations waiting), schools with problems at the top, totals last. An empty site shows three steps to get going.
- **Everywhere:** long tables turn into cards on a phone, so no column is hidden. A button at the top of a long list leads to its form. Registrations can be ticked all at once. A link to the form with the school filled in can be copied. A thin line shows that a page is on its way, and a page that fails says what to do.
- **Presses:** starting today's class 4 before, 2 now. Accepting many registrations: one tick for each before, 3 presses in all now. Seeing whether patrons have signed in: 3 before, none now.
- **New files:** `src/components/{NavWait,ShareLink,NoSchool,TickAll}.tsx`, `src/app/dashboard/error.tsx`.
- **Decisions:** D-2026-12-24-41. **Checks:** V-2026-12-24-11.
- **Also mended:** on a computer, Home opened part of the way down after signing in or by its link. Its parts now sit in one box, and links no longer scroll smoothly between pages (`data-scroll-behavior` on the page). All 61 menu moves of four roles open at the top.

## C-2026-12-24-13: live classes, the new design and the home pages go live together

- **Approved by the owner** on 2026-12-24 at 17:53 Kampala, "push straight to production", and at 17:59, "release all that at once, not piece by piece". Pull request 5 was merged as `7c679d2` at 19:18.
- **Goes live:** C-2026-12-24-09 to 12.
- **Before:** a copy of the live database was made, S-2026-12-24-07.
- **Effect:** two migrations ran. Accounts, lessons and challenges are the same as before.
- **To go back:** redeploy `34bb607` in Vercel. That version ignores the new columns and tables, so the database can stay as it is.
- **Checks:** V-2026-12-24-12.
