# Shared staff email

`/staff-email/` is a shared mailbox for `info@cog7dayshootershill.org`.
It uses the Resend Inbox API through a server-side Vercel function. No account-wide
API credential or email content is included in static assets. The server fixes the
inbox ID and never accepts another mailbox from the browser.

## Activation

Set these **Production-only sensitive environment variables** in Vercel and redeploy:

- `RESEND_API_KEY`: a Resend credential that can read Inbox API resources. A
  sending-only key will not work. Do not paste the credential into chat or GitHub.
- `STAFF_MAIL_PASSWORD_HASH`: SHA-256 hex digest of the generated random shared
  password below. This is specifically a high-entropy access password, not a
  human-chosen password. Do not substitute a short memorable password.
- `STAFF_MAIL_SESSION_SECRET`: independent random 32-byte base64url secret.

Run this on the administrator's own trusted machine, then store the password in
the church password manager and share it privately with the pastor and secretary:

```sh
node -e 'const c=require("node:crypto");const p=c.randomBytes(32).toString("base64url");console.log("Shared password:",p);console.log("STAFF_MAIL_PASSWORD_HASH:",c.createHash("sha256").update(p).digest("hex"));console.log("STAFF_MAIL_SESSION_SECRET:",c.randomBytes(32).toString("base64url"))'
```

The page fails closed with a setup message until all three values are present.
Use the production custom domain; login intentionally rejects other origins.
Do not configure live mailbox credentials for preview deployments.

## Receiving mail

At inspection, Resend's domain status was partially_failed and the receiving MX
record was pending. ImprovMX remains the current incoming route. No DNS or
forwarding changes are included in this code change. Existing Gmail mail is not
imported by this reader. Restore a supported receiving path into the existing
Resend info inbox before describing this as the current church inbox. Preserve
Gmail delivery if changing forwarding, and test an externally sent message end to
end once configured. Do not add a competing MX record as a way to copy emails.

## Security and limits

- Secure, HttpOnly, SameSite=Strict cookies; sessions expire after one hour.
- Origin validation for writes; signed per-session CSRF token for logout.
- Server validates session and fixes mailbox scope before calling Resend.
- Credentials and mail responses are never logged or cached.
- Email HTML is parsed in an inert template and rendered as plain text. Scripts,
  embedded content and tracking images are never inserted into the live page.
- Random shared password provides 256 bits of entropy. Login throttling is an
  additional per-instance measure, not a distributed rate limiter. Add Vercel
  Firewall rate limiting for `/api/staff-mail/` as defence in depth.
- Shared credentials provide no individual staff audit trail. Move to individual
  accounts when additional staff or mailbox-specific permissions are required.
- Logout clears the current browser's cookie; rotate the password hash or session
  secret and redeploy to invalidate all sessions, including any copied tokens.
- This version reads Inbox, Sent, Archive, Spam and Trash with pagination. It
  supports plain-text composing, replies, Cc/Bcc and a signed latest-send delivery receipt. It displays attachment names, but does not download or upload attachments, delete, or mark mail as read. Delivery receipts are session-local and may be unavailable for Inbox API identifiers. Do not describe accepted messages as delivered.

## Validation

Run `node --test tests/staff-mail.test.cjs`. After secure setup, test login,
incorrect-password rejection, mailbox pagination, a real delivered message,
mobile layout, sign-out and anonymous denial in production.

## Outbound verification

Before production use, verify the sending DNS records in Resend. Use the fixed shared inbox; never substitute a generic Emails API send because that will not appear in the inbox Sent folder. Test an explicitly approved message and verify its actual receipt. The portal retains the same idempotency key when retrying unchanged content. The latest delivery receipt is not a durable delivery history. Live credentials must never be configured for preview deployments.
