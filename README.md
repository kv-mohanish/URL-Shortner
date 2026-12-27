# URL Shortener

An Express / EJS URL shortening service with redirect tracking and aggregate link analytics. Firebase Firestore provides optional persistent storage.

## Run locally
Node.js 20+ is required.

```sh
npm ci
npm start
npm test
```

Open http://localhost:3000. The default memory store works without credentials; links reset when the process stops. For persistent deployment, configure FIREBASE_SERVICE_ACCOUNT_JSON and PUBLIC_BASE_URL using your hosting provider's secret settings (see .env.example). Never commit credentials. Firestore uses transactions to avoid duplicate links and count simultaneous redirects correctly. Analytics intentionally store only aggregate click totals, not IP addresses.

The API supports POST /api/shorten with JSON {"originalUrl":"https://example.com"}, GET /:shortId, GET /stats/:shortId and GET /healthz. Only HTTP(S) destinations are permitted. Before exposing this demo publicly, configure a persistent store, abuse protection/rate limits and a trusted public URL.
