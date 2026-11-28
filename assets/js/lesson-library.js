const params = new URLSearchParams(location.search);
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

        const pageTitle = lesson.title + " | Free Programming Lesson | TECHPULSE UGANDA";
        const pageDescription = (lesson.explanation + " Learn with practical examples and exercises at TECHPULSE UGANDA.").slice(0, 160);

        document.title = pageTitle;

        const setMeta = (selector, attribute, value) => {
            const element = document.querySelector(selector);
            if (element) element.setAttribute(attribute, value);
        };

        setMeta('meta[name="description"]', "content", pageDescription);
        setMeta('meta[property="og:title"]', "content", pageTitle);
        setMeta('meta[property="og:description"]', "content", pageDescription);
        setMeta('meta[name="twitter:title"]', "content", pageTitle);
        setMeta('meta[name="twitter:description"]', "content", pageDescription);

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
