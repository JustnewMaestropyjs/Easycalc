const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const inlineScript = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)]
  .map(match => match[1])
  .filter(source => source.trim())
  .at(-1);

function extractFunction(source, name) {
  const marker = 'function ' + name + '(';
  const start = source.indexOf(marker);
  assert.notEqual(start, -1, 'Missing homepage calculator function: ' + name);
  const functionStart = source.slice(Math.max(0, start - 6), start) === 'async ' ? start - 6 : start;
  const open = source.indexOf('{', start);
  let depth = 0;
  let quote = null;
  let escaped = false;
  let lineComment = false;
  let blockComment = false;

  for (let i = open; i < source.length; i++) {
    const char = source[i];
    const next = source[i + 1];

    if (lineComment) {
      if (char === '\n') lineComment = false;
      continue;
    }
    if (blockComment) {
      if (char === '*' && next === '/') { blockComment = false; i++; }
      continue;
    }
    if (quote) {
      if (escaped) { escaped = false; continue; }
      if (char === '\\') { escaped = true; continue; }
      if (char.charCodeAt(0) === 96 && quote.charCodeAt(0) === 96) { quote = null; continue; }
      if (char === quote) quote = null;
      continue;
    }
    if (char === '/' && next === '/') { lineComment = true; i++; continue; }
    if (char === '/' && next === '*') { blockComment = true; i++; continue; }
    if (char === '"' || char === "'" || char.charCodeAt(0) === 96) { quote = char; continue; }
    if (char === '{') depth++;
    if (char === '}') {
      depth--;
      if (depth === 0) return source.slice(functionStart, i + 1);
    }
  }
  throw new Error('Could not extract function ' + name);
}

function createHarness(values = {}, options = {}) {
  const elements = new Map();
  const getElement = id => {
    if (!elements.has(id)) {
      const initial = values[id];
      elements.set(id, {
        id,
        value: initial === undefined ? '' : String(initial),
        textContent: '',
        innerHTML: '',
        innerText: '',
        style: {},
      });
    }
    return elements.get(id);
  };
  let toast = '';
  let currencyAnimationCalls = 0;
  const fixedNow = new Date('2026-12-02T12:00:00Z');
  class FixedDate extends Date {
    constructor(...args) {
      super(...(args.length ? args : [fixedNow.getTime()]));
    }
  }
  const context = {
    document: { getElementById: getElement },
    navigator: {},
    Intl,
    Number,
    Math,
    Date: FixedDate,
    console,
    fetch: async () => { throw new Error('Unexpected network request in unit test'); },
    showToast(message) { toast = message; },
    showResult(resultId, copyId, markup) {
      const result = getElement(resultId);
      result.innerHTML = markup;
      result.innerText = markup.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '');
      getElement(copyId).style.display = 'block';
    },
    calculatorExpression: options.expression || '2+3*4',
    calculatorFlash() {},
    animateCalculator() {},
    createBurst() {},
    currencyRequestId: 0,
    currencyAnimation() { currencyAnimationCalls++; },
  };
  const names = [
    'calculateStandardExpression', 'percentageCalc', 'discountCalc', 'vatCalc',
    'salaryCalc', 'ageCalc', 'dateCalc', 'averageCalc', 'timeCalc', 'bmiCalc',
    'reverseCalc', 'currencyCalc', 'tipCalc',
  ];
  for (const name of names) {
    vm.runInNewContext(extractFunction(inlineScript, name), context);
  }
  return {
    run(name) { return context[name](); },
    element: getElement,
    get toast() { return toast; },
    get currencyAnimationCalls() { return currencyAnimationCalls; },
  };
}

test('homepage standard calculator respects multiplication precedence', () => {
  const app = createHarness({}, { expression: '2+3*4' });
  app.run('calculateStandardExpression');
  assert.equal(app.element('calculatorDisplay').textContent, '14');
});

test('homepage percentage calculator returns 15% of 200', () => {
  const app = createHarness({ percent: '15', percentNumber: '200' });
  app.run('percentageCalc');
  assert.match(app.element('percentageResult').innerHTML, /30/);
});

test('homepage discount calculator returns the correct final price and saving', () => {
  const app = createHarness({ discountPrice: '79.95', discountPercent: '25' });
  app.run('discountCalc');
  assert.match(app.element('discountResult').innerHTML, /59\.96/);
  assert.match(app.element('discountResult').innerHTML, /19\.99/);
});

test('homepage VAT calculator calculates 21% on 100', () => {
  const app = createHarness({ vatPrice: '100', vatPercent: '21' });
  app.run('vatCalc');
  assert.match(app.element('vatResult').innerHTML, /21\.00/);
  assert.match(app.element('vatResult').innerHTML, /121\.00/);
});

test('homepage salary calculator converts hourly pay to week, month and year', () => {
  const app = createHarness({ salaryHourly: '15', salaryHours: '32' });
  app.run('salaryCalc');
  assert.match(app.element('salaryResult').innerHTML, /480\.00/);
  assert.match(app.element('salaryResult').innerHTML, /2080\.00/);
  assert.match(app.element('salaryResult').innerHTML, /24960\.00/);
});

test('homepage age calculator handles a birthday occurring today', () => {
  const app = createHarness({ birthDate: '2000-12-02' });
  app.run('ageCalc');
  assert.match(app.element('ageResult').innerHTML, /26 years, 0 months, 0 days/);
});

test('homepage date calculator counts days between calendar dates', () => {
  const app = createHarness({ dateStart: '2026-01-01', dateEnd: '2026-01-31' });
  app.run('dateCalc');
  assert.match(app.element('dateResult').innerHTML, /30 days/);
});

test('homepage average calculator calculates the arithmetic mean', () => {
  const app = createHarness({ averageNumbers: '1,2,3,6' });
  app.run('averageCalc');
  assert.match(app.element('averageResult').innerHTML, /3\.00/);
});

test('homepage time converter converts fractional hours accurately', () => {
  const app = createHarness({ timeAmount: '1.5', timeUnit: 'hours' });
  app.run('timeCalc');
  assert.match(app.element('timeResult').innerHTML, /1\.50/);
  assert.match(app.element('timeResult').innerHTML, /90\.00/);
  assert.match(app.element('timeResult').innerHTML, /5400\.00/);
});

test('homepage BMI calculator calculates a normal adult BMI', () => {
  const app = createHarness({ bmiWeight: '70', bmiHeight: '175' });
  app.run('bmiCalc');
  assert.match(app.element('bmiResult').innerHTML, /22\.9/);
  assert.match(app.element('bmiResult').innerHTML, /Normal/);
});

test('homepage reverse discount calculator reconstructs the original price', () => {
  const app = createHarness({ reverseFinal: '75', reversePercent: '25' });
  app.run('reverseCalc');
  assert.match(app.element('reverseResult').innerHTML, /100\.00/);
});

test('homepage currency calculator handles same-currency conversion without a network call', async () => {
  const app = createHarness({ currencyAmount: '1.25', currencyFrom: 'EUR', currencyTo: 'EUR' });
  await app.run('currencyCalc');
  assert.match(app.element('currencyResult').innerHTML, /1\.25 EUR = 1\.25 EUR/);
  assert.equal(app.currencyAnimationCalls, 1);
});

test('homepage tip calculator splits the bill and tip evenly', () => {
  const app = createHarness({ tipBill: '100', tipPercent: '10', tipPeople: '2' });
  app.run('tipCalc');
  assert.match(app.element('tipResult').innerHTML, /10\.00/);
  assert.match(app.element('tipResult').innerHTML, /110\.00/);
  assert.match(app.element('tipResult').innerHTML, /55\.00/);
});

test('homepage VAT calculator rejects percentages above 100', () => {
  const app = createHarness({ vatPrice: '100', vatPercent: '101' });
  app.run('vatCalc');
  assert.notEqual(app.toast, '');
  assert.equal(app.element('vatResult').innerHTML, '');
});
