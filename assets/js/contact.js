document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('contact-form');
    const status = document.getElementById('contact-status');

    if (!form || !status) return;

    form.addEventListener('submit', async (event) => {
        event.preventDefault();

        const button = form.querySelector('button[type="submit"]');
        button.disabled = true;
        status.className = 'contact-status';
        status.textContent = 'Sending your message...';

        try {
            const data = Object.fromEntries(new FormData(form).entries());

            const response = await fetch('/api/contact', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(data)
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error || 'Could not send your message.');
            }

            status.className = 'contact-status success';
            status.textContent = result.message || 'Your message has been received.';
            form.reset();

        } catch (error) {
            status.className = 'contact-status error';
            status.textContent = error.message;
        } finally {
            button.disabled = false;
        }
    });
});
