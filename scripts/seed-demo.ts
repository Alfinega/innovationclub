import { db } from "../src/lib/db";
import { hashPassword } from "../src/lib/secrets";
import { mayMigrate } from "../src/lib/database-url";
import { pointsFor } from "../src/lib/rules";
import { seedContent } from "./seed-content";

// Invented people and schools, for trying the app out. Nobody here is real.
// npm run db:demo      on an empty database on this computer, with DEMO_PASSWORD set.
// A preview build runs it too, on the preview's own database. There, no password is set:
// each demo account waits for a one-time code, like any other new account.
const host = new URL(process.env.DATABASE_URL ?? "postgresql://none").hostname;
const preview = process.env.VERCEL_ENV === "preview" && mayMigrate();
if (!preview && !["localhost", "127.0.0.1"].includes(host)) {
  console.error("Refused: that database is not on this computer.");
  process.exit(1);
}
const password = preview ? undefined : process.env.DEMO_PASSWORD;
if (!preview && (!password || password.length < 10)) {
  console.error("Set DEMO_PASSWORD to at least 10 characters. Every demo account uses it.");
  process.exit(1);
}

const day = (n: number, hour = 13) => { const d = new Date(Date.now() + n * 86400_000); d.setUTCHours(hour, 0, 0, 0); return d; };
const NAMES = ["Amina Demo", "Brian Sample", "Carol Example", "David Trial", "Esther Mock", "Farouk Test", "Grace Pretend", "Henry Madeup"];

async function main() {
  if (await db.user.count()) return console.log("[demo] this database already has accounts, so nothing was added.");
  await seedContent();
  const passwordHash = password ? await hashPassword(password) : null;
  const user = (username: string, name: string, role: "ADMIN" | "OPERATOR" | "PATRON" | "STUDENT", schoolId?: string) => db.user.create({ data: { username, name, role, schoolId, passwordHash } });
  const [one, two] = await Promise.all(["Hilltop Demo College", "Lakeside Demo School"].map((name, i) => db.school.create({ data: { name, slug: `demo-${i + 1}`, district: "Kampala", checkedAt: new Date() } })));
  await user("demo.admin", "Demo Admin", "ADMIN");
  await user("demo.operator", "Demo Operator", "OPERATOR", one.id);
  await user("demo.patron", "Demo Patron", "PATRON", one.id);
  await user("demo.patron2", "Second Patron", "PATRON", two.id);

  const lessons = await db.lesson.findMany({ orderBy: [{ trimester: "asc" }, { position: "asc" }] });
  const challenges = await db.challenge.findMany({ orderBy: { slug: "asc" } });
  const students = [];
  for (const [i, name] of NAMES.entries()) {
    const school = i < 6 ? one : two;
    const [firstName, lastName] = name.split(" ");
    const u = await user(name.toLowerCase().replace(" ", "."), name, "STUDENT", school.id);
    students.push(await db.student.create({ data: { firstName, lastName, className: `Senior ${1 + (i % 4)}`, schoolId: school.id, userId: u.id, status: "ACTIVE" } }));
    await db.lessonProgress.createMany({ data: lessons.slice(0, 9 - i).map((l) => ({ userId: u.id, lessonId: l.id })) });
    await db.solve.createMany({ data: challenges.slice(i, i + 9 - i).map((c, n) => ({ userId: u.id, challengeId: c.id, points: pointsFor(c.difficulty, c.kind, 0), solvedAt: day(-n * 3 - i) })) });
  }
  // A few weeks of tries, so the streak and the chart have something to show.
  for (const [i, s] of students.entries())
    await db.attempt.createMany({ data: [0, 1, 2, 3, 6, 7, 9, 13, 14, 15, 20].filter((d) => d >= i).map((d) => ({ userId: s.userId!, challengeId: challenges[d % challenges.length].id, correct: false, answer: "0", createdAt: day(-d, 8) })) });
  await db.student.createMany({ data: [["Irene", "Waiting"], ["Joel", "Waiting"]].map(([firstName, lastName]) => ({ firstName, lastName, className: "Senior 1", schoolId: one.id })) });

  const mine = students.slice(0, 6);
  const past = await db.clubSession.create({ data: { schoolId: one.id, title: "Building our first pages", startsAt: day(-7), place: "Computer lab" } });
  await db.attendance.createMany({ data: mine.map((s, i) => ({ sessionId: past.id, studentId: s.id, status: (["PRESENT", "PRESENT", "LATE", "PRESENT", "ABSENT", "EXCUSED"] as const)[i] })) });
  await db.clubSession.create({ data: { schoolId: one.id, title: "Functions and loops workshop", startsAt: day(3), place: "Computer lab" } });
  await db.clubSession.create({ data: { schoolId: one.id, title: "Live help with your projects", startsAt: day(1), minutes: 60, online: true } });
  const done = await db.assignment.create({ data: { schoolId: one.id, title: "A page about your school", instructions: "Build one page with a heading, a list, a picture with alt text and a link.", kind: "PROJECT", maxMarks: 50, opensAt: day(-14), dueAt: day(-4) } });
  await db.submission.createMany({ data: mine.slice(0, 4).map((s, i) => ({ assignmentId: done.id, studentId: s.id, text: "Here is my page.", submittedAt: day(-5), ...(i < 2 && { mark: 42 - i * 9, feedback: "Clear headings. Add alt text to the second picture.", markedAt: day(-3) }) })) });
  await db.assignment.create({ data: { schoolId: one.id, title: "Marks calculator", instructions: "Write a function that takes a list of marks and returns the average.", opensAt: day(-1), dueAt: day(6) } });
  const cup = await db.competition.create({ data: { name: "Demo Coding Challenge", stage: "School round", startsOn: day(20), endsOn: day(22), feePerLearner: 20_000, categories: ["Web design", "Python", "JavaScript", "Data"] } });
  await db.teamEntry.create({ data: { competitionId: cup.id, schoolId: one.id, studentId: mine[0].id, category: "Web design", status: "CONFIRMED" } });
  const patron = await db.user.findUniqueOrThrow({ where: { username: "demo.patron" } });
  for (const [i, s] of mine.entries()) {
    const fee = await db.fee.create({ data: { studentId: s.id, title: "Term 1 club fee", amount: 150_000, dueOn: day(i < 3 ? 14 : -5) } });
    if (i % 2 === 0) await db.payment.create({ data: { feeId: fee.id, amount: i === 0 ? 150_000 : 50_000, method: "MOBILE_MONEY", paidOn: day(-6), recordedById: patron.id } });
  }
  await db.galleryProject.create({ data: { title: "Chess club site", url: "https://example.com/chess", description: "Fixtures, results and a sign-up form.", trimester: 1, studentNames: "Amina D., Brian S.", schoolId: one.id } });
  console.log("[demo] ready. Sign in as demo.admin, demo.operator, demo.patron or amina.demo.");
}
main().then(() => db.$disconnect(), (err) => { console.error(err.message); process.exit(1); });
