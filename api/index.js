require('dotenv').config();
const express = require('express');
const path = require('path');
const { nanoid } = require('nanoid');

function memoryStore() {
    const records = new Map();
    return {
        create: async (id, value) => { if (records.has(id)) return false; records.set(id, value); return true; },
        get: async id => records.get(id),
        click: async id => { const item = records.get(id); if (!item) return null; item.clicks++; return item; }
    };
}

function firestoreStore() {
    const admin = require('firebase-admin');
    const account = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
    if (!admin.apps.length) admin.initializeApp({ credential: admin.credential.cert(account) });
    const db = admin.firestore();
    const ref = id => db.collection('urls').doc(id);
    return {
        create: async (id, value) => db.runTransaction(async tx => {
            const doc = await tx.get(ref(id));
            if (doc.exists) return false;
            tx.set(ref(id), value);
            return true;
        }),
        get: async id => (await ref(id).get()).data(),
        click: async id => db.runTransaction(async tx => {
            const doc = await tx.get(ref(id));
            if (!doc.exists) return null;
            const item = doc.data();
            tx.update(ref(id), { clicks: (item.clicks || 0) + 1 });
            return item;
        })
    };
}

function normalizeUrl(input) {
    if (typeof input !== 'string' || input.length > 2048) return null;
    try {
        const url = new URL(input.trim());
        if (!['http:', 'https:'].includes(url.protocol) || !url.hostname || url.username || url.password) return null;
        return url.href;
    } catch { return null; }
}

function createApp(store = memoryStore()) {
    const app = express();
    app.set('view engine', 'ejs');
    app.set('views', path.join(__dirname, '../views'));
    app.use('/public', express.static(path.join(__dirname, '../public')));
    app.use(express.json({limit: '16kb'}));
    app.use(express.urlencoded({extended: false, limit: '16kb'}));
    const urlFor = (req, id) => {
        const base = process.env.PUBLIC_BASE_URL || (req.protocol + '://' + req.get('host'));
        return new URL('/' + id, base).href;
    };
    const validId = id => /^[A-Za-z0-9_-]{7}$/.test(id);
    const route = handler => (req, res, next) => Promise.resolve(handler(req, res)).catch(next);
    app.get('/', (req, res) => res.render('index'));
    app.get('/healthz', (req, res) => res.json({status: 'ok'}));
    app.post('/api/shorten', route(async (req, res) => {
        const originalUrl = normalizeUrl(req.body?.originalUrl);
        if (!originalUrl) return res.status(400).json({error: 'Enter a valid HTTP or HTTPS URL.'});
        for (let attempt = 0; attempt < 5; attempt++) {
            const shortId = nanoid(7);
            if (await store.create(shortId, {originalUrl, shortId, createdAt: new Date(), clicks: 0})) {
                return res.status(201).json({originalUrl, shortUrl: urlFor(req, shortId), statsUrl: urlFor(req, 'stats/' + shortId)});
            }
        }
        res.status(503).json({error: 'Unable to create a unique link; try again.'});
    }));
    app.get('/stats/:shortId', route(async (req, res) => {
        const id = req.params.shortId;
        const data = validId(id) ? await store.get(id) : null;
        if (!data) return res.status(404).render('stats', {error: 'This short link does not exist.'});
        const time = data.createdAt?.toDate?.() || new Date(data.createdAt);
        res.render('stats', {error: null, clicks: data.clicks || 0, longUrl: data.originalUrl, shortUrl: urlFor(req, id), createdAt: time.toISOString()});
    }));
    app.get('/:shortId', route(async (req, res) => {
        const id = req.params.shortId;
        const data = validId(id) ? await store.click(id) : null;
        if (!data) return res.status(404).render('stats', {error: 'This short link does not exist.'});
        res.redirect(302, data.originalUrl);
    }));
    app.use((err, req, res, next) => {
        if (res.headersSent) return next(err);
        const status = err.status >= 400 && err.status < 500 ? err.status : 500;
        res.status(status).json({error: status === 500 ? 'Server error' : 'Invalid request'});
    });
    return app;
}
const app = createApp(process.env.FIREBASE_SERVICE_ACCOUNT_JSON ? firestoreStore() : memoryStore());
if (require.main === module) app.listen(process.env.PORT || 3000, () => console.log('URL Shortener ready'));
module.exports = app;
module.exports.createApp = createApp;
module.exports.memoryStore = memoryStore;
module.exports.normalizeUrl = normalizeUrl;
