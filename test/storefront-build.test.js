const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');

const root = path.join(__dirname, '..');
const buildStorefront = require('../scripts/build-storefront');

test('static deployment contains storefront pages and assets but keeps admin on Render', () => {
  const outputDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'ramas-storefront-'));

  try {
    buildStorefront(outputDirectory);

    const publicPages = fs.readdirSync(root)
      .filter(file => file.endsWith('.html') && file !== 'admin.html');
    for (const page of publicPages) {
      assert.equal(fs.existsSync(path.join(outputDirectory, page)), true, page);
    }
    assert.equal(fs.existsSync(path.join(outputDirectory, 'admin.html')), false);
    assert.equal(fs.existsSync(path.join(outputDirectory, 'assets', 'style.css')), true);
    assert.equal(fs.existsSync(path.join(outputDirectory, 'assets', 'data.js')), true);
    assert.equal(fs.existsSync(path.join(outputDirectory, 'robots.txt')), true);
    const homepage = fs.readFileSync(path.join(outputDirectory, 'index.html'), 'utf8');
    assert.match(homepage, /<meta name="google-site-verification" content="OD_VZ7cAspaYJPkAdT3l2Y8x_G0AL1g5qdkNsGTbGGo"/);

    const sitemap = fs.readFileSync(path.join(outputDirectory, 'sitemap.xml'), 'utf8');
    const sitemapUrls = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(([, url]) => new URL(url));
    assert.equal(sitemapUrls.length, 11);
    for (const url of sitemapUrls) {
      const page = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
      assert.equal(fs.existsSync(path.join(outputDirectory, page)), true, page);
    }

    for (const page of publicPages) {
      const html = fs.readFileSync(path.join(outputDirectory, page), 'utf8');
      assert.equal(html.includes('ramas-parfumerie-site.onrender.com'), false, page);
      assert.equal(html.includes('[À compléter'), false, page);
    }
  } finally {
    fs.rmSync(outputDirectory, { recursive: true, force: true });
  }
});
