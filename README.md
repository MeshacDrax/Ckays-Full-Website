# Ckays Coffee House & Restaurant

## Run locally

Use Node 24 and npm. Run `npm ci`, then `npm run dev`. The site runs on port 5173 and proxies API requests to Express on port 3001. Local development uses dev.sqlite unless MYSQL_URL is exported. Keep development servers private. The frontend and server both need restarting after server changes.

To provision a staff account, run these commands from a private Bash terminal with the intended database selected. Use a unique password of 14–72 ASCII characters. No account or password ships with the app.

```bash
read -rp 'Admin email > ' ADMIN_EMAIL
read -rsp 'Admin password > ' ADMIN_PASSWORD
export ADMIN_EMAIL ADMIN_PASSWORD
npm run admin
unset ADMIN_EMAIL ADMIN_PASSWORD
```

Open /admin to sign in. Each provision creates a new account and requires a unique email. Staff sessions expire in four hours. Removing the account's admins row revokes access.

For an explicitly provisioned test account, run `npm run admin:test`. It creates or resets:

- Email: `test@ckays.local`
- Password: `Ckays-Test!2026`

The test credentials are public and must only be used on isolated development or staging environments. After signing in, open **Password** in the dashboard to replace the test password. Custom test credentials can be set with `TEST_ADMIN_EMAIL` and `TEST_ADMIN_PASSWORD` before running `npm run admin:test`.

## Verification

`npm run build` type-checks and creates dist plus the sitemap and robots file. `npm test` builds, runs an isolated in-memory SQLite database and opens headless Chromium. Set CHROME to the Chromium executable if it differs from /usr/bin/chromium. The test uses temporary records and skips SMTP. It checks mobile overflow, permission enforcement, a price change, persisted cart, delivery checkout, status updates and an inquiry.

## Vercel deployment

1. Provision a private MySQL 8 database with utf8mb4, TLS and backups. Export MYSQL_URL using the mysql2 connection URI supplied by the provider, with URL-encoded credentials and TLS enabled. Use a pooled endpoint suitable for serverless functions. The account needs CREATE plus SELECT, INSERT, UPDATE and DELETE. Run the admin provisioning step once against this empty database before serving traffic. db.ts creates all twelve tables, foreign keys and seed records. Later schema changes need explicit migrations.
2. Import this directory into Vercel as a Vite project with Node 24, build command npm run build and output dist. Keep api/index.ts and vercel.json in the project. Never publish just dist. Set MYSQL_URL and a random SESSION_SECRET of at least 32 characters in server environment variables. Set SITE_URL to the canonical HTTPS origin for metadata. Use separate preview and production databases. Keep ADMIN_PASSWORD out of Vercel. No secrets should have a VITE_ prefix.
3. Configure CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET for signed production uploads. Alternatively supply HTTPS image URLs. Local uploads default to embedded images. Use JPEG, PNG or WebP below 1.45 MB. Removing a gallery listing leaves the remote asset intact. Set SMTP_URL, MAIL_FROM and NOTIFY_EMAIL for staff notifications. Delivery failures are logged and the dashboard retains the record.
4. Set prices, availability, opening time, promotion, contact information, Glovo store URL and Google review URL in the dashboard. Replace illustrative generated food images with approved photography and add venue and dining photos. Publish only verified review excerpts with permission. The supplied Google summary is static. Confirm the Maps pin and WhatsApp number on real devices.
5. Test a staging order, contacts, sign-in, status updates, uploads and notification receipt before going live. Configure platform-level rate limits on login and order endpoints since Express counters are per instance. Restrict staff access and define retention and privacy procedures for customer contact details.

### GitHub Pages with an API backend

GitHub Pages is static and cannot run the Express/MySQL API or staff sessions. For public Pages viewing only, that is expected. To make `/admin` and online features work, deploy the full app to a backend-capable host (Vercel is configured for this repository), provision the staff account against that database, and set these backend environment variables:

- `PAGES_ORIGIN=https://meshacdrax.github.io`
- `CORS_ORIGINS=https://meshacdrax.github.io` (optional; `PAGES_ORIGIN` is sufficient)

Add the HTTPS API origin (for example `https://your-project.vercel.app`) as the GitHub repository Actions secret `PAGES_API_URL`, without a trailing slash. The Pages workflow embeds it as `VITE_API_URL`. The backend and Pages host must both use HTTPS for cross-site admin cookies. Use the full Vercel deployment URL for normal same-origin admin operation instead; GitHub Pages is a separate public presentation host.

## Ordering policy

An unknown price leaves the whole order total unconfirmed. Staff must call to confirm missing prices and delivery fees. Sales count completed orders with known totals and exclude delivery fees. M-Pesa and cash are handled at handover. No Daraja charge, payment reconciliation or driver dispatch is performed. WhatsApp opens a draft that the customer sends. A WhatsApp-only draft does not create a database order. Customers can share a stored order number from the confirmation screen. The receipt is a snapshot in the current browser tab.
