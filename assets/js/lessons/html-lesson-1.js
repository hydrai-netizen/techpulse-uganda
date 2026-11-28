const editor = document.getElementById('html-editor');
const preview = document.getElementById('preview');

const starterCode = editor.value;

function runCode() {
    preview.srcdoc = editor.value;
}

document.getElementById('run-code').addEventListener('click', runCode);

document.getElementById('reset-code').addEventListener('click', () => {
    editor.value = starterCode;
    runCode();
});

document.getElementById('check-quiz').addEventListener('click', () => {
    const answers = { q1: 'a', q2: 'b', q3: 'c' };
    let score = 0;
    let answered = 0;

    for (const question in answers) {
        const selected = document.querySelector(
            `input[name="${question}"]:checked`
        );

        if (selected) {
            answered++;
            if (selected.value === answers[question]) score++;
        }
    }

    const result = document.getElementById('quiz-result');

    if (answered < 3) {
        result.textContent = 'Please answer all three questions first.';
        return;
    }

    result.textContent = `You scored ${score} out of 3. ${
        score === 3 ? 'Excellent work!' : 'Review the lesson and try again.'
    }`;
});

document.getElementById('complete-lesson').addEventListener('click', () => {
    document.getElementById('progress-fill').style.width = '100%';
    document.getElementById('progress-text').textContent =
        'Lesson 1 completed! Well done.';
    document.getElementById('complete-lesson').textContent = 'Completed';
    document.getElementById('complete-lesson').disabled = true;
});

runCode();
