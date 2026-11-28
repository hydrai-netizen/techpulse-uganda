from pathlib import Path
import json

root = Path(".")
catalog = []

courses = {
    "html": {
        "name": "HTML",
        "topics": [
            ("Introduction to HTML", "HTML structures webpage content using elements called tags.", """<!DOCTYPE html>
<html>
<head><title>My Page</title></head>
<body>
  <h1>Hello World</h1>
  <p>My first webpage.</p>
</body>
</html>""", "Create a webpage with a heading and two paragraphs.", "What does HTML stand for?", ["HyperText Markup Language", "HighText Machine Language", "Home Tool Markup Language"], 0),
            ("HTML Elements and Attributes", "Elements define webpage content. Attributes provide additional information. For example, href specifies a link destination.", """<h1>My Website</h1>
<a href="https://example.com">Visit Example</a>
<img src="photo.jpg" alt="A photograph">
<p class="intro">Welcome!</p>""", "Create a heading, a link and an image with alternative text.", "Which attribute specifies a link destination?", ["src", "href", "alt"], 1),
            ("HTML Forms and Semantic Structure", "Forms collect information. Semantic elements such as header, nav, main, section and footer describe the purpose of page regions.", """<header><h1>Registration</h1></header>
<main>
  <form>
    <label>Name:
      <input type="text" required>
    </label>
    <button type="submit">Register</button>
  </form>
</main>
<footer>TECHPULSE UGANDA</footer>""", "Build a simple registration form with a name field and submit button.", "Which element collects user input?", ["form", "footer", "title"], 0)
        ]
    },
    "css": {
        "name": "CSS",
        "topics": [
            ("Introduction to CSS", "CSS means Cascading Style Sheets. It controls colours, spacing, fonts and the layout of HTML pages.", """body {
  background: #F5F3E8;
  color: #344238;
  font-family: Arial, sans-serif;
}
h1 {
  color: #245C45;
}""", "Change a webpage background and heading colour.", "What does CSS control?", ["Database storage", "Webpage appearance", "Server hardware"], 1),
            ("Selectors and the Box Model", "Selectors choose HTML elements. Every element has content, padding, border and margin.", """.card {
  width: 250px;
  padding: 20px;
  border: 2px solid green;
  margin: 15px;
}""", "Create a card with padding, border and margin.", "Which property adds space inside an element's border?", ["margin", "padding", "outline"], 1),
            ("Flexbox and Responsive Design", "Flexbox arranges items along rows or columns. Media queries adapt layouts to different screen sizes.", """.container {
  display: flex;
  gap: 15px;
  flex-wrap: wrap;
}
@media (max-width: 600px) {
  .container { flex-direction: column; }
}""", "Create a flexible row that becomes a column on small screens.", "Which CSS feature adapts styles to screen conditions?", ["Media query", "SQL query", "HTML attribute"], 0)
        ]
    },
    "javascript": {
        "name": "JavaScript",
        "topics": [
            ("JavaScript Fundamentals", "JavaScript adds behaviour to websites. Variables store values and functions group reusable instructions.", """const student = "Alpha";
let score = 85;

function greet(name) {
  return "Hello " + name;
}

console.log(greet(student));""", "Create a variable for your name and a function that greets you.", "Which keyword declares a variable that can be reassigned?", ["const", "let", "static"], 1),
            ("Conditions, Loops and Arrays", "Conditions make decisions. Loops repeat instructions. Arrays store ordered collections of values.", """const marks = [70, 85, 90];

for (let i = 0; i < marks.length; i++) {
  if (marks[i] >= 80) {
    console.log("Good result");
  }
}""", "Create an array of five marks and print each one.", "Which structure stores multiple ordered values?", ["Array", "Boolean", "Function"], 0),
            ("DOM and Events", "The Document Object Model lets JavaScript access and change webpage elements. Events respond to actions such as clicks.", """const button = document.querySelector("button");
const heading = document.querySelector("h1");

button.addEventListener("click", () => {
  heading.textContent = "Button clicked!";
});""", "Make a button change a heading when clicked.", "Which method listens for an event?", ["addEventListener", "getAttribute", "parseInt"], 0)
        ]
    },
    "python": {
        "name": "Python",
        "topics": [
            ("Python Fundamentals", "Python is a general-purpose programming language known for readable syntax. It is used in automation, web development and data analysis.", """name = "Alpha"
age = 20

print("Hello", name)
print("Age:", age)""", "Create variables for your name and age, then print them.", "Which function displays output in Python?", ["echo()", "print()", "show()"], 1),
            ("Python Decisions and Loops", "if and else choose between paths. for and while loops repeat instructions.", """marks = 75

if marks >= 50:
    print("Pass")
else:
    print("Try again")

for number in range(1, 6):
    print(number)""", "Write a program that checks whether a number is positive or negative.", "Which keyword begins a conditional statement?", ["when", "if", "choose"], 1),
            ("Python Functions and Collections", "Functions package reusable code. Lists hold ordered values and dictionaries store key-value pairs.", """def average(numbers):
    return sum(numbers) / len(numbers)

marks = [70, 80, 90]
print(average(marks))

student = {"name": "Amina", "score": 85}
print(student["name"])""", "Write a function that adds two numbers.", "Which Python structure stores key-value pairs?", ["List", "Dictionary", "Tuple"], 1)
        ]
    },
    "c": {
        "name": "C",
        "topics": [
            ("Introduction to C", "C is a compiled programming language. A C program commonly starts execution in the main function.", """#include <stdio.h>

int main(void) {
    printf("Hello, world!\\n");
    return 0;
}""", "Write a program that prints your name.", "Which function is the usual entry point of a C program?", ["start()", "main()", "run()"], 1),
            ("C Variables and Conditions", "Variables have declared types. Conditions allow a program to make decisions.", """#include <stdio.h>

int main(void) {
    int age = 20;

    if (age >= 18) {
        printf("Adult\\n");
    } else {
        printf("Minor\\n");
    }
    return 0;
}""", "Declare an integer and check whether it is even or odd.", "Which type stores a whole number?", ["int", "char*", "float only"], 0),
            ("C Loops and Functions", "Loops repeat code. Functions divide a program into reusable parts.", """#include <stdio.h>

int square(int n) {
    return n * n;
}

int main(void) {
    for (int i = 1; i <= 5; i++) {
        printf("%d\\n", square(i));
    }
    return 0;
}""", "Create a function that returns the cube of a number.", "Which keyword returns a value from a function?", ["break", "return", "continue"], 1)
        ]
    },
    "cpp": {
        "name": "C++",
        "topics": [
            ("Introduction to C++", "C++ builds on C and supports procedural, object-oriented and generic programming.", """#include <iostream>
using namespace std;

int main() {
    cout << "Hello, world!" << endl;
    return 0;
}""", "Print a welcome message using cout.", "Which stream is commonly used for output in C++?", ["cin", "cout", "cerr only"], 1),
            ("C++ Variables and Control Flow", "Variables store typed values. if statements and loops control program flow.", """#include <iostream>
using namespace std;

int main() {
    int marks = 82;
    if (marks >= 50) {
        cout << "Pass";
    } else {
        cout << "Fail";
    }
    return 0;
}""", "Write a program that checks whether a number is positive.", "Which keyword starts a decision statement?", ["if", "loop", "caseonly"], 0),
            ("C++ Classes and Objects", "A class defines a type with data and functions. An object is an instance of a class.", """#include <iostream>
using namespace std;

class Student {
public:
    string name;

    void introduce() {
        cout << "I am " << name;
    }
};

int main() {
    Student learner;
    learner.name = "Amina";
    learner.introduce();
    return 0;
}""", "Create a Car class with a brand field and a display function.", "What is an instance of a class called?", ["Object", "Loop", "Header"], 0)
        ]
    },
    "java": {
        "name": "Java",
        "topics": [
            ("Introduction to Java", "Java is a class-based programming language. Java source code is compiled to bytecode for the Java Virtual Machine.", """public class Main {
    public static void main(String[] args) {
        System.out.println("Hello, world!");
    }
}""", "Change the program to print your name.", "Which method is the standard Java entry point?", ["start()", "main()", "execute()"], 1),
            ("Java Variables and Decisions", "Java uses declared types such as int, double, boolean and String. Conditions control which code runs.", """public class Main {
    public static void main(String[] args) {
        int marks = 76;

        if (marks >= 50) {
            System.out.println("Pass");
        } else {
            System.out.println("Fail");
        }
    }
}""", "Create a program that checks whether a number is even.", "Which type stores true or false?", ["String", "boolean", "double"], 1),
            ("Java Classes and Objects", "Classes describe objects. Constructors initialise new objects, while methods define behaviour.", """class Student {
    String name;

    Student(String studentName) {
        name = studentName;
    }

    void introduce() {
        System.out.println("I am " + name);
    }
}

public class Main {
    public static void main(String[] args) {
        Student s = new Student("Amina");
        s.introduce();
    }
}""", "Create a Book class with a title field and a method to display it.", "What creates and initialises an object?", ["Constructor", "Package", "Loop"], 0)
        ]
    },
    "php": {
        "name": "PHP",
        "topics": [
            ("Introduction to PHP", "PHP is a server-side scripting language commonly used to build dynamic websites.", """<?php
$name = "Alpha";
echo "Hello, " . $name;
?>""", "Create a variable containing your name and display it.", "Where does PHP normally execute?", ["Only in CSS", "On the server", "Inside an image"], 1),
            ("PHP Conditions and Loops", "PHP supports conditions and loops for decisions and repetition.", """<?php
$score = 80;

if ($score >= 50) {
    echo "Pass";
} else {
    echo "Fail";
}

for ($i = 1; $i <= 5; $i++) {
    echo $i;
}
?>""", "Write a loop that displays numbers from 1 to 10.", "Which keyword starts a conditional statement?", ["if", "repeat", "decide"], 0),
            ("PHP Forms and Functions", "Functions reuse logic. PHP can receive submitted form data from web requests; input must always be validated.", """<?php
function greet($name) {
    return "Hello, " . htmlspecialchars($name);
}

echo greet("Amina");
?>""", "Create a function that adds two numbers.", "Which keyword defines a PHP function?", ["method", "function", "def"], 1)
        ]
    },
    "sql": {
        "name": "SQL",
        "topics": [
            ("Introduction to Databases and SQL", "A relational database stores information in tables. SQL is used to define, retrieve and change data.", """CREATE TABLE students (
    id INTEGER PRIMARY KEY,
    name VARCHAR(100),
    score INTEGER
);

INSERT INTO students (id, name, score)
VALUES (1, 'Amina', 85);""", "Design a table for books with an ID, title and author.", "What is SQL mainly used for?", ["Styling pages", "Managing relational data", "Editing videos"], 1),
            ("SQL Queries and Filtering", "SELECT retrieves records. WHERE filters rows according to a condition. ORDER BY sorts results.", """SELECT name, score
FROM students
WHERE score >= 50
ORDER BY score DESC;""", "Write a query to select all students with scores above 70.", "Which clause filters rows?", ["ORDER BY", "WHERE", "GROUP BY"], 1),
            ("SQL Relationships and Joins", "Primary keys identify rows. Foreign keys connect related tables. JOIN combines matching records from tables.", """SELECT students.name, courses.title
FROM students
JOIN enrolments
  ON students.id = enrolments.student_id
JOIN courses
  ON courses.id = enrolments.course_id;""", "Describe how a student table can connect to a course table.", "What does a foreign key do?", ["Styles a table", "Links related records", "Deletes every row"], 1)
        ]
    }
}

for slug, course in courses.items():
    for index, (title, explanation, code, task, question, options, answer) in enumerate(course["topics"], 1):
        catalog.append({
            "id": f"{slug}-{index}",
            "language": course["name"],
            "title": title,
            "level": "Beginner" if index == 1 else "Intermediate",
            "access": "free",
            "explanation": explanation,
            "code": code,
            "task": task,
            "question": question,
            "options": options,
            "answer": answer,
            "runnable": slug in ("html", "css", "javascript")
        })

Path("data/lesson-catalog.json").write_text(json.dumps(catalog, indent=2), encoding="utf-8")

page = r'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Programming Lessons | TECHPULSE UGANDA</title>
<link rel="stylesheet" href="assets/css/style.css">
<link rel="stylesheet" href="assets/css/theme.css">
<style>
.lesson-container{max-width:950px;margin:30px auto;padding:0 16px}
.lesson-panel{background:#E5EEDD;padding:22px;border-radius:12px;margin:20px 0;color:#344238}
.lesson-panel h2,.lesson-panel h3{color:#245C45}
.lesson-code{width:100%;min-height:220px;padding:14px;border:1px solid #78A96B;border-radius:8px;background:#18251F;color:#E5EEDD;font:14px/1.6 monospace;resize:vertical}
.lesson-button{background:#245C45;color:white;border:0;padding:12px 20px;border-radius:7px;margin:10px 5px 10px 0;cursor:pointer}
.lesson-preview{width:100%;height:260px;border:1px solid #78A96B;border-radius:8px;background:white}
.quiz-option{display:block;padding:12px;margin:10px 0;background:white;border:1px solid #78A96B;border-radius:8px}
.lesson-progress{height:9px;background:#C9D8C1;border-radius:10px;overflow:hidden}
.lesson-progress div{height:100%;width:0;background:#245C45}
.access-label{font-weight:bold;color:#245C45}
</style>
</head>
<body>
<header><div class="container"><h2>TECHPULSE UGANDA</h2><nav>
<a href="index.html">Home</a><a href="courses.html">Courses</a><a href="tutorials.html">Tutorials</a><a href="news.html">News</a>
</nav></div></header>
<main class="lesson-container">
<a href="courses.html">← Back to Courses</a>
<section class="hero">
<h1 id="lesson-title">Loading lesson...</h1>
<p id="lesson-meta"></p>
</section>
<section class="lesson-panel"><h2>What you will learn</h2><p id="lesson-explanation"></p></section>
<section class="lesson-panel"><h2>Code example</h2><pre><code id="lesson-example"></code></pre></section>
<section class="lesson-panel" id="practice-panel">
<h2>Try it yourself</h2>
<p id="editor-help"></p>
<textarea id="lesson-editor" class="lesson-code" spellcheck="false"></textarea>
<div><button class="lesson-button" id="run-code">Run Code / Preview</button><button class="lesson-button" id="reset-code">Reset Example</button></div>
<iframe id="lesson-preview" class="lesson-preview" sandbox="allow-scripts"></iframe>
<p id="run-message"></p>
</section>
<section class="lesson-panel"><h2>Practical exercise</h2><p id="lesson-task"></p></section>
<section class="lesson-panel"><h2>Test your knowledge</h2><p id="lesson-question"></p>
<div id="quiz-options"></div>
<button class="lesson-button" id="check-answer">Check Answer</button>
<p id="quiz-result" aria-live="polite"></p>
</section>
<section class="lesson-panel"><h2>Lesson completion</h2>
<div class="lesson-progress"><div id="progress-fill"></div></div>
<p id="progress-text">Not completed yet.</p>
<button class="lesson-button" id="complete-lesson">Mark Lesson Complete</button>
</section>
</main>
<footer><h3>HYDRA TECH</h3><p>Powered by innovation. Driven by knowledge.</p><p>&copy; 2026 TECHPULSE UGANDA. All rights reserved.</p></footer>
<script src="assets/js/lesson-library.js"></script>
</body>
</html>'''
Path("lesson.html").write_text(page, encoding="utf-8")

js = r'''const params = new URLSearchParams(location.search);
const lessonId = params.get("id");
let lesson;
let correct = false;

const byId = id => document.getElementById(id);
const editor = byId("lesson-editor");

function safeText(id, value) {
    byId(id).textContent = value;
}

async function loadLesson() {
    try {
        const response = await fetch("data/lesson-catalog.json");
        if (!response.ok) throw new Error("Could not load lessons.");
        const lessons = await response.json();
        lesson = lessons.find(item => item.id === lessonId);
        if (!lesson) throw new Error("Lesson not found.");

        document.title = lesson.title + " | TECHPULSE UGANDA";
        safeText("lesson-title", lesson.title);
        safeText("lesson-meta", `${lesson.language} | ${lesson.level} | Free lesson`);
        safeText("lesson-explanation", lesson.explanation);
        safeText("lesson-example", lesson.code);
        safeText("lesson-task", lesson.task);
        safeText("lesson-question", lesson.question);
        editor.value = lesson.code;

        const options = byId("quiz-options");
        lesson.options.forEach((option, index) => {
            const label = document.createElement("label");
            label.className = "quiz-option";
            const radio = document.createElement("input");
            radio.type = "radio";
            radio.name = "lesson-answer";
            radio.value = index;
            label.append(radio, document.createTextNode(" " + option));
            options.append(label);
        });

        if (!lesson.runnable) {
            editor.readOnly = true;
            byId("run-code").disabled = true;
            byId("reset-code").disabled = true;
            safeText("editor-help", "This language needs a compiler or runtime to execute. The example is provided for study; use the exercise to practise.");
            byId("lesson-preview").hidden = true;
            safeText("run-message", "Code execution for this language will be added when a suitable runtime is available.");
        } else {
            safeText("editor-help", "Edit the example and run it in the preview below. This browser preview supports HTML, CSS and JavaScript.");
            if (lesson.language === "HTML") {
                byId("lesson-preview").srcdoc = lesson.code;
            } else if (lesson.language === "CSS") {
                byId("lesson-preview").srcdoc = `<style>${lesson.code}</style><h1>CSS Preview</h1><p>Change the styles to see the result.</p>`;
            } else {
                byId("lesson-preview").srcdoc = `<pre id="output"></pre><script>
                const out = document.getElementById('output');
                console.log = (...args) => out.textContent += args.join(' ') + '\\n';
                try { ${lesson.code} } catch(e) { out.textContent = e.message; }
                <\/script>`;
            }
        }

        const done = localStorage.getItem("tp-done-" + lesson.id) === "yes";
        if (done) {
            byId("progress-fill").style.width = "100%";
            safeText("progress-text", "Completed.");
        }
    } catch (error) {
        safeText("lesson-title", error.message);
        byId("practice-panel").hidden = true;
    }
}

byId("run-code").addEventListener("click", () => {
    if (!lesson || !lesson.runnable) return;
    const code = editor.value;
    const frame = byId("lesson-preview");
    if (lesson.language === "HTML") frame.srcdoc = code;
    if (lesson.language === "CSS") frame.srcdoc = `<style>${code}</style><h1>CSS Preview</h1><p>Preview your styles here.</p>`;
    if (lesson.language === "JavaScript") {
        const safe = code.replace(/<\/script/gi, "<\\/script");
        frame.srcdoc = `<pre id="output"></pre><script>
        const out=document.getElementById('output');
        console.log=(...args)=>out.textContent+=args.join(' ')+'\\n';
        try { ${safe} } catch(e) { out.textContent=e.message; }
        <\/script>`;
    }
});
byId("reset-code").addEventListener("click", () => { if (lesson) editor.value = lesson.code; });
byId("check-answer").addEventListener("click", () => {
    const selected = document.querySelector('input[name="lesson-answer"]:checked');
    if (!selected) return safeText("quiz-result", "Choose an answer first.");
    correct = Number(selected.value) === lesson.answer;
    safeText("quiz-result", correct ? "Correct! Well done." : "Not quite. Review the explanation and try again.");
});
byId("complete-lesson").addEventListener("click", () => {
    if (!lesson) return;
    localStorage.setItem("tp-done-" + lesson.id, "yes");
    byId("progress-fill").style.width = "100%";
    safeText("progress-text", "Completed. Your progress is saved on this device.");
});
loadLesson();
'''
Path("assets/js/lesson-library.js").write_text(js, encoding="utf-8")

# Private advanced outlines are intentionally stored outside the public static directory.
premium = {
    "web-development": [
        ("Advanced Frontend Engineering", "Component architecture, accessibility, performance, security and production deployment."),
        ("Backend APIs and Authentication", "API design, validation, secure sessions, password hashing, authorisation and rate limiting."),
        ("Production Web Projects", "Build, test, document and deploy a complete full-stack application.")
    ],
    "database-development": [
        ("Advanced SQL and Query Design", "Complex joins, subqueries, common table expressions, window functions and query plans."),
        ("Database Design and Normalisation", "Keys, relationships, normal forms, constraints, transactions and integrity."),
        ("Database Security and Administration", "Least privilege, backups, recovery, indexing, monitoring and secure database operations.")
    ]
}
for folder, lessons in premium.items():
    for i, (title, description) in enumerate(lessons, 1):
        target = root / "private-lessons" / folder / f"advanced-{i}.txt"
        target.write_text(
            f"TECHPULSE UGANDA - PREMIUM COURSE\n{title}\n\n{description}\n\n"
            "Premium course material. Access requires verified enrolment.\n",
            encoding="utf-8"
        )

print(f"Created {len(catalog)} free lessons across {len(courses)} programming languages.")
print("Created shared lesson page: lesson.html")
print("Created lesson engine: assets/js/lesson-library.js")
print("Created private advanced course outlines.")
