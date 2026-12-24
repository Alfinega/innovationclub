// The club's own starter lessons, written for this project around the six-trimester curriculum.
// They are added once per slug. Later edits happen on the Content page and are never overwritten.

export type LessonSeed = { slug: string; trimester: number; title: string; summary: string; minutes: number; body: string };

export const LESSONS: LessonSeed[] = [
  {
    slug: "how-a-computer-runs-your-code", trimester: 1, minutes: 20, title: "How a computer runs your code",
    summary: "What the processor, memory and storage each do while a program runs.",
    body: `Every program you will write uses the same three parts of the machine.

- **Storage** keeps files when the power is off. Your program sleeps here.
- **Memory (RAM)** holds what is being used right now. It is fast, and it forgets everything when the power goes.
- **The processor (CPU)** follows instructions, one tiny step at a time, billions of times a second.

## Opening an app, step by step

1. You tap the icon.
2. The operating system copies the program from storage into memory.
3. The processor reads the instructions from memory and follows them.
4. Your unsaved work lives in memory until you save it to storage.

That is why an unsaved essay is lost when the power cuts, and why a phone with little free memory slows down when many apps are open.

## Bits and bytes

A **bit** is a single 0 or 1. Eight bits make a **byte**, enough for one letter of English text. A page of plain text is about 2,000 bytes. A photo from your phone is often more than 2,000,000.

## Your task

Find the storage and memory of one phone or computer near you. Write down both numbers, and explain to a friend which one decides how many photos fit and which one decides how many apps stay open.`,
  },
  {
    slug: "files-folders-and-paths", trimester: 1, minutes: 20, title: "Files, folders and paths",
    summary: "Name and arrange files the way a developer does, so that nothing gets lost.",
    body: `A **path** is the address of a file. It lists each folder on the way, from the outside in.

\`\`\`
projects/school-site/images/logo.png
\`\`\`

Read it as: inside projects, open school-site, then images, and there is logo.png.

## Two kinds of path

- An **absolute path** starts at the very top of the disk or website, like \`/home/nakato/projects\`.
- A **relative path** starts where you are now. \`images/logo.png\` means "from here, go into images". Two dots, \`..\`, mean "go up one folder".

If a page in \`school-site/pages\` needs the logo, its path is \`../images/logo.png\`: up one, then into images.

## Names that cause no trouble

- Use small letters. Many web servers treat \`Logo.png\` and \`logo.png\` as two different files.
- Use a dash in place of a space: \`sports-day.html\`.
- Say what the file is. \`final2-new.docx\` helps nobody.

## Your task

Make a folder called \`innovation-club\` with three folders inside it: \`notes\`, \`websites\` and \`images\`. Save one file in each. Then write the relative path from \`notes\` to the file in \`images\`.`,
  },
  {
    slug: "spreadsheets-are-programs", trimester: 1, minutes: 30, title: "Spreadsheets are programs",
    summary: "Cells as variables, formulas as functions, and IF as your first decision.",
    body: `You may have used a spreadsheet to type a list. It can do far more: it is a small programming language.

- A **cell** such as \`B2\` is a variable. It has a name and holds a value.
- A **formula** such as \`=B2+C2\` is an instruction. When B2 changes, the answer changes too.
- A **function** such as \`SUM\` takes inputs and gives back one result.

\`\`\`
=SUM(B2:B31)        adds thirty cells
=AVERAGE(B2:B31)    finds their average
=MAX(B2:B31)        finds the highest
\`\`\`

## Making a decision

\`IF\` takes three inputs: a question, the answer when it is true, and the answer when it is false.

\`\`\`
=IF(B2>=50, "Pass", "Try again")
\`\`\`

You can put one IF inside another:

\`\`\`
=IF(B2>=80, "Distinction", IF(B2>=50, "Pass", "Try again"))
\`\`\`

The spreadsheet checks from left to right and stops at the first true answer. That is exactly how \`if\` and \`else\` work in every language you will meet later.

## Your task

Make a mark sheet for ten invented students with three subjects each. Add a total, an average and a grade made with IF. Change one mark and watch the grade follow it.`,
  },
  {
    slug: "your-first-web-page", trimester: 1, minutes: 35, title: "Your first web page",
    summary: "Build a page with HTML, using tags that say what each part means.",
    body: `HTML describes what is on a page. You wrap content in **tags**, and most come in pairs: one to open, one to close.

\`\`\`
<!doctype html>
<html lang="en">
  <head>
    <title>Kampala Chess Club</title>
  </head>
  <body>
    <h1>Kampala Chess Club</h1>
    <p>We meet every Friday at 4 pm.</p>
    <a href="join.html">Join us</a>
  </body>
</html>
\`\`\`

## Choose tags for their meaning

- \`h1\` to \`h6\` are headings. Use one \`h1\`, then go down in order, like chapters in a book.
- \`p\` is a paragraph.
- \`ul\` and \`ol\` are lists. Each line inside is an \`li\`.
- \`img\` shows a picture. Its \`alt\` text describes the picture for people who can't see it.
- \`nav\`, \`main\` and \`footer\` mark the big areas of a page.

A phone's screen reader uses these tags to guide a blind visitor, and a search engine uses them to understand your page. A page made only of \`div\` tells them nothing.

## Attributes

The extra words inside an opening tag are attributes. In \`<a href="join.html">\`, the attribute is \`href\` and it says where the link goes.

## Your task

Build a page about something you know well, with one main heading, two smaller ones, a list, a link and a picture with alt text. Open it in a browser on a phone.`,
  },
  {
    slug: "css-boxes-and-small-screens", trimester: 1, minutes: 35, title: "CSS: boxes and small screens",
    summary: "Style a page, understand the box around everything, and make it fit a phone.",
    body: `CSS says how a page looks. A rule picks some elements, then sets their properties.

\`\`\`
p {
  color: #333333;
  line-height: 1.6;
}
\`\`\`

## Everything is a box

Around the content of every element there are three layers, from the inside out:

1. **padding**, the space inside the border
2. **border**, the line itself
3. **margin**, the space outside, between this box and the next

By default, width counts the content only. Add this line and width will include padding and border, which is what most people expect:

\`\`\`
* { box-sizing: border-box; }
\`\`\`

## Made for a phone first

Most of your visitors will hold a phone. Write the small layout first, then add to it when there is room.

\`\`\`
.cards { display: grid; gap: 16px; }

@media (min-width: 700px) {
  .cards { grid-template-columns: 1fr 1fr; }
}
\`\`\`

On a phone the cards sit one under another. From 700 pixels wide, they sit in two columns. The page also needs this line inside its \`head\`:

\`\`\`
<meta name="viewport" content="width=device-width, initial-scale=1">
\`\`\`

## Your task

Style the page from your last lesson. Give it a readable font size, space around the text and two columns on a wide screen. Test it on a real phone.`,
  },
  {
    slug: "variables-and-decisions", trimester: 2, minutes: 30, title: "JavaScript: variables and decisions",
    summary: "Store values, compare them, and let the program choose what to do.",
    body: `JavaScript is the language that makes a web page do things.

\`\`\`
const school = "Hilltop High";
let visitors = 0;
visitors = visitors + 1;
\`\`\`

Use \`const\` for a name that always points at the same value, and \`let\` when it will change. Start with \`const\`. Change it to \`let\` only when you must.

## Kinds of value

- A **string** is text in quotes: \`"Kampala"\`
- A **number** has no quotes: \`42\` or \`3.5\`
- A **boolean** is \`true\` or \`false\`

Mind the quotes. \`"2" + "3"\` joins text and gives \`"23"\`. \`2 + 3\` adds numbers and gives \`5\`.

## Choosing

\`\`\`
const mark = 72;

if (mark >= 80) {
  console.log("Distinction");
} else if (mark >= 50) {
  console.log("Pass");
} else {
  console.log("Try again");
}
\`\`\`

Use \`===\` to ask if two things are equal. One \`=\` puts a value into a name, which is a different thing and a common mistake.

## Your task

Write a program that looks at the hour, from 0 to 23, and prints Good morning, Good afternoon or Good evening. Then solve the practice challenges that open after this lesson.`,
  },
  {
    slug: "functions-and-loops", trimester: 2, minutes: 35, title: "JavaScript: functions and loops",
    summary: "Give a piece of work a name, and repeat it without copying code.",
    body: `A **function** is a named piece of work. It takes inputs, called parameters, and gives back a result with \`return\`.

\`\`\`
function area(width, height) {
  return width * height;
}

area(4, 5); // 20
\`\`\`

\`return\` hands the answer back to whoever called the function. \`console.log\` only shows it on the screen. The practice challenges check what you **return**.

## Lists and loops

An **array** holds many values in order. The first one is number 0.

\`\`\`
const marks = [64, 81, 47];
marks[0];      // 64
marks.length;  // 3
\`\`\`

A loop visits each value in turn:

\`\`\`
function total(marks) {
  let sum = 0;
  for (const mark of marks) {
    sum = sum + mark;
  }
  return sum;
}
\`\`\`

Follow it by hand with \`[64, 81, 47]\`. The sum goes 0, 64, 145, 192. Tracing a loop on paper like this is the quickest way to find a mistake.

## Your task

Write a function called \`highest\` that takes a list of marks and returns the largest one. Trace it on paper with three marks before you run it.`,
  },
  {
    slug: "pages-that-respond", trimester: 2, minutes: 40, title: "Pages that respond",
    summary: "Find elements, listen for clicks, and change the page.",
    body: `When a browser opens your HTML, it builds a tree of objects from it, called the **DOM**. JavaScript can read that tree and change it.

\`\`\`
<p>Clicks: <span id="count">0</span></p>
<button id="add">Add one</button>

<script>
  let clicks = 0;
  const count = document.querySelector("#count");

  document.querySelector("#add").addEventListener("click", () => {
    clicks = clicks + 1;
    count.textContent = clicks;
  });
</script>
\`\`\`

There are three steps, and you will use them again and again:

1. **Find** the element with \`querySelector\`.
2. **Listen** for something to happen with \`addEventListener\`.
3. **Change** the page.

## Stay safe with text

Use \`textContent\` to show anything a person typed. With \`innerHTML\`, a visitor could type tags that your page would then run as code. That is a real attack, and it starts with one careless line.

## Your task

Build a page with a box for a name and a button. When the button is pressed, greet the person by name. If the box is empty, ask for a name in place of the greeting.`,
  },
  {
    slug: "tables-and-questions", trimester: 2, minutes: 40, title: "Databases: tables and questions",
    summary: "Keep data in tables, link them, and ask questions in SQL.",
    body: `A web app needs to remember things after the page closes. A **database** keeps them in tables.

A table has **columns**, which say what is kept, and **rows**, one for each thing.

\`\`\`
students
id | name    | class
1  | Achieng | Senior 2
2  | Mukasa  | Senior 3
\`\`\`

## Asking questions

SQL is close to plain English:

\`\`\`
SELECT name FROM students WHERE class = 'Senior 2';
SELECT COUNT(*) FROM students;
INSERT INTO students (name, class) VALUES ('Okello', 'Senior 1');
\`\`\`

## Linking tables

Don't write a student's name on every payment. If the name is wrong, you would have to correct it in many places. Give each student an \`id\`, and store that number instead:

\`\`\`
payments
id | student_id | amount
1  | 2          | 50000
\`\`\`

\`student_id\` is a **foreign key**. It says: look this person up in the students table. Here payment 1 belongs to Mukasa.

\`\`\`
SELECT students.name, payments.amount
FROM payments
JOIN students ON students.id = payments.student_id;
\`\`\`

## Your task

On paper, design the tables for a school library: books, students and loans. Decide which columns link them, and write the question that lists every book that is out right now.`,
  },
  {
    slug: "hello-python", trimester: 3, minutes: 30, title: "Hello, Python",
    summary: "The ideas you know from JavaScript, in a language made to read like English.",
    body: `Python keeps its rules few and its code short.

\`\`\`
name = input("What is your name? ")
age = int(input("How old are you? "))
print("Hello", name)
print("In ten years you will be", age + 10)
\`\`\`

- There is no \`let\` or \`const\`. You name a value and use it.
- \`input\` always gives back text, so \`int(...)\` turns it into a whole number.
- There are no curly brackets. **Spaces at the start of a line** show what belongs together.

\`\`\`
mark = 72
if mark >= 80:
    print("Distinction")
elif mark >= 50:
    print("Pass")
else:
    print("Try again")
\`\`\`

## Counting

\`\`\`
for number in range(1, 5):
    print(number)
\`\`\`

This prints 1, 2, 3 and 4. \`range\` stops **before** the second number. Remember it, because it catches everyone once.

## Your task

Write a program that asks for a number and prints its times table from 1 to 12.`,
  },
  {
    slug: "python-lists-and-files", trimester: 3, minutes: 35, title: "Python: functions, lists and files",
    summary: "Group your work into functions, and keep results after the program ends.",
    body: `\`\`\`
def average(marks):
    return sum(marks) / len(marks)

print(average([60, 70, 80]))   # 70.0
\`\`\`

\`def\` starts a function. A list goes in square brackets, and its first item is number 0, as in JavaScript.

## Keeping data in a file

\`\`\`
with open("scores.txt", "a") as file:
    file.write("Achieng,81\\n")

with open("scores.txt") as file:
    for line in file:
        name, score = line.strip().split(",")
        print(name, "scored", score)
\`\`\`

- \`"a"\` adds to the end of the file. \`"w"\` would wipe it first, so choose with care.
- \`with\` closes the file for you, even if something goes wrong.
- \`strip\` removes the end of the line, and \`split\` cuts the text at each comma.

## When things go wrong

People type letters where you asked for a number. Plan for it:

\`\`\`
try:
    age = int(input("Age: "))
except ValueError:
    print("Please type a number.")
\`\`\`

## Your task

Write a program that keeps a list of names and scores in a file, and can add a new score or show them all.`,
  },
  {
    slug: "a-window-with-tkinter", trimester: 3, minutes: 40, title: "A window with Tkinter",
    summary: "Turn a Python program into a desktop app with boxes and buttons.",
    body: `Tkinter comes with Python on most computers. It gives your program a window.

\`\`\`
import tkinter as tk

window = tk.Tk()
window.title("Fees calculator")

tk.Label(window, text="Number of terms").pack()
terms = tk.Entry(window)
terms.pack()
result = tk.Label(window, text="")
result.pack()

def work_out():
    try:
        total = int(terms.get()) * 150000
        result.config(text=f"Total: UGX {total:,}")
    except ValueError:
        result.config(text="Please type a whole number")

tk.Button(window, text="Work it out", command=work_out).pack()
window.mainloop()
\`\`\`

## How it fits together

- A **widget** is a piece of the window, such as a Label, an Entry or a Button.
- \`pack\` places the widget in the window.
- \`command=work_out\` tells the button which function to call. There are no brackets after the name, because you hand over the function and don't run it yet.
- \`mainloop\` keeps the window open and waits for clicks.

## Your task

Change the calculator so that it also asks for a membership fee and adds it to the total. Then ask someone who has never seen it to use it, and watch where they stop.`,
  },
  {
    slug: "how-flutter-thinks", trimester: 4, minutes: 35, title: "How Flutter thinks",
    summary: "Build a phone screen out of widgets that sit inside each other.",
    body: `Flutter makes apps for Android and iPhone from one set of code, written in a language called **Dart**.

In Flutter, everything on the screen is a **widget**: a piece of text, a button, the space around them, even the screen itself. You build a screen by putting widgets inside widgets.

\`\`\`
import 'package:flutter/material.dart';

void main() => runApp(const ClubApp());

class ClubApp extends StatelessWidget {
  const ClubApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      home: Scaffold(
        appBar: AppBar(title: const Text('Innovation Club')),
        body: const Center(child: Text('Welcome')),
      ),
    );
  }
}
\`\`\`

Read it from the outside in: an app holds a screen, the screen has a bar and a body, the body centres its child, and the child is some text.

## Two kinds of widget

- A **StatelessWidget** never changes by itself, like a title.
- A **StatefulWidget** remembers something that can change, like a score. When it changes, you call \`setState\` and Flutter draws the screen again.

## Useful pieces

\`Column\` stacks widgets downwards, \`Row\` puts them side by side, \`Padding\` adds space, and \`ListView\` scrolls.

## Your task

Draw one screen of an app your school needs. Mark every widget with a box, then write the boxes as a list, each one indented inside its parent. That list is almost Flutter code already.`,
  },
  {
    slug: "moving-between-screens", trimester: 4, minutes: 30, title: "Moving between screens",
    summary: "Open a second screen, come back, and pass data along.",
    body: `Flutter keeps screens in a stack, like plates. Opening a screen puts a plate on top. Going back takes it off and shows the one below.

\`\`\`
ElevatedButton(
  onPressed: () {
    Navigator.push(
      context,
      MaterialPageRoute(
        builder: (context) => const EventPage(title: 'Sports day'),
      ),
    );
  },
  child: const Text('Open event'),
)
\`\`\`

\`Navigator.push\` opens the new screen. \`Navigator.pop(context)\` closes it.

The second screen receives its data through its constructor, the same way a function receives its inputs:

\`\`\`
class EventPage extends StatelessWidget {
  const EventPage({super.key, required this.title});
  final String title;

  @override
  Widget build(BuildContext context) {
    return Scaffold(appBar: AppBar(title: Text(title)));
  }
}
\`\`\`

## Plan before you build

Draw every screen as a box and every button as an arrow. If a person needs more than three arrows to reach the thing they use most, move it closer to the start.

## Your task

Draw the map of an app with three or four screens. Write on each arrow which data it carries.`,
  },
  {
    slug: "linux-command-line", trimester: 5, minutes: 35, title: "Linux: working by command",
    summary: "Move around, manage files and read permissions without a mouse.",
    body: `Most of the internet runs on Linux computers with no screen at all. You talk to them by typing.

\`\`\`
pwd                    where am I?
ls -l                  what is here, with details
cd projects            go into projects
cd ..                  go up one
mkdir backup           make a folder
cp report.txt backup/  copy a file
mv old.txt new.txt     rename or move
cat notes.txt          show a file
grep fees notes.txt    find lines with "fees"
\`\`\`

**Take care with \`rm\`.** It deletes, there is no bin to rescue from, and it does not ask. Run \`ls\` with the same name first to see exactly what you are about to remove.

## Joining commands

The \`|\` sign sends the output of one command into the next.

\`\`\`
cat register.txt | grep "Senior 2" | wc -l
\`\`\`

This shows the register, keeps only the Senior 2 lines, and counts them.

## Who may do what

\`ls -l\` starts each line with something like \`rw-r--r--\`. Read it in threes: the owner, the group, then everyone else. \`r\` is read, \`w\` is write and \`x\` is run. Here the owner can change the file, and everyone else can only read it.

## Your task

Using only the command line, make a folder, create two files in it, copy one, rename the other, and list the result.`,
  },
  {
    slug: "how-networks-find-each-other", trimester: 5, minutes: 35, title: "How computers find each other",
    summary: "Addresses, names and routers: what happens when you open a website.",
    body: `Every device on a network has an **IP address**, such as \`192.168.1.20\`. It works like the number on a plot: messages need it to arrive.

People remember names better than numbers, so a system called **DNS** keeps a directory that turns \`example.com\` into its address.

## Opening a website

1. You type a name.
2. Your device asks DNS for the address.
3. Your **router** passes the request from your home or school out to the internet.
4. Other routers hand it on, one to the next, until it reaches the server.
5. The server sends the page back in many small pieces called **packets**.
6. Your browser puts the pieces together.

## When it breaks

Test from the nearest point outwards, one step at a time:

- Does another device on the same network work? If yes, the fault is in your device.
- Can you reach the router? If not, check the cable or the Wi-Fi.
- Does \`ping 1.1.1.1\` answer while names fail? Then DNS is the problem.

This order matters more than any tool. Each test cuts the problem in half.

## Your task

Draw your school's or your home's network: every device, the router and the line out. Mark the one part that would cut off everyone if it failed.`,
  },
  {
    slug: "asking-ai-well", trimester: 6, minutes: 30, title: "Asking AI well, and checking the answer",
    summary: "Write clear requests, spot confident mistakes, and stay the author of your work.",
    body: `An AI assistant predicts likely words from what it has seen before. That makes it quick and useful, and it also means it can be **confidently wrong**.

## A request that works

Compare "help with my website" with this:

> I am building a page for a school chess club in HTML and CSS. On a phone, the menu covers the heading. Here is my CSS. Explain why it happens, then show the smallest change that fixes it.

The second one gives four things:

1. **Who and what for:** a school chess club page
2. **The problem:** the menu covers the heading on a phone
3. **The material:** the actual code
4. **The answer you want:** an explanation, then a small fix

## Check before you trust

- Run the code. Read it first, and ask about any line you can't explain.
- Look up facts, names and numbers in a second place.
- Watch for invented books and links. They often look perfect.

## Keep people safe

Never paste passwords, phone numbers, marks or anyone's private details into an AI tool.

## Stay the author

If you can't explain a line, it isn't your work yet. Use AI as a tutor who shows you how, and then close the window and write it again yourself.

## Your task

Ask an AI tool to explain something you already know well. Find one thing it left out or got wrong.`,
  },
  {
    slug: "pitching-your-project", trimester: 6, minutes: 30, title: "Pitching your project in three minutes",
    summary: "Tell people the problem, show it solved, and ask for one thing.",
    body: `On demo day you have about three minutes. Your guests are parents, teachers and business owners. Most of them do not write code, and they don't need to.

## A shape that works

1. **The person and the problem, 30 seconds.** "Our school secretary spends every Monday copying names from paper."
2. **Show it, 90 seconds.** Use the real app, live. Do the one thing it does best.
3. **What changed, 30 seconds.** "It now takes her ten minutes."
4. **One ask, 30 seconds.** "We need two more schools to test it next term."

Name the tools you used only if somebody asks.

## Prepare for trouble

- Put a recording of the demo on your phone in case the internet fails.
- Sign in and open every page before you walk up.
- Use invented names in the demo, never real students' details.

## Questions you will get

"Who else does this?", "What does it cost to run?" and "What happens if you leave the school?" are fair questions. Prepare one honest sentence for each. "We don't know yet, and this is how we'll find out" is a good answer.

## Your task

Write your pitch as four sentences, one for each part. Say it aloud to someone at home and time it. Then ask them what the problem was. If they can't tell you, change the first sentence.`,
  },
];
