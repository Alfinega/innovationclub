# Innovation Club

Lessons, practice, classes, teams and fees for school coding clubs. An Alffy (Alfinega) project, live at https://innovate.alfinega.com

Read [brain/README.md](brain/README.md) before changing anything. It holds the decisions, risks and test results, and it is append-only.

## Who does what

| Role | Can do |
|---|---|
| Student | Lessons, notes, practice, leaderboard, hand in work, sessions, library, own progress and fees, support |
| Patron | Everything for their own school: students, marking, attendance, teams, fees, support |
| School operator | The same as a patron, plus the patron accounts of that school |
| Admin | Every school, plus schools, people, lessons and challenges, competitions, gallery, activity log |

## Run it on your computer

You need Node.js 24 and Postgres.

```bash
npm install
export DATABASE_URL=postgresql://user:password@localhost:5432/innovationclub
npm run db:migrate
DEMO_PASSWORD=choose-something-long npm run db:demo   # lessons and invented people
npm run dev
```

Sign in as `demo.admin`, `demo.operator`, `demo.patron` or `amina.demo` with the password you chose. The demo refuses any database that is not on your own computer, and any that already has accounts.

## Check a change

```bash
npm run typecheck && npm run lint && npm test && npm run build
```

## Settings

| Name | What for |
|---|---|
| `DATABASE_URL` | Pooled address the app uses |
| `DATABASE_URL_UNPOOLED` | Direct address for migrations, set by Neon for each environment |
| `DIRECT_DATABASE_URL` | The live database's direct address. A preview compares itself with this and never migrates the live one |
| `CF_REALTIME_APP_ID`, `CF_REALTIME_APP_TOKEN` | Live classes, from Cloudflare Realtime. Without them, classes can be planned but not started |
| `CF_TURN_KEY_ID`, `CF_TURN_KEY_TOKEN` | Helps people on strict mobile networks join a live class |

There is no sign-in secret to set: sessions are kept in the database.

## The first admin

```bash
DATABASE_URL=... npm run admin:create -- "Full Name" username
```

It prints a one-time code. The person enters it at `/activate` and chooses their own password.

## Never move

`/makss/zayed/soilSkeleton` is printed in a prize application. Its address and content must stay.
