document.addEventListener("DOMContentLoaded", () => {
    const ticker = document.getElementById("hp-headline-track");
    const container = document.getElementById("hp-hot-news");

    if (!ticker || !container) return;

    const escapeHTML = value =>
        String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[char]);

    const articleURL = id =>
        `article.html?id=${encodeURIComponent(id)}`;

    function renderArticles(articles) {
        const sorted = articles
            .filter(article => article.status === "published")
            .sort((a, b) =>
                new Date(b.updatedAt || b.createdAt || 0) -
                new Date(a.updatedAt || a.createdAt || 0)
            );

        if (!sorted.length) {
            ticker.textContent = "New headlines coming soon.";
            container.innerHTML = `
                <div class="hp-news-empty">

                    <h3>Fresh stories are coming.</h3>
                    <p>Our latest technology news will appear here as soon as stories are published.</p>
                    <a href="news.html">Visit Technology News →</a>
                </div>`;
            return;
        }

        const headlines = sorted.slice(0, 6);

        const tickerItems = headlines.map(article => `
            <a href="${articleURL(article.id)}">
                ${escapeHTML(article.title)}
            </a>
        `).join("");

        ticker.innerHTML = tickerItems + tickerItems;

        container.innerHTML = sorted.slice(0, 3).map((article, index) => {
            const image = article.image &&
                (article.image.startsWith("/") ||
                 article.image.startsWith("https://"))
                ? `<img src="${escapeHTML(article.image)}"
                       alt="${escapeHTML(article.title)}"
                       loading="lazy">`
                : "";

            return `
                <article class="hp-news-card ${index === 0 ? "hp-news-featured" : ""}">
                    <a class="hp-news-image" href="${articleURL(article.id)}">
                        ${image || '<span class="hp-news-placeholder">TECHPULSE</span>'}
                        <span class="hp-news-category">
                            ${escapeHTML(article.category || "Technology")}
                        </span>
                    </a>
                    <div class="hp-news-card-content">
                        <small>${index === 0 ? "TOP STORY" : "LATEST UPDATE"}</small>
                        <h3>
                            <a href="${articleURL(article.id)}">
                                ${escapeHTML(article.title)}
                            </a>
                        </h3>
                        <p>${escapeHTML(article.summary || "")}</p>
                        <a class="hp-read-more" href="${articleURL(article.id)}">
                            Read full story →
                        </a>
                    </div>
                </article>`;
        }).join("");
    }

    fetch("/api/public/articles")
        .then(response => {
            if (!response.ok) throw new Error("News unavailable");
            return response.json();
        })
        .then(renderArticles)
        .catch(() => {
            ticker.textContent = "Stay tuned for the latest headlines.";
            container.innerHTML = `
                <div class="hp-news-empty">
                    <h3>News temporarily unavailable</h3>
                    <p>Please visit our Technology News page.</p>
                    <a href="news.html">Explore all news →</a>
                </div>`;
        });
});
