# Banana Cosmetics
Run `node preview.cjs` to generate the offline demo and open `Banana Preview.html` in Chrome. Rebuild it after changing public files. After installing dependencies, run `node catalog-check.cjs` and `node flow-check.cjs` for Chrome checks and `node dispatch-test.mjs` for simulated payment and mail checks.

For the server use Node 24, npm ci and npm start from this folder. Bind a public HTTPS reverse proxy to 127.0.0.1:4173. Persist orders.sqlite privately with restricted access. Never serve the project root. Set environment variables in your hosting secrets manager. Restart after configuration.

- PRICE_INR is the final tax and shipping inclusive unit price. India only, maximum ten.
- KEY_ID and KEY_SECRET belong to the merchant Razorpay account. Confirm settlement bank and onboarding in Razorpay.
- Configure payment_link.paid at https://YOUR-DOMAIN/hook with WEBHOOK_SECRET.
- SMTP_HOST, SMTP_USER, SMTP_PASS use TLS port 465. FROM is the verified sender. HUB_EMAIL selects one dispatch hub.
- ENABLE_PAYMENTS=yes enables hosted payment links once all settings exist. Use test keys and a controlled inbox first. Confirm dispatch and settlement before launch.
- Mail retries every minute. Hub should deduplicate by order ID in case of a crash after SMTP acceptance. Reconcile pending orders against Razorpay. Configure retention for personal data and rate limits at the proxy.
- Before publication add approved policies, business and GST details, pack size, ingredients and price. Verify brand copy and imagery. Checkout currently handles only Spiral Moisturizer. Add server-side SKU pricing and inventory before enabling new lines.
