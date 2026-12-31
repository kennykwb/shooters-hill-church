const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {funds, presets, parseAmount, formatAmount, getSummary} = require('../giving/giving.js');

test('giving categories and currencies are explicit and stable', () => {
  assert.deepEqual(funds.map(x => x.id), ['tithes', 'offering', 'building', 'welfare', 'donation', 'other']);
  assert.deepEqual(Object.keys(presets), ['JMD','USD']);
});
test('amount parsing is exact in minor units', () => {
  assert.equal(parseAmount('1000.01'), 100001);
  assert.equal(parseAmount('1.2'), 120);
  assert.equal(parseAmount(' 25 '), 2500);
  assert.equal(parseAmount('999999999.99'), 99999999999);
});
test('invalid, negative, overprecision and unsafe amounts are rejected', () => {
  for (const x of ['', '0', '0.00', '-10', '1e3', '2.555', '1000000000', 'NaN','1,000', '<script>']) assert.equal(parseAmount(x), null, x);
});
test('summary validates both fund and currency and formats correct minor units', () => {
  assert.deepEqual(getSummary('offering', 'JMD', '2500.50'), {fund:'Offering',currency:'JMD',cents:250050,display:'J$2,500.50'});
  assert.equal(getSummary('building', 'USD', '25').display, 'US$25.00');
  assert.equal(getSummary('invalid', 'JMD', '5'), null);
  assert.equal(getSummary('tithes', 'GBP', '5'), null);
  assert.equal(getSummary('tithes', 'USD', '0'), null);
  assert.equal(formatAmount(1000,'GBP'),'—');
});
test('pre-launch UI does not include a payment form or writable payment data fields', () => {
  const src = fs.readFileSync(path.join(__dirname, '../giving/giving.js'), 'utf8');
  assert.match(src, /Online payments coming soon/);
  assert.match(src, /type="button" class="btn giving-pay" disabled/);
  assert.doesNotMatch(src, /<form\b|fetch\(|XMLHttpRequest|localStorage|sessionStorage|type="submit"|type="email"|type="password"/);
});
