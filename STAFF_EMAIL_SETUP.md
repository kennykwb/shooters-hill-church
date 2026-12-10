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

Resend is the intended sole mail provider. In Namecheap Advanced DNS, use Custom MX and replace all ImprovMX root MX entries with @ MX receive.forge.rmta.net (priority 9). Remove only the ImprovMX SPF include from the root TXT record; preserve other legitimate senders, existing DKIM, DMARC and website DNS. Add send MX feedback-smtp.us-east-1.amazonses.com (priority 10) and send TXT v=spf1 include:amazonses.com ~all. Verify sending and receiving in Resend and test a real incoming message before removing the domain and cancelling any paid ImprovMX service. Existing Gmail history is not imported. No DNS changes were performed by this commit.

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

## Multi-account sign-in

The portal supports info, pastor and admin accounts. Info keeps its existing production password. Pastor and admin use a shared temporary verifier only until a private one-time activation code and a strong new password are submitted. The new verifier is stored in a private Vercel Blob using a create-only write; there is no fallback to the temporary credential after successful creation. Keep STAFF_MAIL_TEMP_PASSWORD_HASH, STAFF_MAIL_ACTIVATION_PASTOR and STAFF_MAIL_ACTIVATION_ADMIN as production secrets. The activation variables contain SHA-256 hashes of independent high-entropy codes. Never commit codes or passwords. Password changes after initial enrollment and account recovery require an administrator-managed recovery procedure; no public reset is enabled. Blob storage failures deny access to affected accounts without affecting info. The login throttle is per-instance; configure a distributed firewall rate limit for this public endpoint. Verify each account and mailbox isolation before relying on it.
