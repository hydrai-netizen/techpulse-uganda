const courses = {
    html: ["HTML", "Learn webpage structure, elements, forms and semantic HTML."],
    css: ["CSS", "Learn styling, layouts, responsive design and visual presentation."],
    javascript: ["JavaScript", "Learn programming fundamentals and interactive websites."],
    python: ["Python", "Learn programming, decisions, loops, functions and collections."],
    c: ["C Programming", "Learn structured programming, variables, loops and functions."],
    cpp: ["C++ Programming", "Learn programming fundamentals and object-oriented programming."],
    java: ["Java Programming", "Learn Java syntax, control flow, classes and objects."],
    php: ["PHP", "Learn server-side programming, forms and functions."],
    sql: ["SQL and Databases", "Learn tables, queries, relationships and data management."]
};

const id = new URLSearchParams(location.search).get("id");
const course = courses[id];
const container = document.getElementById("course-lessons");

if (!course) {
    document.getElementById("course-title").textContent = "Course not found";
    document.getElementById("course-description").textContent = "Return to the courses page and choose a course.";
} else {
    const pageTitle = course[0] + " Lessons | TECHPULSE UGANDA";
    const pageDescription = course[1] + " Explore free lessons, practical examples and exercises at TECHPULSE UGANDA.";

    document.title = pageTitle;
    document.getElementById("course-title").textContent = course[0];
    document.getElementById("course-description").textContent = course[1];

    const setMeta = (selector, attribute, value) => {
        const element = document.querySelector(selector);
        if (element) element.setAttribute(attribute, value);
    };

    setMeta('meta[name="description"]', "content", pageDescription);
    setMeta('meta[property="og:title"]', "content", pageTitle);
    setMeta('meta[property="og:description"]', "content", pageDescription);
    setMeta('meta[name="twitter:title"]', "content", pageTitle);
    setMeta('meta[name="twitter:description"]', "content", pageDescription);

    fetch("data/lesson-catalog.json")
        .then(response => {
            if (!response.ok) throw new Error("Could not load lessons.");
            return response.json();
        })
        .then(lessons => {
            container.textContent = "";
            let selected = lessons.filter(lesson => lesson.id.startsWith(id + "-"));

            if (id === "html") {
                selected = selected.filter(lesson => lesson.id !== "html-1");
                const first = document.createElement("article");
                first.className = "course-card";
                first.innerHTML = `
                    <h3>Lesson 1: Introduction to HTML</h3>
                    <p>Learn what HTML is and create your first webpage.</p>
                    <p><strong>Level:</strong> Beginner</p>
                    <p><strong>Access:</strong> Free</p>
                    <a href="lessons/html-lesson-1.html">Start Learning</a>`;
                container.appendChild(first);
            }

            selected.forEach(lesson => {
                const number = id === "html" ? Number(lesson.id.split("-").pop()) : Number(lesson.id.split("-").pop());
                const card = document.createElement("article");
                card.className = "course-card";

                const heading = document.createElement("h3");
                heading.textContent = `Lesson ${id === "html" ? number + 1 : number}: ${lesson.title}`;

                const description = document.createElement("p");
                description.textContent = lesson.explanation;

                const level = document.createElement("p");
                level.innerHTML = `<strong>Level:</strong> ${lesson.level}`;

                const access = document.createElement("p");
                access.innerHTML = "<strong>Access:</strong> Free";

                const link = document.createElement("a");
                link.href = `lesson.html?id=${encodeURIComponent(lesson.id)}`;
                link.textContent = "Start Learning";

                card.append(heading, description, level, access, link);
                container.appendChild(card);
            });

            if (!selected.length && id !== "html") {
                container.textContent = "Lessons are being prepared.";
            }
        })
        .catch(error => {
            container.textContent = error.message;
        });
}
