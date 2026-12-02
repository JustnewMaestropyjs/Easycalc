const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const base = 'https://justnewmaestropyjs.github.io/Easycalc/';
const pages = [
  'index.html',
  'cijfer-berekenen.html',
  'percentage-berekenen.html',
  'korting-berekenen.html',
  'btw-berekenen.html',
  'gewogen-gemiddelde.html',
  'benodigd-cijfer.html',
  'uurloon-berekenen.html',
  'netto-bruto-indicatie.html',
  'tijd-berekenen.html',
  'bmi-berekenen.html',
  'valuta-omrekenen.html',
  'privacy.html'
];

test('public pages have unique SEO essentials and consistent Zelqio branding', () => {
  const titles = new Set();
  const canonicalUrls = new Set();

  for (const page of pages) {
    const html = fs.readFileSync(path.join(root, page), 'utf8');
    const title = html.match(/<title>([^<]+)<\/title>/i)?.[1];
    const description = html.match(/<meta\s+name=["']description["']\s+content=["']([^"]+)["']/i)?.[1];
    const canonical = html.match(/<link\s+rel=["']canonical["']\s+href=["']([^"']+)["']/i)?.[1];

    assert.ok(title, page + ': missing title');
    assert.ok(description && description.length >= 70, page + ': missing or too-short meta description');
    assert.ok(canonical, page + ': missing canonical URL');
    assert.ok(!titles.has(title), page + ': duplicate title');
    assert.ok(!canonicalUrls.has(canonical), page + ': duplicate canonical URL');
    assert.ok(html.includes('zelqio-icon.svg'), page + ': missing Zelqio favicon');
    assert.ok(html.includes('Zelqio'), page + ': missing brand name');
    assert.match(html, /<h1\b/i, page + ': missing H1');

    titles.add(title);
    canonicalUrls.add(canonical);
  }
});

test('sitemap contains only the canonical public URLs', () => {
  const sitemap = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
  const expected = pages.map(page => base + (page === 'index.html' ? '' : page));

  assert.deepEqual(urls.sort(), expected.sort());
  assert.ok(!sitemap.includes('/Zelqio/'), 'sitemap must use the live GitHub Pages path');
  assert.match(fs.readFileSync(path.join(root, 'robots.txt'), 'utf8'), /Sitemap:\s+https:\/\/justnewmaestropyjs\.github\.io\/Easycalc\/sitemap\.xml/);
});


test('homepage visual palette stays within Zelqio green and soft-blue accents', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  for (const legacyAccent of ['#4546c7', '#7475ff', '#8b8cff', '#bd7837', '#e6ae70', '#f5efe4', '#d7b77f']) {
    assert.equal(html.toLowerCase().includes(legacyAccent), false, 'legacy purple/gold accent remains: ' + legacyAccent);
  }
  assert.match(html, /--primary:\s*#287b63/);
  assert.match(html, /#477f9b/);
});
