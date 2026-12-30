/* Provider-independent giving preview. No payment or donor data is collected. */
(function () {
  'use strict';
  const funds = Object.freeze([
    { id: 'tithes', label: 'Tithes', description: 'Return your tithe.' },
    { id: 'offering', label: 'Offering', description: 'Support the work of the church.' },
    { id: 'building', label: 'Building Fund', description: 'Support church facilities.' },
    { id: 'welfare', label: 'Welfare Fund', description: 'Care for those in need.' },
    { id: 'donation', label: 'Special Donation', description: 'Contribute a special gift.' },
    { id: 'other', label: 'Other Payment', description: 'Other church-related payments.' }
  ].map(Object.freeze));
  const presets = Object.freeze({ JMD: Object.freeze([1000, 2500, 5000, 10000]), USD: Object.freeze([10, 25, 50, 100]) });
  const givingUrl = 'https://cog7dayshootershill.org/giving/';

  function parseAmount(raw) {
    const value = String(raw).trim();
    if (!/^\d{1,9}(?:\.\d{1,2})?$/.test(value)) return null;
    const [whole, fraction = ''] = value.split('.');
    const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
    return Number.isSafeInteger(cents) && cents > 0 ? cents : null;
  }

  function formatAmount(cents, currency) {
    if (!Object.hasOwn(presets, currency) || !Number.isSafeInteger(cents) || cents < 0) return '—';
    const prefix = currency === 'JMD' ? 'J$' : 'US$';
    return prefix + (cents / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function getSummary(fundId, currency, raw) {
    const fund = funds.find(item => item.id === fundId);
    const cents = parseAmount(raw);
    if (!fund || !Object.hasOwn(presets, currency) || cents === null) return null;
    return { fund: fund.label, currency, cents, display: formatAmount(cents, currency) };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = { funds, presets, parseAmount, formatAmount, getSummary };
  if (typeof document === 'undefined') return;
  const root = document.getElementById('giving-root');
  if (!root) return;

  root.innerHTML = `
    <div class="giving-hero">
      <div class="giving-hero-content">
        <span class="eyebrow">The Church of God (Seventh Day) · Shooters Hill</span>
        <h1>Give with a<br><em>cheerful heart.</em></h1>
        <blockquote>“God loveth a cheerful giver.”<cite>2 Corinthians 9:7 · KJV</cite></blockquote>
      </div>
      <img src="/assets/congregation.jpg" alt="Members of the Shooters Hill church congregation" width="800" height="600">
    </div>
    <section class="giving-content" aria-labelledby="giving-title">
      <div class="giving-intro">
        <div><span class="eyebrow">Giving at Shooters Hill</span><h2 id="giving-title">Online giving.</h2></div>
        <p>Your generosity supports the ministry and life of our church. Explore the giving options below.</p>
      </div>
      <div class="giving-status" role="status"><strong>Online payments coming soon.</strong> This is a preview. The church is not accepting online payments yet. You may explore the contribution options, but no money will be collected.</div>
      <div class="giving-layout">
        <div class="giving-panel giving-choices">
          <fieldset class="giving-fieldset">
            <legend>Contribution type</legend>
            <div class="giving-funds">
              ${funds.map((fund, i) => `<label class="giving-fund"><input type="radio" name="giving-fund" value="${fund.id}" ${i === 0 ? 'checked' : ''}><span class="giving-fund-text"><strong>${fund.label}</strong><small>${fund.description}</small></span></label>`).join('')}
            </div>
          </fieldset>
          <fieldset class="giving-fieldset">
            <legend>Currency</legend>
            <div class="giving-currencies">
              <label><input type="radio" name="giving-currency" value="JMD" checked><span><strong>JMD</strong> Jamaican dollars</span></label>
              <label><input type="radio" name="giving-currency" value="USD"><span><strong>USD</strong> US dollars</span></label>
            </div>
          </fieldset>
          <div class="giving-amount-group">
            <label for="giving-amount">Contribution amount</label>
            <div class="giving-presets" aria-label="Suggested contribution amounts"></div>
            <div class="giving-amount-input"><span data-currency-symbol>J$</span><input id="giving-amount" type="text" inputmode="decimal" maxlength="12" placeholder="Enter amount" autocomplete="off" aria-describedby="giving-amount-help"></div>
            <p class="giving-help" id="giving-amount-help">Choose a suggested amount or enter your own amount.</p>
          </div>
        </div>
        <aside class="giving-panel giving-summary" aria-labelledby="giving-summary-title">
          <span class="eyebrow">Preview only</span>
          <h3 id="giving-summary-title">Contribution summary</h3>
          <dl>
            <div><dt>Contribution</dt><dd data-summary-fund>Tithes</dd></div>
            <div><dt>Currency</dt><dd data-summary-currency>JMD</dd></div>
            <div class="giving-total"><dt>Amount</dt><dd data-summary-total aria-live="polite">—</dd></div>
          </dl>
          <button type="button" class="btn giving-pay" disabled aria-describedby="giving-payment-note">Online payment unavailable</button>
          <p id="giving-payment-note" class="giving-security">Card payments will be enabled after the church approves a secure payment provider. No card details, names or email addresses are collected on this preview.</p>
          <div class="giving-methods"><span>Planned methods:</span><span>Visa</span><span>Mastercard</span><span>Debit card</span></div>
          <a class="textlink" href="/contact/">Contact the church about giving ↗</a>
        </aside>
      </div>
      <div class="giving-more">
        <div><span class="eyebrow">Share this page</span><h2>Giving from anywhere.</h2><p>Save or share the link for when online giving becomes available.</p><div class="giving-share-actions"><button type="button" class="btn outline" data-copy-giving>Copy giving link</button><a class="btn outline" href="/assets/giving-qr.png" download="Shooters-Hill-Giving-QR.png">Download QR code</a></div><p class="giving-help giving-copy-status" role="status" data-copy-status></p></div>
        <div class="giving-code"><img src="/assets/giving-qr.png" alt="QR code linking to the Shooters Hill Giving page" width="220" height="220" loading="lazy"><small>Scan to open this page</small></div>
      </div>
      <div class="giving-faq">
        <h2>Questions about giving.</h2>
        <details><summary>Can I give online right now?</summary><p>Not yet. The page is being prepared while the church selects a payment processor. Please contact the church for current giving arrangements.</p></details>
        <details><summary>Can I give from overseas?</summary><p>International card payments and US-dollar contributions are planned, subject to the selected provider’s approval.</p></details>
        <details><summary>How will payments and receipts work?</summary><p>After launch, contributions will be handled through a secure payment gateway. Payment references and receipts will be available according to the approved processor and the church’s finance procedures.</p></details>
      </div>
    </section>`;

  let fundId = 'tithes';
  let currency = 'JMD';
  const input = root.querySelector('#giving-amount');
  const buttons = root.querySelector('.giving-presets');
  const helper = root.querySelector('#giving-amount-help');
  const instruction = 'Choose a suggested amount or enter your own amount.';

  function refreshSummary() {
    const summary = getSummary(fundId, currency, input.value);
    root.querySelector('[data-summary-fund]').textContent = funds.find(f => f.id === fundId).label;
    root.querySelector('[data-summary-currency]').textContent = currency;
    root.querySelector('[data-summary-total]').textContent = summary?.display || '—';
    const invalid = input.value.trim() !== '' && !summary;
    input.setAttribute('aria-invalid', String(invalid));
    helper.textContent = invalid ? 'Enter a positive amount with no more than two decimal places.' : instruction;
    helper.classList.toggle('giving-error', invalid);
    buttons.querySelectorAll('button').forEach(button => button.setAttribute('aria-pressed', String(summary?.cents === Number(button.dataset.amount) * 100)));
  }

  function renderPresets() {
    root.querySelector('[data-currency-symbol]').textContent = currency === 'JMD' ? 'J$' : 'US$';
    buttons.replaceChildren(...presets[currency].map(amount => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.amount = String(amount);
      button.textContent = formatAmount(amount * 100, currency).replace(/\.00$/, '');
      button.setAttribute('aria-pressed', 'false');
      button.addEventListener('click', () => { input.value = String(amount); refreshSummary(); });
      return button;
    }));
    refreshSummary();
  }
  root.querySelectorAll('input[name="giving-fund"]').forEach(radio => radio.addEventListener('change', () => {
    if (radio.checked) { fundId = radio.value; refreshSummary(); }
  }));
  root.querySelectorAll('input[name="giving-currency"]').forEach(radio => radio.addEventListener('change', () => {
    if (radio.checked && radio.value !== currency && Object.hasOwn(presets, radio.value)) {
      currency = radio.value;
      input.value = '';
      renderPresets();
    }
  }));
  input.addEventListener('input', refreshSummary);
  root.querySelector('[data-copy-giving]').addEventListener('click', async () => {
    const status = root.querySelector('[data-copy-status]');
    try {
      await navigator.clipboard.writeText(givingUrl);
      status.textContent = 'Giving link copied.';
    } catch {
      status.textContent = givingUrl;
    }
  });
  renderPresets();
})();
