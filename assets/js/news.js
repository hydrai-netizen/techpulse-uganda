const container = document.getElementById('latest-articles');
const searchInput = document.getElementById('article-search');
const categoryFilter = document.getElementById('category-filter');

let allArticles = [];

function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[char]);
}

function renderArticles() {
    const search = searchInput.value.trim().toLowerCase();
    const category = categoryFilter.value;

    const filtered = allArticles.filter(article => {
        const searchableText = [
            article.title,
            article.summary,
            article.content,
            article.category
        ].join(' ').toLowerCase();

        const matchesSearch = searchableText.includes(search);
        const matchesCategory = !category || article.category === category;

        return matchesSearch && matchesCategory;
    });

    if (!filtered.length) {
        container.textContent = 'No matching articles found.';
        return;
    }

    container.innerHTML = filtered.map(article => `
        <article class="news-card">
            ${article.image ? `<img class="article-featured-image" src="${escapeHTML(article.image)}" alt="${escapeHTML(article.title)}" loading="lazy">` : ''}
            <small>${escapeHTML(article.category)}</small>
            <h3>${escapeHTML(article.title)}</h3>
            <p>${escapeHTML(article.summary)}</p>
            <a href="article.html?id=${encodeURIComponent(article.id)}">Read full article</a>
        </article>
    `).join('');
}

async function loadPublishedArticles() {
    try {
        const response = await fetch('/api/public/articles');

        if (!response.ok) {
            throw new Error('Could not load articles.');
        }

        allArticles = await response.json();

        const categories = [...new Set(
            allArticles.map(article => article.category).filter(Boolean)
        )].sort();

        categoryFilter.innerHTML =
            '<option value="">All categories</option>' +
            categories.map(category =>
                `<option value="${escapeHTML(category)}">${escapeHTML(category)}</option>`
            ).join('');

        renderArticles();

    } catch (error) {
        container.textContent = error.message;
    }
}

searchInput.addEventListener('input', renderArticles);
categoryFilter.addEventListener('change', renderArticles);

loadPublishedArticles();
