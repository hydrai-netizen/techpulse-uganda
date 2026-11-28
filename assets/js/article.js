function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[char]);
}


function formatArticleContent(value) {
    const lines = String(value ?? '').split(/\r?\n/);
    const output = [];
    let paragraph = [];
    let listType = null;

    function closeList() {
        if (listType) {
            output.push(listType === 'ordered' ? '</ol>' : '</ul>');
            listType = null;
        }
    }

    function flushParagraph() {
        if (paragraph.length) {
            output.push('<p>' + escapeHTML(paragraph.join(' ')) + '</p>');
            paragraph = [];
        }
    }

    for (const rawLine of lines) {
        const line = rawLine.trim();

        if (!line) {
            flushParagraph();
            closeList();
            continue;
        }

        const heading = line.match(/^(#{1,3})\s+(.+)$/);
        const bullet = line.match(/^[-*]\s+(.+)$/);
        const numbered = line.match(/^\d+[.)]\s+(.+)$/);
        const quote = line.match(/^>\s*(.+)$/);

        if (heading || bullet || numbered || quote) {
            flushParagraph();
        }

        if (heading) {
            closeList();
            const level = heading[1].length;
            output.push(`<h${level + 1}>${escapeHTML(heading[2])}</h${level + 1}>`);
        } else if (bullet || numbered) {
            const type = numbered ? 'ordered' : 'unordered';
            if (listType !== type) {
                closeList();
                listType = type;
                output.push(type === 'ordered' ? '<ol>' : '<ul>');
            }
            output.push('<li>' + escapeHTML((bullet || numbered)[1]) + '</li>');
        } else if (quote) {
            closeList();
            output.push('<blockquote>' + escapeHTML(quote[1]) + '</blockquote>');
        } else {
            closeList();
            paragraph.push(line);
        }
    }

    flushParagraph();
    closeList();

    return output.join('\n');
}

async function loadArticle() {
    const content = document.getElementById('article-content');
    const related = document.getElementById('related-articles');
    const id = new URLSearchParams(window.location.search).get('id');

    if (!id) {
        content.textContent = 'No article was selected.';
        return;
    }

    try {
        const response = await fetch('/api/public/articles');

        if (!response.ok) throw new Error('Could not load articles.');

        const articles = await response.json();
        const article = articles.find(item => item.id === id);

        if (!article) {
            content.textContent = 'Article not found or no longer published.';
            return;
        }

        document.title = article.title + ' | TECHPULSE UGANDA';

        function setMeta(name, value, property = false) {
            const selector = property
                ? `meta[property="${name}"]`
                : `meta[name="${name}"]`;

            let tag = document.head.querySelector(selector);

            if (!tag) {
                tag = document.createElement('meta');
                tag.setAttribute(property ? 'property' : 'name', name);
                document.head.appendChild(tag);
            }

            tag.content = value;
        }

        setMeta('description', article.summary);
        setMeta('og:type', 'article', true);
        setMeta('og:title', article.title, true);
        setMeta('og:description', article.summary, true);
        setMeta('og:url', window.location.href, true);
        setMeta('og:site_name', 'TECHPULSE UGANDA', true);
        setMeta('og:locale', 'en_UG', true);
        setMeta('twitter:card', 'summary');
        setMeta('twitter:title', article.title);
        setMeta('twitter:description', article.summary);

        const canonicalUrl = new URL(window.location.href);
        canonicalUrl.hash = '';

        let canonical = document.head.querySelector('link[rel="canonical"]');
        if (!canonical) {
            canonical = document.createElement('link');
            canonical.rel = 'canonical';
            document.head.appendChild(canonical);
        }
        canonical.href = canonicalUrl.href;

        const articleStructuredData = {
            "@context": "https://schema.org",
            "@type": "NewsArticle",
            headline: article.title,
            description: article.summary,
            mainEntityOfPage: {
                "@type": "WebPage",
                "@id": canonicalUrl.href
            },
            publisher: {
                "@type": "Organization",
                name: "TECHPULSE UGANDA"
            }
        };

        if (article.category) {
            articleStructuredData.articleSection = article.category;
        }

        if (article.createdAt) {
            const publishedDate = new Date(article.createdAt);
            if (!Number.isNaN(publishedDate.getTime())) {
                articleStructuredData.datePublished = publishedDate.toISOString();
            }
        }

        if (article.image) {
            const imageUrl = new URL(article.image, window.location.href).href;
            setMeta('og:image', imageUrl, true);
            setMeta('twitter:image', imageUrl);
            setMeta('twitter:image:alt', article.title);

            articleStructuredData.image = [imageUrl];
        }

        const oldSchema = document.getElementById('article-structured-data');
        if (oldSchema) oldSchema.remove();

        const schemaScript = document.createElement('script');
        schemaScript.id = 'article-structured-data';
        schemaScript.type = 'application/ld+json';
        schemaScript.textContent = JSON.stringify(articleStructuredData);
        document.head.appendChild(schemaScript);

        const date = article.createdAt
            ? new Date(article.createdAt).toLocaleDateString()
            : '';

        const shareUrl = encodeURIComponent(window.location.href);
        const shareText = encodeURIComponent(
            article.title + ' - ' + article.summary + ' ' + window.location.href
        );

        const wordCount = String(article.content ?? '').trim().split(/\s+/).filter(Boolean).length;
        const readingTime = Math.max(1, Math.ceil(wordCount / 200));

        content.innerHTML = `
            <article class="full-article">
                ${article.image ? `<img class="full-article-image" src="${escapeHTML(article.image)}" alt="${escapeHTML(article.title)}">` : ''}

                <div class="article-heading">
                    <div class="article-kicker">TECHPULSE UGANDA <span>•</span> TECHNOLOGY NEWS</div>
                    <small class="article-category">${escapeHTML(article.category)}</small>
                    <h1>${escapeHTML(article.title)}</h1>
                    <div class="article-meta">
                        <span>Published ${escapeHTML(date)}</span>
                        <span class="article-meta-divider">•</span>
                        <span>${readingTime} min read</span>
                    </div>
                </div>

                <p class="article-summary">${escapeHTML(article.summary)}</p>

                <div class="article-share">
                    <strong>Share this article:</strong>
                    <a href="https://wa.me/?text=${shareText}"
                       target="_blank" rel="noopener noreferrer">WhatsApp</a>
                    <a href="https://www.facebook.com/sharer/sharer.php?u=${shareUrl}"
                       target="_blank" rel="noopener noreferrer">Facebook</a>
                    <button type="button" id="copy-article-link">Copy Link</button>
                </div>

                <div class="article-body">${formatArticleContent(article.content)}</div>
            </article>
        `;

        document.getElementById('copy-article-link')
            .addEventListener('click', async () => {
                const button = document.getElementById('copy-article-link');

                try {
                    await navigator.clipboard.writeText(window.location.href);
                    button.textContent = 'Link Copied!';
                } catch (error) {
                    const field = document.createElement('textarea');
                    field.value = window.location.href;
                    document.body.appendChild(field);
                    field.select();

                    const copied = document.execCommand('copy');
                    field.remove();

                    button.textContent = copied ? 'Link Copied!' : 'Copy Failed';
                }
            });

        const sameCategory = articles.filter(item =>
            item.id !== id &&
            (item.category || '').toLowerCase() === (article.category || '').toLowerCase()
        );

        const otherArticles = articles.filter(item =>
            item.id !== id &&
            !(item.category || '').toLowerCase().includes((article.category || '').toLowerCase())
        );

        const recommendations = [...sameCategory, ...otherArticles].slice(0, 3);

        related.innerHTML = recommendations.map(item => `
            <article class="news-card related-card">
                ${item.image
                    ? `<img class="article-featured-image" src="${escapeHTML(item.image)}" alt="${escapeHTML(item.title)}" loading="lazy">`
                    : '<div class="related-image-placeholder">TECHPULSE UGANDA</div>'}
                <div class="related-card-content">
                    <small>${escapeHTML(item.category || 'Technology News')}</small>
                    <h3>${escapeHTML(item.title)}</h3>
                    <p>${escapeHTML(item.summary || '')}</p>
                    <a href="article.html?id=${encodeURIComponent(item.id)}">Read Full Article →</a>
                </div>
            </article>
        `).join('');

        if (!related.innerHTML) {
            related.textContent = 'More articles coming soon.';
        }

    } catch (error) {
        content.textContent = error.message;
    }
}

loadArticle();
