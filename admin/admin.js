const form = document.getElementById('article-form');
const list = document.getElementById('article-list');
const message = document.getElementById('message');
const imageInput = document.getElementById('image');
const imagePreview = document.getElementById('image-preview');

let selectedImage = '';

const fields = {
    id: document.getElementById('article-id'),
    title: document.getElementById('title'),
    category: document.getElementById('category'),
    summary: document.getElementById('summary'),
    content: document.getElementById('content'),
    status: document.getElementById('status')
};

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[char]);
}

imageInput.addEventListener('change', () => {
    const file = imageInput.files[0];

    selectedImage = '';

    if (!file) {
        imagePreview.style.display = 'none';
        imagePreview.removeAttribute('src');
        return;
    }

    const allowed = ['image/jpeg', 'image/png', 'image/webp'];

    if (!allowed.includes(file.type) || file.size > 3 * 1024 * 1024) {
        alert('Choose a JPG, PNG or WebP image under 3 MB.');
        imageInput.value = '';
        imagePreview.style.display = 'none';
        return;
    }

    const reader = new FileReader();

    reader.onload = () => {
        selectedImage = reader.result;
        imagePreview.src = selectedImage;
        imagePreview.style.display = 'block';
    };

    reader.readAsDataURL(file);
});

async function loadArticles() {
    try {
        const response = await fetch('/api/articles');
        if (!response.ok) throw new Error('Could not load articles.');

        const articles = await response.json();

        document.getElementById('total').textContent = articles.length;
        document.getElementById('published').textContent =
            articles.filter(a => a.status === 'published').length;
        document.getElementById('drafts').textContent =
            articles.filter(a => a.status === 'draft').length;

        if (!articles.length) {
            list.textContent = 'No articles yet. Create your first article above.';
            return;
        }

        list.innerHTML = articles.map(article => `
            <div class="article">
                ${article.image ? `<img src="${escapeHTML(article.image)}" alt=""
                    style="max-width:120px;border-radius:8px;">` : ''}
                <h3>${escapeHTML(article.title)}</h3>
                <small>
                    ${escapeHTML(article.category)} |
                    ${escapeHTML(article.status.toUpperCase())}
                </small>
                <p>${escapeHTML(article.summary)}</p>
                <button onclick="editArticle('${article.id}')">Edit</button>
                <button class="delete" onclick="deleteArticle('${article.id}')">
                    Delete
                </button>
            </div>
        `).join('');
    } catch (error) {
        list.textContent = error.message;
    }
}

async function loadEnrolments() {
    const container = document.getElementById('enrolment-list');

    try {
        const response = await fetch('/api/admin/enrolments');
        if (!response.ok) throw new Error('Could not load enrolments.');

        const applications = await response.json();

        document.getElementById('enrolment-total').textContent = applications.length;
        const pendingCount = applications.filter(a => a.status === 'pending').length;

        document.getElementById('enrolment-pending').textContent = pendingCount;
        const dashboardPending = document.getElementById('dashboard-pending-enrolments');
        if (dashboardPending) dashboardPending.textContent = pendingCount;

        const pendingBadge = document.getElementById('enrolment-pending-badge');
        if (pendingBadge) {
            pendingBadge.textContent = pendingCount;
            pendingBadge.hidden = pendingCount === 0;
        }
        document.getElementById('enrolment-approved').textContent =
            applications.filter(a => a.status === 'approved').length;
        document.getElementById('enrolment-rejected').textContent =
            applications.filter(a => a.status === 'rejected').length;

        if (!applications.length) {
            container.textContent = 'No enrolment applications yet.';
            return;
        }

        const courseNames = {
            'advanced-web-development': 'Advanced Web Development',
            'advanced-database-development': 'Advanced Database Development'
        };

        container.innerHTML = applications.map(application => `
            <div class="article enrolment-card">
                <h3>${escapeHTML(application.name)}</h3>
                <p>Email: ${escapeHTML(application.email)}</p>
                <p>Course: ${escapeHTML(courseNames[application.course] || application.course)}</p>
                <p>Payment method: ${escapeHTML(application.paymentMethod)}</p>
                <p>Transaction reference: <strong>${escapeHTML(application.transactionReference)}</strong></p>
                <p>Status: <strong>${escapeHTML(application.status.toUpperCase())}</strong></p>
                <small>Submitted: ${escapeHTML(application.submittedAt)}</small>
                ${application.status === 'pending' ? `
                    <div class="actions">
                        <button type="button" data-enrolment-id="${escapeHTML(application.id)}" data-decision="approved">Approve</button>
                        <button type="button" class="delete" data-enrolment-id="${escapeHTML(application.id)}" data-decision="rejected">Reject</button>
                    </div>
                ` : ''}
            </div>
        `).join('');
    } catch (error) {
        container.textContent = error.message;
    }
}

document.getElementById('enrolment-list').addEventListener('click', async event => {
    const button = event.target.closest('button[data-enrolment-id]');
    if (!button) return;

    const decision = button.dataset.decision;
    const id = button.dataset.enrolmentId;

    const message = decision === 'approved'
        ? 'Have you independently verified this payment in the correct mobile-money account?'
        : 'Are you sure you want to reject this application?';

    if (!confirm(message)) return;

    button.disabled = true;

    try {
        const response = await fetch(
            `/api/admin/enrolments/${encodeURIComponent(id)}`,
            {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: decision })
            }
        );

        const result = await response.json();
        if (!response.ok) {
            throw new Error(result.error || 'Could not update application.');
        }

        await loadEnrolments();
    } catch (error) {
        alert(error.message);
        button.disabled = false;
    }
});

form.addEventListener('submit', async event => {
    event.preventDefault();

    const id = fields.id.value;

    try {
        let imageUrl = selectedImage;

        if (selectedImage.startsWith('data:image/')) {
            const uploadResponse = await fetch('/api/upload', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ image: selectedImage })
            });

            const uploadResult = await uploadResponse.json();

            if (!uploadResponse.ok) {
                throw new Error(uploadResult.error || 'Image upload failed.');
            }

            imageUrl = uploadResult.url;
        }

        const article = {
            title: fields.title.value,
            category: fields.category.value,
            summary: fields.summary.value,
            content: fields.content.value,
            status: fields.status.value,
            image: imageUrl
        };

        const response = await fetch(
            id ? `/api/articles/${id}` : '/api/articles',
            {
                method: id ? 'PUT' : 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(article)
            }
        );

        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Could not save article.');

        message.textContent = 'Article saved successfully.';
        message.style.color = '#245C45';
        resetForm();
        await loadArticles();
    } catch (error) {
        message.textContent = error.message;
        message.style.color = '#A83C32';
    }
});

async function editArticle(id) {
    const response = await fetch('/api/articles');
    const articles = await response.json();
    const article = articles.find(item => item.id === id);

    if (!article) return;

    fields.id.value = article.id;
    fields.title.value = article.title;
    fields.category.value = article.category;
    fields.summary.value = article.summary;
    fields.content.value = article.content;
    fields.status.value = article.status;

    selectedImage = article.image || '';
    imageInput.value = '';

    if (article.image) {
        imagePreview.src = article.image;
        imagePreview.style.display = 'block';
    } else {
        imagePreview.style.display = 'none';
        imagePreview.removeAttribute('src');
    }

    document.getElementById('editor-title').textContent = 'Edit Article';
    document.getElementById('editor').scrollIntoView({ behavior: 'smooth' });
}

async function deleteArticle(id) {
    if (!confirm('Are you sure you want to delete this article?')) return;

    const response = await fetch(`/api/articles/${id}`, {
        method: 'DELETE'
    });

    if (!response.ok) {
        alert('Could not delete article.');
        return;
    }

    message.textContent = 'Article deleted.';
    await loadArticles();
}

function resetForm() {
    HTMLFormElement.prototype.reset.call(form);
    fields.id.value = '';
    selectedImage = '';
    imagePreview.style.display = 'none';
    imagePreview.removeAttribute('src');
    document.getElementById('editor-title').textContent = 'Create New Article';
}

document.getElementById('reset').addEventListener('click', resetForm);



// Contact message inbox
async function loadContactMessages() {
    const container = document.getElementById('contact-message-list');
    const total = document.getElementById('contact-message-total');
    const unread = document.getElementById('contact-message-unread');

    if (!container) return;

    try {
        const response = await fetch('/api/admin/contact-messages');

        if (!response.ok) {
            throw new Error('Could not load contact messages.');
        }

        const messages = await response.json();

        total.textContent = messages.length;
        const unreadCount = messages.filter(item => item.status !== 'read').length;
        unread.textContent = unreadCount;
        const dashboardUnread = document.getElementById('dashboard-unread-messages');
        if (dashboardUnread) dashboardUnread.textContent = unreadCount;

        const badge = document.getElementById('contact-unread-badge');
        if (badge) {
            badge.textContent = unreadCount;
            badge.hidden = unreadCount === 0;
        }

        if (!messages.length) {
            container.textContent = 'No contact messages received yet.';
            return;
        }

        container.innerHTML = messages.slice().reverse().map(item => `
            <div class="contact-message-card">
                <div class="contact-message-heading">
                    <h3>${escapeHTML(item.subject)}</h3>
                    <span class="contact-message-status ${item.status === 'read' ? 'read' : 'unread'}">
                        ${item.status === 'read' ? 'Read' : 'Unread'}
                    </span>
                </div>
                <p><strong>From:</strong> ${escapeHTML(item.name)}</p>
                <p><strong>Email:</strong> ${escapeHTML(item.email)}</p>
                <p><strong>Received:</strong> ${escapeHTML(item.createdAt)}</p>
                <p>${escapeHTML(item.message.slice(0, 140))}${item.message.length > 140 ? '...' : ''}</p>
                <div class="contact-message-actions">
                    <button type="button" data-contact-action="view" data-contact-id="${escapeHTML(item.id)}">Open Message</button>
                    <button type="button" data-contact-action="reply" data-contact-id="${escapeHTML(item.id)}">Reply</button>
                    <button type="button" data-contact-action="toggle" data-contact-id="${escapeHTML(item.id)}" data-contact-status="${item.status === 'read' ? 'unread' : 'read'}">
                        Mark ${item.status === 'read' ? 'Unread' : 'Read'}
                    </button>
                    <button type="button" data-contact-action="delete" data-contact-id="${escapeHTML(item.id)}">Delete</button>
                </div>
            </div>
        `).join('');

        window.contactMessages = messages;
    } catch (error) {
        container.textContent = error.message;
    }
}

document.getElementById('contact-message-list')?.addEventListener('click', async event => {
    const button = event.target.closest('button[data-contact-action]');
    if (!button) return;

    const id = button.dataset.contactId;
    const action = button.dataset.contactAction;
    const detail = document.getElementById('contact-message-detail');
    const item = (window.contactMessages || []).find(message => message.id === id);

    if (!item) return;

    if (action === 'reply') {
        const subject = item.subject.toLowerCase().startsWith('re:')
            ? item.subject
            : `Re: ${item.subject}`;

        window.location.href = `mailto:${encodeURIComponent(item.email)}?subject=${encodeURIComponent(subject)}`;
        return;
    }

    if (action === 'view') {
        detail.hidden = false;
        detail.innerHTML = `
            <div class="contact-message-detail">
                <h3>${escapeHTML(item.subject)}</h3>
                <p><strong>From:</strong> ${escapeHTML(item.name)}</p>
                <p><strong>Email:</strong> ${escapeHTML(item.email)}</p>
                <p><strong>Received:</strong> ${escapeHTML(item.createdAt)}</p>
                <p class="contact-full-message">${escapeHTML(item.message).replace(/\n/g, '<br>')}</p>
                <button type="button" data-contact-action="close">Close Message</button>
            </div>
        `;

        if (item.status !== 'read') {
            await updateContactMessage(id, 'read');
        }
        return;
    }

    if (action === 'close') {
        detail.hidden = true;
        return;
    }

    if (action === 'toggle') {
        await updateContactMessage(id, button.dataset.contactStatus);
        return;
    }

    if (action === 'delete') {
        if (!confirm('Permanently delete this contact message?')) return;

        try {
            const response = await fetch(`/api/admin/contact-messages/${encodeURIComponent(id)}`, {
                method: 'DELETE'
            });

            if (!response.ok) throw new Error('Could not delete this message.');

            detail.hidden = true;
            await loadContactMessages();
        } catch (error) {
            alert(error.message);
        }
    }
});

async function updateContactMessage(id, status) {
    try {
        const response = await fetch(`/api/admin/contact-messages/${encodeURIComponent(id)}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status })
        });

        if (!response.ok) throw new Error('Could not update message status.');

        await loadContactMessages();
    } catch (error) {
        alert(error.message);
    }
}

// Administrator authentication
const loginForm = document.getElementById('login-form');
const loginMessage = document.getElementById('login-message');
const passwordInput = document.getElementById('admin-password');

function showAdminDashboard() {
    document.body.classList.add('admin-authenticated');
    loadArticles();
    loadEnrolments();
    loadContactMessages();
}

async function checkAdminSession() {
    try {
        const response = await fetch('/api/admin/session');
        const result = await response.json();

        if (response.ok && result.authenticated) {
            showAdminDashboard();
        }
    } catch (error) {
        loginMessage.textContent = 'Could not connect to the server.';
    }
}

loginForm.addEventListener('submit', async event => {
    event.preventDefault();
    loginMessage.textContent = 'Signing in...';

    try {
        const response = await fetch('/api/admin/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ password: passwordInput.value })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || 'Login failed.');
        }

        passwordInput.value = '';
        loginMessage.textContent = '';
        showAdminDashboard();
    } catch (error) {
        loginMessage.textContent = error.message;
    }
});

document.getElementById('logout-button').addEventListener('click', async () => {
    try {
        await fetch('/api/admin/logout', { method: 'POST' });
    } finally {
        document.body.classList.remove('admin-authenticated');
        loginMessage.textContent = 'You have signed out.';
    }
});


checkAdminSession();
