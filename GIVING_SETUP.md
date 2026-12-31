# Shooters Hill online giving — pre-launch

The public Giving page is available at /giving/. It is an interactive preview, not a live donation service.

## What is ready
- Six contribution categories, JMD and USD selections, preset and custom amounts with cent-accurate previews.
- Shared navigation and footer, Watch Live entry point, permanent share URL and downloadable QR code.
- A deliberately disabled checkout button. There is no payment form, payment API, donor database, simulated receipt or card capture. Selections stay in the browser's temporary page state.
- Provider-independent amount parsing and unit tests: `node --test tests/giving.test.cjs`.

## Before activating
1. Church leadership approves the categories, intended account holder, payment provider, fees (including settlement, refunds, chargebacks, currency and any recurring charges), privacy/refund policies and designated finance officers. The merchant account and settlement bank account should belong to the authorised church entity, not a personal account.
2. Verify merchant approval, test/sandbox credentials and the provider's official hosted-checkout and signed-notification documentation. Confirm which contribution categories/currencies, international cards and recurring gifts are approved. Do not publish unsupported methods.
3. Implement a server-side checkout endpoint that accepts only an allowlisted fund, supported currency and integer amount in minor units within provider/church-approved limits. Use fixed server-side return URLs and provider URLs; never trust client totals or redirect destinations. Keep secrets in Vercel server environment variables and use an allowlisted hosted checkout; never handle card numbers/CVV on the church site.
4. Add a durable transaction store with unique payment references and idempotent processing. Verify provider signatures and server-side transaction status, currency and amount before marking anything paid. Handle pending, failed, duplicate, reversed and refunded transactions. Rate-limit checkout requests and do not log donor or payment secrets.
5. Only once the provider is tested end-to-end, add the minimum donor data needed for approved receipts, a privacy policy, contribution policies, and staff-only reports (separate finance roles, MFA/access controls, audit logs). Do not store card data. Account reconciliation should show gross contributions, processor fees, net settlement and currency. Keep personal data private; define retention and deletion processes.
6. Publish a change enabling checkout only after leadership sign-off and successful test transactions, receipt and reconciliation tests. Update the status text, method list and help content then. Never enable payment with only a frontend switch.

The QR code opens the public Giving page, not a payment link. It will continue working when the service is activated. Do not solicit card payments with it while online giving is disabled.
