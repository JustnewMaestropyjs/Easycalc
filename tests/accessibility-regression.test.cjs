const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const pages = [
  'index.html', 'cijfer-berekenen.html', 'percentage-berekenen.html',
  'korting-berekenen.html', 'btw-berekenen.html', 'gewogen-gemiddelde.html',
  'benodigd-cijfer.html', 'uurloon-berekenen.html', 'netto-bruto-indicatie.html',
  'tijd-berekenen.html', 'bmi-berekenen.html', 'valuta-omrekenen.html', 'privacy.html',
];

function attributes(tag) {
  const result = {};
  for (const match of tag.matchAll(/([\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) {
    result[match[1].toLowerCase()] = match[2] ?? match[3] ?? '';
  }
  return result;
}

test('form controls have programmatic labels and images have alternative text', () => {
  for (const page of pages) {
    const html = fs.readFileSync(path.join(root, page), 'utf8');
    const ids = new Set([...html.matchAll(/\bid=["']([^"']+)["']/gi)].map(match => match[1]));
    const labels = new Set([...html.matchAll(/<label\b[^>]*\bfor=["']([^"']+)["']/gi)].map(match => match[1]));

    for (const match of html.matchAll(/<(input|select|textarea)\b[^>]*>/gi)) {
      const tag = match[0];
      const attrs = attributes(tag);
      if (attrs.type?.toLowerCase() === 'hidden') continue;
      const wrappedByLabel = /<label\b[^>]*>[^<]*(?:<input\b[^>]*>)[\s\S]*?<\/label>/i.test(html.slice(Math.max(0, match.index - 180), match.index + tag.length + 180));
      const dynamicGradeField = page === 'cijfer-berekenen.html' && /class=["'][^"']*(?:grade-input|weight-input)/i.test(tag);
      const named = Boolean(attrs['aria-label'] || attrs['aria-labelledby'] || (attrs.id && labels.has(attrs.id)) || wrappedByLabel || dynamicGradeField);
      assert.equal(named, true, page + ' has an unlabeled ' + match[1] + ' control: ' + tag);
      if (attrs.id) assert.equal(ids.has(attrs.id), true);
    }

    for (const match of html.matchAll(/<img\b[^>]*>/gi)) {
      const attrs = attributes(match[0]);
      assert.ok(Object.hasOwn(attrs, 'alt'), page + ' has an image without alt text: ' + match[0]);
    }

    for (const match of html.matchAll(/<button\b[^>]*>([\s\S]*?)<\/button>/gi)) {
      const attrs = attributes(match[0].slice(0, match[0].indexOf('>') + 1));
      const label = match[1].replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim();
      assert.ok(label || attrs['aria-label'] || attrs['aria-labelledby'], page + ' has a button without an accessible name');
    }
  }
});

test('dynamically added grade rows connect visible labels to their inputs', () => {
  const html = fs.readFileSync(path.join(root, 'cijfer-berekenen.html'), 'utf8');
  assert.match(html, /grade\.id\s*=\s*'grade-'\s*\+\s*\(index\s*\+\s*1\)/);
  assert.match(html, /weight\.id\s*=\s*'weight-'\s*\+\s*\(index\s*\+\s*1\)/);
  assert.match(html, /row\.querySelectorAll\('label'\)\[0\]\.htmlFor\s*=\s*grade\.id/);
  assert.match(html, /row\.querySelectorAll\('label'\)\[1\]\.htmlFor\s*=\s*weight\.id/);
});
