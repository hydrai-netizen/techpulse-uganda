document.addEventListener('DOMContentLoaded', () => {
    const searchInput = document.getElementById('tutorial-search');
    const filterButtons = document.querySelectorAll('.tutorials-filters [data-filter]');
    const cards = Array.from(document.querySelectorAll('.tutorial-card'));
    const results = document.getElementById('tutorial-results');

    if (!searchInput || !filterButtons.length || !cards.length || !results) return;

    let activeFilter = 'all';

    function updateTutorials() {
        const query = searchInput.value.trim().toLowerCase();
        let visible = 0;

        cards.forEach(card => {
            const matchesCategory =
                activeFilter === 'all' ||
                card.dataset.category === activeFilter;

            const matchesSearch =
                card.textContent.toLowerCase().includes(query);

            const show = matchesCategory && matchesSearch;

            card.hidden = !show;
            if (show) visible++;
        });

        results.textContent =
            `Showing ${visible} of ${cards.length} learning topics`;
    }

    searchInput.addEventListener('input', updateTutorials);

    filterButtons.forEach(button => {
        button.addEventListener('click', () => {
            activeFilter = button.dataset.filter;

            filterButtons.forEach(item => {
                const active = item === button;
                item.classList.toggle('active', active);
                item.setAttribute('aria-pressed', String(active));
            });

            updateTutorials();
        });
    });

    filterButtons.forEach(button => {
        button.setAttribute(
            'aria-pressed',
            String(button.dataset.filter === 'all')
        );
    });

    updateTutorials();
});
