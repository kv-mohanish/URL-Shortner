require('dotenv').config();
const express = require('express');
const admin = require('firebase-admin');
const path = require('path');
const { nanoid } = require('nanoid');

const app = express();
const port = process.env.PORT || 3000;

// --- Firebase Initialization ---
let db;
try {
    const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
    admin.initializeApp({
        credential: admin.credential.cert(serviceAccount)
    });
    db = admin.firestore();
    console.log('Firestore successfully connected.');
} catch (error) {
    console.error('Firebase Service Account not found or invalid. Firestore will not be available.', error.message);
}

// --- Middleware ---
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, '../views'));
app.use('/public', express.static(path.join(__dirname, '../public')));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));


// --- API Routes ---
// We create a dedicated router for all API endpoints.
const apiRouter = express.Router();

apiRouter.post('/shorten', async (req, res) => {
    if (!db) {
        return res.status(500).json({ error: 'Database not configured.' });
    }

    const { originalUrl } = req.body;
    if (!originalUrl || !(originalUrl.startsWith('http://') || originalUrl.startsWith('https://'))) {
        return res.status(400).json({ error: 'Invalid URL format provided.' });
    }

    try {
        const shortId = nanoid(7);
        const newUrl = {
            originalUrl,
            shortId,
            createdAt: new Date(),
            clicks: 0,
        };
        await db.collection('urls').doc(shortId).set(newUrl);

        const baseUrl = `${req.protocol}://${req.get('host')}`;
        res.status(201).json({
            shortUrl: `${baseUrl}/${shortId}`,
            statsUrl: `${baseUrl}/stats/${shortId}`,
            originalUrl: originalUrl
        });

    } catch (error) {
        console.error('Error creating short URL:', error);
        res.status(500).json({ error: 'Server error, could not create short URL.' });
    }
});

// We tell our app to use this router for any path that starts with /api
app.use('/api', apiRouter);


// --- Page and Redirection Routes ---

// Homepage
app.get('/', (req, res) => {
    res.render('index');
});

// Stats Page
app.get('/stats/:shortId', async (req, res) => {
    if (!db) {
        return res.status(503).render('stats', { error: 'Database is not available.' });
    }
    try {
        const { shortId } = req.params;
        const urlDoc = await db.collection('urls').doc(shortId).get();
        if (!urlDoc.exists) {
            return res.status(404).render('stats', { error: 'This short URL does not exist.' });
        }
        res.render('stats', { data: urlDoc.data(), error: null });
    } catch (error) {
        console.error('Error fetching stats:', error);
        res.status(500).render('stats', { error: 'Failed to retrieve stats.' });
    }
});

// The main redirection logic
// This MUST be the last GET route to act as a fallback.
app.get('/:shortId', async (req, res) => {
    if (!db) {
        return res.status(503).send('Database connection is not available.');
    }
    try {
        const { shortId } = req.params;
        const urlDocRef = db.collection('urls').doc(shortId);
        const urlDoc = await urlDocRef.get();

        if (urlDoc.exists) {
            // Use a transaction to safely increment the click count
            await db.runTransaction(async (transaction) => {
                const doc = await transaction.get(urlDocRef);
                const newClicks = (doc.data().clicks || 0) + 1;
                transaction.update(urlDocRef, { clicks: newClicks });
            });
            res.redirect(urlDoc.data().originalUrl);
        } else {
            res.status(404).render('index'); // Or a dedicated 404 page
        }
    } catch (error) {
        console.error('Error redirecting:', error);
        res.status(500).send('Server error');
    }
});


// --- Server Start ---
app.listen(port, () => {
    console.log(`Server is running on http://localhost:${port}`);
});

module.exports = app;

