const registerForm = document.getElementById('register-form');
const loginForm = document.getElementById('login-form');

// Keep premium course selection through student authentication.
const premiumCourseIds = new Set([
    'advanced-web-development',
    'advanced-database-development'
]);

function getStudentAuthDestination() {
    const course = new URLSearchParams(window.location.search).get('course');

    return premiumCourseIds.has(course)
        ? `enrol.html?course=${encodeURIComponent(course)}`
        : 'dashboard.html';
}

const authCourse = new URLSearchParams(window.location.search).get('course');

if (premiumCourseIds.has(authCourse)) {
    document.querySelectorAll('a[href="login.html"], a[href="register.html"]').forEach(link => {
        link.href = `${link.getAttribute('href')}?course=${encodeURIComponent(authCourse)}`;
    });
}

if (registerForm) {
    registerForm.addEventListener('submit', async event => {
        event.preventDefault();

        const button = document.getElementById('register-button');
        const message = document.getElementById('register-message');

        button.disabled = true;
        message.textContent = 'Creating your account...';

        try {
            const response = await fetch('/api/student/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: document.getElementById('name').value,
                    email: document.getElementById('email').value,
                    password: document.getElementById('password').value
                })
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error || 'Registration failed.');
            }

            message.textContent = 'Account created successfully!';
            window.location.href = getStudentAuthDestination();

        } catch (error) {
            message.textContent = error.message;
            button.disabled = false;
        }
    });
}

if (loginForm) {
    loginForm.addEventListener('submit', async event => {
        event.preventDefault();

        const button = document.getElementById('login-button');
        const message = document.getElementById('login-message');

        button.disabled = true;
        message.textContent = 'Signing in...';

        try {
            const response = await fetch('/api/student/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email: document.getElementById('email').value,
                    password: document.getElementById('password').value
                })
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error || 'Login failed.');
            }

            message.textContent = 'Login successful!';
            window.location.href = getStudentAuthDestination();

        } catch (error) {
            message.textContent = error.message;
            button.disabled = false;
        }
    });
}

// Student dashboard authentication and premium access
const logoutButton = document.getElementById('logout-button');

async function loadStudentDashboard() {
    try {
        const response = await fetch('/api/student/dashboard', {
            cache: 'no-store',
            credentials: 'same-origin'
        });

        if (response.status === 401) {
            window.location.href = 'login.html';
            return;
        }

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || 'Could not load dashboard.');
        }

        document.getElementById('student-name').textContent =
            result.student.name;

        const webAccess = document.getElementById('web-access');
        const databaseAccess = document.getElementById('database-access');

        webAccess.textContent = result.approvedCourses.includes(
            'advanced-web-development'
        ) ? 'Access: Approved' : 'Access: Premium - Approval required';

        databaseAccess.textContent = result.approvedCourses.includes(
            'advanced-database-development'
        ) ? 'Access: Approved' : 'Access: Premium - Approval required';

        const webLink = document.getElementById('web-course-link');
        const databaseLink = document.getElementById('database-course-link');

        if (webLink && result.approvedCourses.includes('advanced-web-development')) {
            webLink.href = 'premium-course.html?course=advanced-web-development';
            webLink.textContent = 'Open Course';
        }

        if (databaseLink && result.approvedCourses.includes('advanced-database-development')) {
            databaseLink.href = 'premium-course.html?course=advanced-database-development';
            databaseLink.textContent = 'Open Course';
        }

    } catch (error) {
        document.getElementById('student-name').textContent =
            'Dashboard unavailable';

        document.getElementById('web-access').textContent =
            'Could not verify access. Please refresh.';

        document.getElementById('database-access').textContent =
            'Could not verify access. Please refresh.';
    }
}

if (document.getElementById('student-name')) {
    loadStudentDashboard();
}

if (logoutButton) {
    logoutButton.addEventListener('click', async () => {
        logoutButton.disabled = true;

        try {
            const response = await fetch('/api/student/logout', {
                method: 'POST',
                credentials: 'same-origin'
            });

            if (!response.ok) {
                throw new Error('Logout failed.');
            }

            window.location.href = 'login.html';

        } catch (error) {
            logoutButton.disabled = false;
            alert(error.message);
        }
    });
}

// Premium enrolment form
const enrolForm = document.getElementById('enrol-form');

if (enrolForm) {
    const courseField = document.getElementById('course');
    const message = document.getElementById('enrol-message');
    const button = document.getElementById('enrol-button');

    const requestedCourse =
        new URLSearchParams(window.location.search).get('course');

    if (requestedCourse &&
        [...courseField.options].some(option => option.value === requestedCourse)) {
        courseField.value = requestedCourse;
    }

    async function checkEnrolmentStudent() {
        try {
            const response = await fetch('/api/student/session', {
                cache: 'no-store',
                credentials: 'same-origin'
            });

            const result = await response.json();

            if (!response.ok || !result.authenticated) {
                const courseQuery = premiumCourseIds.has(requestedCourse)
                    ? `?course=${encodeURIComponent(requestedCourse)}`
                    : '';
                window.location.href = `register.html${courseQuery}`;
                return false;
            }

            return true;
        } catch (error) {
            message.textContent = 'Could not verify your login. Please try again.';
            button.disabled = true;
            return false;
        }
    }

    checkEnrolmentStudent();

    enrolForm.addEventListener('submit', async event => {
        event.preventDefault();

        button.disabled = true;
        message.textContent = 'Submitting your application...';

        try {
            const response = await fetch('/api/enrolments', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                credentials: 'same-origin',
                body: JSON.stringify({
                    course: courseField.value,
                    paymentMethod: document.getElementById('payment-method').value,
                    transactionReference: document.getElementById('transaction-reference').value.trim()
                })
            });

            const result = await response.json();

            if (response.status === 401) {
                const course = courseField.value;
                const courseQuery = premiumCourseIds.has(course)
                    ? `?course=${encodeURIComponent(course)}`
                    : '';
                window.location.href = `register.html${courseQuery}`;
                return;
            }

            if (!response.ok) {
                throw new Error(result.error || 'Application failed.');
            }

            message.textContent =
                'Application submitted. Your payment is awaiting manual verification.';

            enrolForm.reset();

        } catch (error) {
            message.textContent = error.message;
        } finally {
            button.disabled = false;
        }
    });
}

// Protected premium course page
const premiumLessons = document.getElementById('premium-lessons');

if (premiumLessons) {
    const params = new URLSearchParams(window.location.search);
    const course = params.get('course');

    const courseNames = {
        'advanced-web-development': 'Advanced Web Development',
        'advanced-database-development': 'Advanced Database Development'
    };

    const message = document.getElementById('premium-message');
    const title = document.getElementById('premium-title');
    const buttons = document.getElementById('premium-lesson-buttons');
    const lessonTitle = document.getElementById('lesson-title');
    const lessonContent = document.getElementById('lesson-content');

    async function initialisePremiumCourse() {
        if (!Object.prototype.hasOwnProperty.call(courseNames, course)) {
            message.textContent = 'Invalid premium course.';
            return;
        }

        title.textContent = courseNames[course];

        try {
            const response = await fetch('/api/student/dashboard', {
                credentials: 'same-origin',
                cache: 'no-store'
            });

            if (response.status === 401) {
                window.location.href = 'login.html';
                return;
            }

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error || 'Could not verify access.');
            }

            if (!result.approvedCourses.includes(course)) {
                message.textContent =
                    'Access not approved. Complete enrolment and wait for payment verification.';

                const link = document.createElement('a');
                link.href = `enrol.html?course=${encodeURIComponent(course)}`;
                link.textContent = 'Apply for this course';
                message.appendChild(document.createTextNode(' '));
                message.appendChild(link);
                return;
            }

            message.textContent = 'Your premium access is approved.';
            premiumLessons.hidden = false;

            for (let number = 1; number <= 3; number++) {
                const button = document.createElement('button');
                button.type = 'button';
                button.textContent = `Lesson ${number}`;

                button.addEventListener('click', async () => {
                    buttons.querySelectorAll('button').forEach(item => {
                        item.disabled = true;
                    });

                    lessonTitle.textContent = `Loading lesson ${number}...`;
                    lessonContent.textContent = '';

                    try {
                        const lessonResponse = await fetch(
                            `/api/student/premium-lesson?course=${encodeURIComponent(course)}&lesson=${number}`,
                            {
                                credentials: 'same-origin',
                                cache: 'no-store'
                            }
                        );

                        const lessonResult = await lessonResponse.json();

                        if (lessonResponse.status === 401) {
                            window.location.href = 'login.html';
                            return;
                        }

                        if (!lessonResponse.ok) {
                            throw new Error(
                                lessonResult.error || 'Could not load lesson.'
                            );
                        }

                        lessonTitle.textContent =
                            `Lesson ${lessonResult.lesson}`;

                        lessonContent.textContent = lessonResult.content;
                    } catch (error) {
                        lessonTitle.textContent = 'Unable to load lesson';
                        lessonContent.textContent = error.message;
                    } finally {
                        buttons.querySelectorAll('button').forEach(item => {
                            item.disabled = false;
                        });
                    }
                });

                buttons.appendChild(button);
            }

        } catch (error) {
            message.textContent = error.message;
        }
    }

    initialisePremiumCourse();
}
