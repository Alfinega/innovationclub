# Innovation Club brain, start here

Added 2026-12-24 with change C-2026-12-24-01.

## Rules

1. Read this file, then PROJECT, ARCHITECTURE, DECISIONS, RISKS, TASKS and the latest VERIFICATION before changing code.
2. Never delete or rewrite a record. Add a dated amendment under it, or a new record with its own ID.
3. Every significant change gets an ID, `C-YYYY-MM-DD-NN`, in [[CHANGES]], and a matching entry in [[VERIFICATION]].
4. Say VERIFIED, FAILED, PARTIALLY VERIFIED, NOT VERIFIED or BLOCKED, with the command that shows it.
5. This repository is public. No student data, passwords, keys, phone numbers or backup files, here or anywhere else in it.

## Map

```mermaid
mindmap
  root((Innovation Club))
    People
      Students
      Patrons
      School operators
      Admins
    Learning
      Lessons in six trimesters
      Practice and points
      Leaderboard
      Library
    Club work
      Assignments and marks
      Sessions and attendance
      Progress and certificate
      Support
    Running a school
      Registration and approval
      Teams for competitions
      Fee records
    Public site
      Home and programme
      Projects
      Zayed prize page, never moves
    Under it all
      Next.js on Vercel
      Postgres on Neon, schema club
      Own sessions and one-time codes
```

## Records

- [[PROJECT]]: what it is for, and what it does today
- [[ARCHITECTURE]]: how it is built
- [[DECISIONS]]: what was chosen, and why
- [[CHANGES]]: what changed, and when
- [[RISKS]]: what could go wrong
- [[VERIFICATION]]: what was checked, and how
- [[TASKS]]: what is left
- [[SNAPSHOTS]]: states you can go back to
- [[_index]] and the folders beside it: the first version, kept as history. Where they differ from the files above, these win.
