require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const db = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SECRET_KEY,
    { auth: { persistSession: false } }
);
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = __dirname;
const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '127.0.0.1';

function send(res, status, data) {
    res.writeHead(status, {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store'
    });
    res.end(JSON.stringify(data));
}

function getBody(req) {
    return new Promise((resolve, reject) => {
        let body = '';
        req.on('data', chunk => {
            body += chunk;
            if (body.length > 5 * 1024 * 1024) reject(new Error('Request too large'));
        });
        req.on('end', () => {
            try {
                resolve(JSON.parse(body));
            } catch {
                reject(new Error('Invalid JSON'));
            }
        });
        req.on('error', reject);
    });
}


const ENROLMENTS_FILE = path.join(ROOT, 'private-data', 'enrolments.json');
const STUDENTS_FILE = path.join(ROOT, 'private-data', 'students.json');
const CONTACT_MESSAGES_FILE = path.join(ROOT, 'private-data', 'contact-messages.json');
const contactAttempts = new Map();


function readPrivateJSON(file) {
    try {
        const data = JSON.parse(fs.readFileSync(file, 'utf8'));
        return Array.isArray(data) ? data : [];
    } catch {
        return [];
    }
}

function savePrivateJSON(file, data) {
    const temp = file + '.tmp';
    fs.writeFileSync(temp, JSON.stringify(data, null, 2), { mode: 0o600 });
    fs.renameSync(temp, file);
    fs.chmodSync(file, 0o600);
}

const ADMIN_FILE = path.join(ROOT, 'private-data', 'admin.json');
const adminSessions = new Map();
const loginAttempts = new Map();
const SESSION_MS = 8 * 60 * 60 * 1000;

// Student authentication
const studentSessions = new Map();
const studentLoginAttempts = new Map();
const STUDENT_SESSION_MS = 8 * 60 * 60 * 1000;

async function getStudentSession(req) {
    const cookie = (req.headers.cookie || '')
        .split(';')
        .map(v => v.trim())
        .find(v => v.startsWith('techpulse_student='));

    if (!cookie) return null;

    const token = cookie.slice('techpulse_student='.length);
    const session = studentSessions.get(token);

    if (!session || session.expires < Date.now()) {
        studentSessions.delete(token);
        return null;
    }

    const { data: student, error } = await db
        .from('students')
        .select('id, name, email')
        .eq('id', session.studentId)
        .maybeSingle();

    if (error) throw error;
    return student || null;
}

function startStudentSession(res, student) {
    const token = crypto.randomBytes(32).toString('base64url');

    studentSessions.set(token, {
        studentId: student.id,
        expires: Date.now() + STUDENT_SESSION_MS
    });

    res.writeHead(200, {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
        'Set-Cookie': 'techpulse_student=' + token +
            '; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800'
    });

    res.end(JSON.stringify({
        success: true,
        student: {
            id: student.id,
            name: student.name,
            email: student.email
        }
    }));
}


function getAdminSession(req) {
    const cookie = (req.headers.cookie || '')
        .split(';')
        .map(v => v.trim())
        .find(v => v.startsWith('techpulse_admin='));

    if (!cookie) return false;

    const token = cookie.slice('techpulse_admin='.length);
    const session = adminSessions.get(token);

    if (!session || session.expires < Date.now()) {
        adminSessions.delete(token);
        return false;
    }

    return true;
}

function requireAdmin(req, res) {
    if (getAdminSession(req)) return true;

    send(res, 401, { error: 'Administrator login required.' });
    return false;
}

const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');

    // Dynamic XML sitemap — requires the real production domain
    if (url.pathname === '/sitemap.xml' && req.method === 'GET') {
        const siteUrl = (process.env.SITE_URL || '').replace(/\/+$/, '');

        if (!/^https?:\/\/[^/]+$/i.test(siteUrl)) {
            res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8' });
            return res.end('Sitemap unavailable: configure SITE_URL with the production domain.');
        }

        const publicPages = [
            '/',
            '/about.html',
            '/contact.html',
            '/privacy.html',
            '/terms.html',
            '/news.html',
            '/courses.html',
            '/tutorials.html'
        ];

        const { data: articleRows, error: articleError } = await db
            .from('articles')
            .select('id, status, updated_at, created_at')
            .eq('status', 'published');

        if (articleError) {
            console.error('Sitemap article lookup failed:', articleError.message);
            return res.writeHead(503).end('Sitemap temporarily unavailable.');
        }

        const publishedArticles = (articleRows || [])
            .filter(article => typeof article.id === 'string' &&
                /^[a-f0-9-]+$/i.test(article.id))
            .map(article => ({
                id: article.id,
                updatedAt: article.updated_at,
                createdAt: article.created_at
            }));

        const courseIds = [
            'html', 'css', 'javascript', 'python', 'c',
            'cpp', 'java', 'php', 'sql'
        ];

        const lessonCatalog = JSON.parse(
            fs.readFileSync(path.join(ROOT, 'data', 'lesson-catalog.json'), 'utf8')
        );

        const publicLessons = Array.isArray(lessonCatalog)
            ? lessonCatalog.filter(lesson =>
                lesson &&
                typeof lesson.id === 'string' &&
                /^(html|css|javascript|python|c|cpp|java|php|sql)-[1-9][0-9]*$/.test(lesson.id) &&
                lesson.access === 'free'
            )
            : [];

        const urls = [
            ...publicPages.map(page => ({ loc: siteUrl + page })),
            ...courseIds.map(id => ({
                loc: siteUrl + '/course.html?id=' + encodeURIComponent(id)
            })),
            ...publicLessons.map(lesson => ({
                loc: siteUrl + '/lesson.html?id=' + encodeURIComponent(lesson.id)
            })),
            ...publishedArticles.map(article => ({
                loc: siteUrl + '/article.html?id=' + encodeURIComponent(article.id),
                lastmod: article.updatedAt || article.createdAt
            }))
        ];

        const escapeXML = value => String(value).replace(/[<>&'"]/g, char => ({
            '<': '&lt;', '>': '&gt;', '&': '&amp;',
            "'": '&apos;', '"': '&quot;'
        })[char]);

        const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(item => `  <url>
    <loc>${escapeXML(item.loc)}</loc>
    ${item.lastmod && !Number.isNaN(Date.parse(item.lastmod))
        ? `<lastmod>${new Date(item.lastmod).toISOString().slice(0, 10)}</lastmod>`
        : ''}
  </url>`).join('\n')}
</urlset>`;

        res.writeHead(200, {
            'Content-Type': 'application/xml; charset=utf-8',
            'Cache-Control': 'public, max-age=3600'
        });
        return res.end(xml);
    }



    // Student registration
    if (url.pathname === '/api/student/register' && req.method === 'POST') {
        try {
            const data = await getBody(req);
            const name = typeof data.name === 'string' ? data.name.trim() : '';
            const email = typeof data.email === 'string'
                ? data.email.trim().toLowerCase() : '';
            const password = typeof data.password === 'string'
                ? data.password : '';

            if (name.length < 2 || name.length > 100 ||
                !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
                email.length > 254 ||
                password.length < 10 || password.length > 128) {
                return send(res, 400, {
                    error: 'Enter a valid name and email. Passwords must be 10 to 128 characters.'
                });
            }

            const { data: existing, error: lookupError } = await db
                .from('students')
                .select('id')
                .eq('email', email)
                .maybeSingle();

            if (lookupError) throw lookupError;

            if (existing) {
                return send(res, 409, {
                    error: 'An account with this email already exists. Please sign in.'
                });
            }

            const salt = crypto.randomBytes(16).toString('hex');
            const hash = crypto.scryptSync(password, salt, 64).toString('hex');

            const student = {
                id: crypto.randomUUID(),
                name,
                email,
                salt,
                hash,
                created_at: new Date().toISOString()
            };

            const { error: insertError } = await db
                .from('students')
                .insert(student);

            if (insertError) {
                if (insertError.code === '23505') {
                    return send(res, 409, {
                        error: 'An account with this email already exists. Please sign in.'
                    });
                }
                throw insertError;
            }

            return startStudentSession(res, student);
        } catch (error) {
            console.error('Student registration database operation failed:', error.message);
            return send(res, 400, {
                error: 'Student registration could not be completed.'
            });
        }
    }

    // Student login
    if (url.pathname === '/api/student/login' && req.method === 'POST') {
        try {
            const ip = req.socket.remoteAddress || 'unknown';
            const now = Date.now();
            const attempts = studentLoginAttempts.get(ip) || {
                count: 0,
                until: 0
            };

            if (attempts.until > now && attempts.count >= 5) {
                return send(res, 429, {
                    error: 'Too many login attempts. Try again in 15 minutes.'
                });
            }

            if (attempts.until <= now) {
                attempts.count = 0;
                attempts.until = now + 15 * 60 * 1000;
            }

            const data = await getBody(req);
            const email = typeof data.email === 'string'
                ? data.email.trim().toLowerCase() : '';
            const password = typeof data.password === 'string'
                ? data.password : '';

            const { data: student, error } = await db
                .from('students')
                .select('id, name, email, salt, hash')
                .eq('email', email)
                .maybeSingle();

            if (error) throw error;

            if (!student || !password || password.length > 128) {
                attempts.count++;
                studentLoginAttempts.set(ip, attempts);
                return send(res, 401, {
                    error: 'Invalid email or password.'
                });
            }

            const supplied = crypto.scryptSync(password, student.salt, 64);
            const expected = Buffer.from(student.hash, 'hex');

            if (expected.length !== supplied.length ||
                !crypto.timingSafeEqual(supplied, expected)) {
                attempts.count++;
                studentLoginAttempts.set(ip, attempts);
                return send(res, 401, {
                    error: 'Invalid email or password.'
                });
            }

            studentLoginAttempts.delete(ip);
            return startStudentSession(res, student);
        } catch (error) {
            console.error('Student login database operation failed:', error.message);
            return send(res, 400, {
                error: 'Student login could not be completed.'
            });
        }
    }

    // Check student session
    if (url.pathname === '/api/student/session' && req.method === 'GET') {
        const student = await getStudentSession(req);

        return send(res, 200, {
            authenticated: !!student,
            student: student ? {
                id: student.id,
                name: student.name,
                email: student.email
            } : null
        });
    }

    // Protected student dashboard data
    if (url.pathname === '/api/student/dashboard' && req.method === 'GET') {
        try {
            const student = await getStudentSession(req);

            if (!student) {
                return send(res, 401, {
                    error: 'Please log in to view your dashboard.'
                });
            }

            const { data: enrolments, error } = await db
                .from('enrolments')
                .select('id, course, status, submitted_at, reviewed_at')
                .eq('student_id', student.id);

            if (error) throw error;

            const myEnrolments = (enrolments || []).map(item => ({
                id: item.id,
                course: item.course,
                status: item.status,
                submittedAt: item.submitted_at,
                reviewedAt: item.reviewed_at || null
            }));

            const approvedCourses = [
                ...new Set(
                    myEnrolments
                        .filter(item => item.status === 'approved')
                        .map(item => item.course)
                )
            ];

            return send(res, 200, {
                student: {
                    id: student.id,
                    name: student.name,
                    email: student.email
                },
                enrolments: myEnrolments,
                approvedCourses
            });
        } catch (error) {
            console.error('Student dashboard database operation failed:', error.message);
            return send(res, 503, {
                error: 'Dashboard data is temporarily unavailable.'
            });
        }
    }

    // Protected premium lesson delivery
    if (url.pathname === '/api/student/premium-lesson' && req.method === 'GET') {
        const student = await getStudentSession(req);

        if (!student) {
            return send(res, 401, { error: 'Please log in first.' });
        }

        const course = url.searchParams.get('course');
        const lesson = url.searchParams.get('lesson');

        const courseFolders = {
            'advanced-web-development': 'web-development',
            'advanced-database-development': 'database-development'
        };

        if (!Object.prototype.hasOwnProperty.call(courseFolders, course)) {
            return send(res, 400, { error: 'Invalid premium course.' });
        }

        if (!['1', '2', '3'].includes(lesson)) {
            return send(res, 400, { error: 'Invalid lesson number.' });
        }

        let approved = false;

        try {
            const { data, error } = await db
                .from('enrolments')
                .select('id')
                .eq('student_id', student.id)
                .eq('course', course)
                .eq('status', 'approved')
                .limit(1);

            if (error) throw error;
            approved = (data || []).length > 0;
        } catch (error) {
            console.error('Premium access database check failed:', error.message);
            return send(res, 503, {
                error: 'Premium access verification is temporarily unavailable.'
            });
        }

        if (!approved) {
            return send(res, 403, {
                error: 'This premium course requires an approved enrolment.'
            });
        }

        const filename = `advanced-${lesson}.txt`;
        const storagePath = `${courseFolders[course]}/${filename}`;

        try {
            const { data, error } = await db.storage
                .from('premium-lessons')
                .download(storagePath);

            if (error) {
                console.error('Premium lesson storage lookup failed:', error.message);

                if (String(error.statusCode) === '404') {
                    return send(res, 404, {
                        error: 'Premium lesson not found.'
                    });
                }

                return send(res, 503, {
                    error: 'Premium lesson is temporarily unavailable.'
                });
            }

            const content = await data.text();

            return send(res, 200, {
                course,
                lesson: Number(lesson),
                content
            });
        } catch (error) {
            console.error('Premium lesson delivery failed:', error.message);
            return send(res, 503, {
                error: 'Premium lesson is temporarily unavailable.'
            });
        }
    }

    // Student logout
    if (url.pathname === '/api/student/logout' && req.method === 'POST') {
        const cookie = (req.headers.cookie || '')
            .split(';')
            .map(v => v.trim())
            .find(v => v.startsWith('techpulse_student='));

        if (cookie) {
            studentSessions.delete(
                cookie.slice('techpulse_student='.length)
            );
        }

        res.writeHead(200, {
            'Content-Type': 'application/json',
            'Cache-Control': 'no-store',
            'Set-Cookie': 'techpulse_student=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0'
        });

        return res.end(JSON.stringify({ success: true }));
    }

    // Administrator login
    if (url.pathname === '/api/admin/login' && req.method === 'POST') {
        try {
            const ip = req.socket.remoteAddress || 'unknown';
            const now = Date.now();
            const attempts = loginAttempts.get(ip) || { count: 0, until: 0 };

            if (attempts.until > now && attempts.count >= 5) {
                return send(res, 429, {
                    error: 'Too many attempts. Try again in 15 minutes.'
                });
            }

            if (attempts.until <= now) {
                attempts.count = 0;
                attempts.until = now + 15 * 60 * 1000;
            }

            const data = await getBody(req);
            const password = typeof data.password === 'string'
                ? data.password : '';

            if (!password || password.length > 256) {
                attempts.count++;
                loginAttempts.set(ip, attempts);
                return send(res, 401, { error: 'Invalid administrator password.' });
            }

            const { data: credentials, error: credentialError } = await db
                .from('admin_credentials')
                .select('salt, hash')
                .eq('id', 1)
                .maybeSingle();

            if (credentialError || !credentials) {
                console.error('Admin credential lookup failed:',
                    credentialError?.message || 'Credential record missing');
                return send(res, 503, {
                    error: 'Administrator login is temporarily unavailable.'
                });
            }
            const supplied = crypto.scryptSync(password, credentials.salt, 64);
            const expected = Buffer.from(credentials.hash, 'hex');

            if (expected.length !== supplied.length ||
                !crypto.timingSafeEqual(supplied, expected)) {
                attempts.count++;
                loginAttempts.set(ip, attempts);
                return send(res, 401, { error: 'Invalid administrator password.' });
            }

            loginAttempts.delete(ip);
            const token = crypto.randomBytes(32).toString('base64url');
            adminSessions.set(token, { expires: now + SESSION_MS });

            res.writeHead(200, {
                'Content-Type': 'application/json',
                'Cache-Control': 'no-store',
                'Set-Cookie': 'techpulse_admin=' + token +
                    '; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800'
            });
            return res.end(JSON.stringify({ success: true }));
        } catch (error) {
            return send(res, 500, { error: 'Login could not be completed.' });
        }
    }

    // Check administrator session
    if (url.pathname === '/api/admin/session' && req.method === 'GET') {
        return send(res, 200, { authenticated: getAdminSession(req) });
    }

    // Administrator logout
    if (url.pathname === '/api/admin/logout' && req.method === 'POST') {
        const cookie = (req.headers.cookie || '')
            .split(';')
            .map(v => v.trim())
            .find(v => v.startsWith('techpulse_admin='));

        if (cookie) {
            adminSessions.delete(cookie.slice('techpulse_admin='.length));
        }

        res.writeHead(200, {
            'Content-Type': 'application/json',
            'Cache-Control': 'no-store',
            'Set-Cookie': 'techpulse_admin=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0'
        });
        return res.end(JSON.stringify({ success: true }));
    }

    // Student premium course enrolment
    if (url.pathname === '/api/enrolments' && req.method === 'POST') {
        try {
            const student = await getStudentSession(req);

            if (!student) {
                return send(res, 401, {
                    error: 'Please log in before applying.'
                });
            }

            const data = await getBody(req);
            const course = typeof data.course === 'string' ? data.course.trim() : '';
            const paymentMethod = typeof data.paymentMethod === 'string'
                ? data.paymentMethod : '';
            const transactionReference =
                typeof data.transactionReference === 'string'
                    ? data.transactionReference.trim() : '';

            const allowedCourses = [
                'advanced-web-development',
                'advanced-database-development'
            ];

            if (!allowedCourses.includes(course) ||
                !['MTN MoMo', 'Airtel Money'].includes(paymentMethod) ||
                transactionReference.length < 4 ||
                transactionReference.length > 100) {
                return send(res, 400, {
                    error: 'Please provide valid course and payment details.'
                });
            }

            const { data: existing, error: lookupError } = await db
                .from('enrolments')
                .select('id')
                .eq('student_id', student.id)
                .eq('course', course)
                .in('status', ['pending', 'approved'])
                .limit(1);

            if (lookupError) throw lookupError;

            if ((existing || []).length > 0) {
                return send(res, 409, {
                    error: 'You already have a pending application or access for this course.'
                });
            }

            const enrolment = {
                id: crypto.randomUUID(),
                student_id: student.id,
                name: student.name,
                email: student.email,
                course,
                payment_method: paymentMethod,
                transaction_reference: transactionReference,
                status: 'pending',
                submitted_at: new Date().toISOString()
            };

            const { error: insertError } = await db
                .from('enrolments')
                .insert(enrolment);

            if (insertError) {
                if (insertError.code === '23505') {
                    return send(res, 409, {
                        error: 'This transaction reference or application has already been submitted.'
                    });
                }
                throw insertError;
            }

            return send(res, 201, {
                success: true,
                message: 'Application received. Your payment will be verified manually.',
                applicationId: enrolment.id,
                status: enrolment.status
            });
        } catch (error) {
            console.error('Enrolment database operation failed:', error.message);
            return send(res, 503, {
                error: 'Application could not be submitted right now.'
            });
        }
    }

    // Administrator enrolment management
    if (url.pathname === '/api/admin/enrolments' && req.method === 'GET') {
        if (!requireAdmin(req, res)) return;

        try {
            const { data, error } = await db
                .from('enrolments')
                .select('*')
                .order('submitted_at', { ascending: false });

            if (error) throw error;

            const applications = (data || []).map(item => ({
                id: item.id,
                studentId: item.student_id,
                name: item.name,
                email: item.email,
                course: item.course,
                paymentMethod: item.payment_method,
                transactionReference: item.transaction_reference,
                status: item.status,
                submittedAt: item.submitted_at,
                reviewedAt: item.reviewed_at || null
            }));

            return send(res, 200, applications);
        } catch (error) {
            console.error('Admin enrolment retrieval failed:', error.message);
            return send(res, 503, {
                error: 'Applications are temporarily unavailable.'
            });
        }
    }

    const enrolmentMatch = url.pathname.match(
        /^\/api\/admin\/enrolments\/([a-f0-9-]+)$/i
    );

    if (enrolmentMatch && req.method === 'PATCH') {
        if (!requireAdmin(req, res)) return;

        try {
            const data = await getBody(req);

            if (!['approved', 'rejected'].includes(data.status)) {
                return send(res, 400, {
                    error: 'Choose approved or rejected.'
                });
            }

            const { data: updated, error } = await db
                .from('enrolments')
                .update({
                    status: data.status,
                    reviewed_at: new Date().toISOString()
                })
                .eq('id', enrolmentMatch[1])
                .eq('status', 'pending')
                .select('*')
                .maybeSingle();

            if (error) throw error;

            if (!updated) {
                const { data: existing, error: lookupError } = await db
                    .from('enrolments')
                    .select('id, status')
                    .eq('id', enrolmentMatch[1])
                    .maybeSingle();

                if (lookupError) throw lookupError;

                if (!existing) {
                    return send(res, 404, {
                        error: 'Application not found.'
                    });
                }

                return send(res, 409, {
                    error: 'This application has already been processed.'
                });
            }

            const application = {
                id: updated.id,
                studentId: updated.student_id,
                name: updated.name,
                email: updated.email,
                course: updated.course,
                paymentMethod: updated.payment_method,
                transactionReference: updated.transaction_reference,
                status: updated.status,
                submittedAt: updated.submitted_at,
                reviewedAt: updated.reviewed_at || null
            };

            return send(res, 200, {
                success: true,
                application
            });
        } catch (error) {
            console.error('Admin enrolment update failed:', error.message);
            return send(res, 503, {
                error: 'Could not update this application right now.'
            });
        }
    }

    // Public contact form: validate and store messages privately
    if (url.pathname === '/api/contact' && req.method === 'POST') {
        try {
            const ip = req.socket.remoteAddress || 'unknown';
            const now = Date.now();
            const windowMs = 15 * 60 * 1000;
            const limit = 5;

            for (const [address, record] of contactAttempts) {
                if (now - record.startedAt >= windowMs) {
                    contactAttempts.delete(address);
                }
            }

            let attempt = contactAttempts.get(ip);
            if (!attempt || now - attempt.startedAt >= windowMs) {
                attempt = { startedAt: now, count: 0 };
            }

            if (attempt.count >= limit) {
                return send(res, 429, {
                    error: 'Too many messages. Please try again later.'
                });
            }

            const data = await getBody(req);

            if (typeof data.website === 'string' && data.website.trim()) {
                return send(res, 201, { success: true });
            }

            const name = typeof data.name === 'string' ? data.name.trim() : '';
            const email = typeof data.email === 'string'
                ? data.email.trim().toLowerCase() : '';
            const subject = typeof data.subject === 'string'
                ? data.subject.trim() : '';
            const message = typeof data.message === 'string'
                ? data.message.trim() : '';

            if (
                name.length < 2 || name.length > 80 ||
                email.length > 254 ||
                !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
                subject.length < 3 || subject.length > 120 ||
                message.length < 10 || message.length > 5000
            ) {
                return send(res, 400, {
                    error: 'Please provide valid details. Messages must be between 10 and 5000 characters.'
                });
            }

            const { error } = await db
                .from('contact_messages')
                .insert({
                    id: crypto.randomUUID(),
                    name,
                    email,
                    subject,
                    message,
                    status: 'new',
                    created_at: new Date().toISOString()
                });

            if (error) throw error;

            attempt.count++;
            contactAttempts.set(ip, attempt);

            return send(res, 201, {
                success: true,
                message: 'Your message has been received. Thank you for contacting us.'
            });
        } catch (error) {
            console.error('Contact submission database operation failed:', error.message);
            return send(res, 503, {
                error: 'We could not submit your message. Please try again.'
            });
        }
    }

    // Protected administrator contact-message inbox
    if (url.pathname === '/api/admin/contact-messages' && req.method === 'GET') {
        if (!requireAdmin(req, res)) return;

        try {
            const { data, error } = await db
                .from('contact_messages')
                .select('*')
                .order('created_at', { ascending: false });

            if (error) throw error;

            const messages = (data || []).map(item => ({
                id: item.id,
                name: item.name,
                email: item.email,
                subject: item.subject,
                message: item.message,
                status: item.status,
                createdAt: item.created_at
            }));

            return send(res, 200, messages);
        } catch (error) {
            console.error('Admin contact-message retrieval failed:', error.message);
            return send(res, 503, {
                error: 'Messages are temporarily unavailable.'
            });
        }
    }

    const contactMessageMatch = url.pathname.match(
        /^\/api\/admin\/contact-messages\/([a-f0-9-]+)$/i
    );

    if (contactMessageMatch && req.method === 'PATCH') {
        if (!requireAdmin(req, res)) return;

        try {
            const data = await getBody(req);

            if (!['read', 'unread'].includes(data.status)) {
                return send(res, 400, {
                    error: 'Choose read or unread.'
                });
            }

            const { data: updated, error } = await db
                .from('contact_messages')
                .update({ status: data.status })
                .eq('id', contactMessageMatch[1])
                .select('id')
                .maybeSingle();

            if (error) throw error;

            if (!updated) {
                return send(res, 404, {
                    error: 'Message not found.'
                });
            }

            return send(res, 200, {
                success: true,
                message: 'Message status updated.'
            });
        } catch (error) {
            console.error('Contact-message status update failed:', error.message);
            return send(res, 503, {
                error: 'Could not update message status.'
            });
        }
    }

    if (contactMessageMatch && req.method === 'DELETE') {
        if (!requireAdmin(req, res)) return;

        try {
            const { data: deleted, error } = await db
                .from('contact_messages')
                .delete()
                .eq('id', contactMessageMatch[1])
                .select('id')
                .maybeSingle();

            if (error) throw error;

            if (!deleted) {
                return send(res, 404, {
                    error: 'Message not found.'
                });
            }

            return send(res, 200, {
                success: true,
                message: 'Message deleted.'
            });
        } catch (error) {
            console.error('Contact-message deletion failed:', error.message);
            return send(res, 503, {
                error: 'Could not delete message.'
            });
        }
    }

    // Public articles: published articles only
    if (url.pathname === '/api/public/articles' && req.method === 'GET') {
        const { data, error } = await db
            .from('articles')
            .select('*')
            .eq('status', 'published')
            .order('created_at', { ascending: false });

        if (error) {
            console.error('Public article lookup failed:', error.message);
            return send(res, 503, { error: 'Articles are temporarily unavailable.' });
        }

        const published = (data || []).map(article => ({
            id: article.id,
            title: article.title,
            category: article.category,
            summary: article.summary,
            content: article.content,
            status: article.status,
            image: article.image || '',
            createdAt: article.created_at,
            updatedAt: article.updated_at
        }));

        return send(res, 200, published);
    }


    // Protect all article-management and image-upload endpoints
    if (
        url.pathname === '/api/upload' ||
        url.pathname === '/api/articles' ||
        /^\/api\/articles\/([a-f0-9-]+)$/i.test(url.pathname)
    ) {
        if (!requireAdmin(req, res)) return;
    }

    // Image upload API
    if (url.pathname === '/api/upload' && req.method === 'POST') {
        try {
            const data = await getBody(req);
            const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(data.image || '');

            if (!match) {
                return send(res, 400, { error: 'Invalid image format.' });
            }

            const mime = match[1];
            const buffer = Buffer.from(match[2], 'base64');

            if (!buffer.length || buffer.length > 3 * 1024 * 1024) {
                return send(res, 400, { error: 'Image must be under 3 MB.' });
            }

            const valid =
                (mime === 'image/jpeg' &&
                    buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) ||
                (mime === 'image/png' &&
                    buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) ||
                (mime === 'image/webp' &&
                    buffer.toString('ascii', 0, 4) === 'RIFF' &&
                    buffer.toString('ascii', 8, 12) === 'WEBP');

            if (!valid) {
                return send(res, 400, { error: 'Image content does not match its file type.' });
            }

            const extension = {
                'image/jpeg': '.jpg',
                'image/png': '.png',
                'image/webp': '.webp'
            }[mime];

            const filename = crypto.randomUUID() + extension;

            const { error: uploadError } = await db.storage
                .from('article-images')
                .upload(filename, buffer, {
                    contentType: mime,
                    upsert: false
                });

            if (uploadError) throw uploadError;

            const { data: publicImage } = db.storage
                .from('article-images')
                .getPublicUrl(filename);

            if (!publicImage || !publicImage.publicUrl) {
                throw new Error('Could not generate image URL.');
            }

            return send(res, 201, {
                url: publicImage.publicUrl
            });
        } catch (error) {
            return send(res, 400, { error: error.message || 'Image upload failed.' });
        }
    }

    // Article API — Supabase storage
    if (url.pathname === '/api/articles') {
        if (req.method === 'GET') {
            try {
                const { data, error } = await db
                    .from('articles')
                    .select('*')
                    .order('created_at', { ascending: false });

                if (error) throw error;

                return send(res, 200, (data || []).map(article => ({
                    id: article.id,
                    title: article.title,
                    category: article.category,
                    summary: article.summary,
                    content: article.content,
                    status: article.status,
                    image: article.image || '',
                    createdAt: article.created_at,
                    updatedAt: article.updated_at
                })));
            } catch (error) {
                console.error('Admin article lookup failed:', error.message);
                return send(res, 503, { error: 'Articles are temporarily unavailable.' });
            }
        }

        if (req.method === 'POST') {
            try {
                const data = await getBody(req);

                if (!data.title?.trim() || !data.summary?.trim() ||
                    !data.content?.trim()) {
                    return send(res, 400, { error: 'Complete all required fields.' });
                }

                const now = new Date().toISOString();
                const article = {
                    id: crypto.randomUUID(),
                    title: data.title.trim(),
                    category: data.category || 'Technology News',
                    summary: data.summary.trim(),
                    content: data.content.trim(),
                    status: data.status === 'published' ? 'published' : 'draft',
                    image: typeof data.image === 'string' ? data.image : '',
                    created_at: now,
                    updated_at: now
                };

                const { data: saved, error } = await db
                    .from('articles')
                    .insert(article)
                    .select('*')
                    .single();

                if (error) throw error;

                return send(res, 201, {
                    id: saved.id,
                    title: saved.title,
                    category: saved.category,
                    summary: saved.summary,
                    content: saved.content,
                    status: saved.status,
                    image: saved.image || '',
                    createdAt: saved.created_at,
                    updatedAt: saved.updated_at
                });
            } catch (error) {
                console.error('Article creation failed:', error.message);
                return send(res, 503, { error: 'Could not save the article.' });
            }
        }
    }

    const match = url.pathname.match(/^\/api\/articles\/([a-f0-9-]+)$/i);

    if (match) {
        if (req.method === 'PUT') {
            try {
                const data = await getBody(req);

                if (!data.title?.trim() || !data.summary?.trim() ||
                    !data.content?.trim()) {
                    return send(res, 400, { error: 'Complete all required fields.' });
                }

                const { data: existing, error: lookupError } = await db
                    .from('articles')
                    .select('id, image')
                    .eq('id', match[1])
                    .maybeSingle();

                if (lookupError) throw lookupError;
                if (!existing) {
                    return send(res, 404, { error: 'Article not found.' });
                }

                const updates = {
                    title: data.title.trim(),
                    category: data.category || 'Technology News',
                    summary: data.summary.trim(),
                    content: data.content.trim(),
                    status: data.status === 'published' ? 'published' : 'draft',
                    image: typeof data.image === 'string'
                        ? data.image : (existing.image || ''),
                    updated_at: new Date().toISOString()
                };

                const { data: saved, error } = await db
                    .from('articles')
                    .update(updates)
                    .eq('id', match[1])
                    .select('*')
                    .single();

                if (error) throw error;

                return send(res, 200, {
                    id: saved.id,
                    title: saved.title,
                    category: saved.category,
                    summary: saved.summary,
                    content: saved.content,
                    status: saved.status,
                    image: saved.image || '',
                    createdAt: saved.created_at,
                    updatedAt: saved.updated_at
                });
            } catch (error) {
                console.error('Article update failed:', error.message);
                return send(res, 503, { error: 'Could not update the article.' });
            }
        }

        if (req.method === 'DELETE') {
            try {
                const { data: deleted, error } = await db
                    .from('articles')
                    .delete()
                    .eq('id', match[1])
                    .select('id')
                    .maybeSingle();

                if (error) throw error;

                if (!deleted) {
                    return send(res, 404, { error: 'Article not found.' });
                }

                return send(res, 200, { success: true });
            } catch (error) {
                console.error('Article deletion failed:', error.message);
                return send(res, 503, { error: 'Could not delete the article.' });
            }
        }
    }


    // SERVER-SIDE ARTICLE SEO
    if (url.pathname === '/article.html' &&
        (req.method === 'GET' || req.method === 'HEAD')) {

        const id = url.searchParams.get('id') || '';

        if (!/^[a-f0-9-]{36}$/i.test(id)) {
            res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
            return res.end('Article not found.');
        }

        const { data: articleRow, error: articleLookupError } = await db
            .from('articles')
            .select('*')
            .eq('id', id)
            .eq('status', 'published')
            .maybeSingle();

        if (articleLookupError) {
            console.error('Article SEO lookup failed:', articleLookupError.message);
            res.writeHead(503, {
                'Content-Type': 'text/plain; charset=utf-8',
                'X-Robots-Tag': 'noindex, nofollow'
            });
            return res.end('Article temporarily unavailable.');
        }

        const article = articleRow ? {
            id: articleRow.id,
            title: articleRow.title,
            category: articleRow.category,
            summary: articleRow.summary,
            content: articleRow.content,
            status: articleRow.status,
            image: articleRow.image || '',
            createdAt: articleRow.created_at,
            updatedAt: articleRow.updated_at
        } : null;

        if (!article) {
            res.writeHead(404, {
                'Content-Type': 'text/plain; charset=utf-8',
                'X-Robots-Tag': 'noindex, nofollow'
            });
            return res.end('Article not found.');
        }

        const escapeHTML = value => String(value || '').replace(/[&<>"']/g, char => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;'
        })[char]);

        const title = escapeHTML(article.title) + ' | TECHPULSE UGANDA';
        const description = escapeHTML(article.summary || article.title);
        const category = escapeHTML(article.category || 'Technology News');

        const siteUrl = (process.env.SITE_URL || '').replace(/\/+$/, '');
        const canonical = /^https:\/\/[^/]+$/i.test(siteUrl)
            ? siteUrl + '/article.html?id=' + encodeURIComponent(article.id)
            : '';

        const image = typeof article.image === 'string' &&
            /^https:\/\//i.test(article.image)
            ? article.image
            : (typeof article.image === 'string' && article.image.startsWith('/')
                ? (siteUrl ? siteUrl + article.image : '')
                : '');

        const metadata = [
            `<meta name="description" content="${description}">`,
            '<meta property="og:type" content="article">',
            `<meta property="og:title" content="${title}">`,
            `<meta property="og:description" content="${description}">`,
            '<meta property="og:site_name" content="TECHPULSE UGANDA">',
            '<meta property="og:locale" content="en_UG">',
            '<meta name="twitter:card" content="summary_large_image">',
            `<meta name="twitter:title" content="${title}">`,
            `<meta name="twitter:description" content="${description}">`,
            canonical ? `<link rel="canonical" href="${escapeHTML(canonical)}">` : '',
            image ? `<meta property="og:image" content="${escapeHTML(image)}">` : '',
            image ? `<meta name="twitter:image" content="${escapeHTML(image)}">` : ''
        ].filter(Boolean).join('\n    ');

        const schema = {
            '@context': 'https://schema.org',
            '@type': 'NewsArticle',
            headline: article.title || '',
            description: article.summary || '',
            articleSection: article.category || 'Technology News',
            datePublished: article.createdAt || undefined,
            dateModified: article.updatedAt || article.createdAt || undefined,
            mainEntityOfPage: canonical || undefined,
            image: image ? [image] : undefined,
            author: {
                '@type': 'Organization',
                name: 'TECHPULSE UGANDA'
            },
            publisher: {
                '@type': 'Organization',
                name: 'TECHPULSE UGANDA'
            }
        };

        const jsonLD = JSON.stringify(schema).replace(/</g, '\\u003c');

        fs.readFile(path.join(ROOT, 'article.html'), 'utf8', (error, html) => {
            if (error) {
                res.writeHead(500);
                return res.end('Unable to load article page.');
            }

            html = html.replace(
                '<title>Article | TECHPULSE UGANDA</title>',
                `<title>${title}</title>`
            );

            html = html.replace(
                '</head>',
                `    ${metadata}\n    <script type="application/ld+json">${jsonLD}</script>\n</head>`
            );

            res.writeHead(200, {
                'Content-Type': 'text/html; charset=utf-8',
                'Cache-Control': 'no-store'
            });

            res.end(req.method === 'HEAD' ? undefined : html);
        });

        return;
    }

    // Static website files
    if (req.method !== 'GET' && req.method !== 'HEAD') {
        return send(res, 405, { error: 'Method not allowed.' });
    }

    let requested = decodeURIComponent(url.pathname);
    if (requested === '/') requested = '/index.html';
    if (requested === '/admin') requested = '/admin/index.html';

    // Block private directories, source files, hidden files and backups.
    const lowerRequested = requested.toLowerCase();
    const segments = lowerRequested.split('/').filter(Boolean);
    const filename = segments[segments.length - 1] || '';

    const blockedDirectory = segments.some(segment =>
        (segment === 'data' && requested !== '/data/lesson-catalog.json') ||
        segment.startsWith('private-data') ||
        segment.startsWith('private-lessons') ||
        segment === '.git'
    );

    const blockedFile =
        ['server.js', 'reset-admin.js', 'build-lessons.py'].includes(filename) ||
        segments.some(segment =>
            segment.startsWith('.') ||
            /\.(before-[^/]*|backup|image-backup|tmp(?:-[^/]*)?)$/.test(segment)
        );

    if (blockedDirectory || blockedFile) {
        res.writeHead(403, { 'Content-Type': 'text/plain' });
        return res.end('This resource is not publicly accessible.');
    }

    const file = path.resolve(ROOT, '.' + requested);

    if (!file.startsWith(ROOT + path.sep)) {
        res.writeHead(403);
        return res.end('Forbidden');
    }

    fs.readFile(file, (error, content) => {
        if (error) {
            res.writeHead(404);
            return res.end('File not found');
        }

        const ext = path.extname(file);
        const types = {
            '.html': 'text/html',
            '.txt': 'text/plain',
            '.css': 'text/css',
            '.js': 'application/javascript',
            '.json': 'application/json',
            '.png': 'image/png',
            '.jpg': 'image/jpeg',
            '.jpeg': 'image/jpeg',
            '.webp': 'image/webp',
            '.svg': 'image/svg+xml'
        };

        res.writeHead(200, {
            'Content-Type': (types[ext] || 'application/octet-stream') + '; charset=utf-8'
        });

        res.end(req.method === 'HEAD' ? undefined : content);
    });
});

server.listen(PORT, HOST, () => {
    console.log('TECHPULSE server running at http://' + HOST + ':' + PORT);
    console.log('Admin dashboard: http://' + HOST + ':' + PORT + '/admin');
});
