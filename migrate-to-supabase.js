require('dotenv').config();

const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

const BACKUP = path.join(__dirname, 'private-data', 'pre-supabase-backup');

if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SECRET_KEY) {
    throw new Error('Supabase environment variables are missing.');
}

const db = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SECRET_KEY,
    { auth: { persistSession: false } }
);

function readBackup(filename) {
    const data = JSON.parse(
        fs.readFileSync(path.join(BACKUP, filename), 'utf8')
    );

    if (!Array.isArray(data)) {
        throw new Error(filename + ' must contain an array.');
    }

    return data;
}

function requireFields(record, fields, filename) {
    for (const field of fields) {
        if (record[field] === undefined || record[field] === '') {
            throw new Error(filename + ' has a record missing ' + field);
        }
    }
}

async function getCount(table) {
    const { count, error } = await db
        .from(table)
        .select('*', { count: 'exact', head: true });

    if (error) throw error;
    return count;
}

async function main() {
    const students = readBackup('students.json');
    const enrolments = readBackup('enrolments.json');
    const contacts = readBackup('contact-messages.json');

    students.forEach(r => requireFields(
        r, ['id', 'name', 'email', 'salt', 'hash', 'createdAt'],
        'students.json'
    ));

    contacts.forEach(r => requireFields(
        r, ['id', 'name', 'email', 'subject', 'message', 'status', 'createdAt'],
        'contact-messages.json'
    ));

    const studentById = new Map(students.map(s => [s.id, s]));
    const studentByEmail = new Map(
        students.map(s => [s.email.toLowerCase(), s])
    );

    const validEnrolments = [];
    let skippedEnrolments = 0;

    for (const e of enrolments) {
        requireFields(
            e,
            ['id', 'name', 'email', 'course', 'paymentMethod',
             'transactionReference', 'status', 'submittedAt'],
            'enrolments.json'
        );

        const linkedStudent = e.studentId
            ? studentById.get(e.studentId)
            : studentByEmail.get(e.email.toLowerCase());

        if (!linkedStudent ||
            linkedStudent.email.toLowerCase() !== e.email.toLowerCase()) {
            skippedEnrolments++;
            continue;
        }

        validEnrolments.push({
            id: e.id,
            student_id: linkedStudent.id,
            name: e.name,
            email: e.email,
            course: e.course,
            payment_method: e.paymentMethod,
            transaction_reference: e.transactionReference,
            status: e.status,
            submitted_at: e.submittedAt,
            reviewed_at: e.reviewedAt || null
        });
    }

    const studentRows = students.map(r => ({
        id: r.id,
        name: r.name,
        email: r.email,
        salt: r.salt,
        hash: r.hash,
        created_at: r.createdAt
    }));

    const contactRows = contacts.map(r => ({
        id: r.id,
        name: r.name,
        email: r.email,
        subject: r.subject,
        message: r.message,
        status: r.status,
        created_at: r.createdAt
    }));

    const counts = {
        students: await getCount('students'),
        enrolments: await getCount('enrolments'),
        contact_messages: await getCount('contact_messages')
    };

    console.log('Validation passed.');
    console.log('Students ready:', studentRows.length);
    console.log('Linked enrolments ready:', validEnrolments.length);
    console.log('Unlinked enrolments skipped:', skippedEnrolments);
    console.log('Contact messages ready:', contactRows.length);
    console.log('Destination counts:', counts);

    if (Object.values(counts).some(n => n !== 0)) {
        throw new Error('Destination tables are not empty. Import stopped.');
    }

    if (!process.argv.includes('--import')) {
        console.log('DRY RUN ONLY. No records imported.');
        return;
    }

    if (!process.argv.includes('--confirm')) {
        throw new Error('Import requires both --import and --confirm.');
    }

    if (studentRows.length) {
        const { error } = await db.from('students').upsert(studentRows, {
            onConflict: 'id'
        });
        if (error) throw error;
    }

    if (validEnrolments.length) {
        const { error } = await db.from('enrolments').upsert(validEnrolments, {
            onConflict: 'id'
        });
        if (error) throw error;
    }

    if (contactRows.length) {
        const { error } = await db.from('contact_messages').upsert(contactRows, {
            onConflict: 'id'
        });
        if (error) throw error;
    }

    console.log('Import requests completed.');

    const finalCounts = {
        students: await getCount('students'),
        enrolments: await getCount('enrolments'),
        contact_messages: await getCount('contact_messages')
    };

    console.log('Final destination counts:', finalCounts);
    console.log('Unlinked enrolments remain in your local backup.');
}

main().catch(error => {
    console.error('Migration stopped:', error.message);
    process.exitCode = 1;
});
