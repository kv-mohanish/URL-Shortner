document.addEventListener('DOMContentLoaded', () => {
    const shortenForm = document.getElementById('shortenForm');
    const urlInput = document.getElementById('urlInput');
    const resultDiv = document.getElementById('result');
    const errorMessage = document.getElementById('errorMessage');
    const errorText = document.getElementById('errorText');
    const submitButton = document.getElementById('submitButton');

    shortenForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        // Reset UI state
        errorMessage.classList.add('hidden');
        resultDiv.classList.add('hidden');
        submitButton.disabled = true;
        submitButton.textContent = 'Shortening...';

        const originalUrl = urlInput.value;

        // Basic client-side validation
        if (!originalUrl || !/^(https?:\/\/)/i.test(originalUrl)) {
            errorText.textContent = 'Please enter a valid URL starting with http:// or https://';
            errorMessage.classList.remove('hidden');
            submitButton.disabled = false;
            submitButton.textContent = 'Shorten';
            return;
        }

        try {
            // **THE CRITICAL CHANGE IS HERE**
            // We are explicitly sending the request to `/api/shorten`
            const response = await fetch('/api/shorten', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ originalUrl }),
            });
            
            const data = await response.json();

            if (!response.ok) {
                // Handle errors sent from the API (e.g., "Invalid URL")
                throw new Error(data.error || 'An unknown API error occurred.');
            }

            // --- Success Logic ---
            document.getElementById('shortUrlLink').href = data.shortUrl;
            document.getElementById('shortUrlLink').textContent = data.shortUrl;
            document.getElementById('originalUrlText').textContent = `Original: ${data.originalUrl}`;
            document.getElementById('statsLink').href = data.statsUrl;
            resultDiv.classList.remove('hidden');
            urlInput.value = '';

        } catch (error) {
            // This will now catch network errors OR the specific API errors
            console.error('Fetch error:', error);
            // This displays the "Unexpected token '<'" if the routing is STILL wrong,
            // or the specific error from our API if the routing is correct.
            errorText.textContent = `Error! ${error.message}`;
            errorMessage.classList.remove('hidden');
        } finally {
            // Re-enable the button
            submitButton.disabled = false;
            submitButton.textContent = 'Shorten';
        }
    });
});

