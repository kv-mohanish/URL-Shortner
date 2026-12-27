const {test} = require('node:test');
const assert = require('node:assert/strict');
const {createApp,normalizeUrl} = require('../api');
test('reject unsafe or invalid input', () => {
    for (const value of [null, {}, 'javascript:alert(1)', 'https://', 'https://user:pass@example.com']) assert.equal(normalizeUrl(value), null);
});
test('create link, redirect and view analytics', async () => {
    const server = createApp().listen(0);
    await new Promise(resolve => server.once('listening', resolve));
    try {
        const origin = 'http://localhost:' + server.address().port;
        assert.equal((await fetch(origin)).status, 200);
        const req = await fetch(origin+'/api/shorten', {method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({originalUrl:'https://example.com/food'})});
        assert.equal(req.status,201);
        const link = await req.json();
        const redirected = await fetch(link.shortUrl, {redirect:'manual'});
        assert.equal(redirected.status,302);
        assert.equal(redirected.headers.get('location'),'https://example.com/food');
        const stats = await fetch(link.statsUrl);
        assert.equal(stats.status,200);
        assert.match(await stats.text(), />1<\/p>/);
        assert.equal((await fetch(origin+'/stats/missing')).status,404);
    } finally { server.close(); }
});
