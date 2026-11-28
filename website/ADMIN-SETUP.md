# MortalShade Admin Panel Setup

The private dashboard is at `/admin.html`. It is restricted server-side to Discord user ID `1227425503384698967`; the browser UI is not the security boundary.

## Before first use

1. Confirm the Cloudflare Pages project is connected to this repository's `main` branch and its project root is `website` with build output `.`.
2. In Cloudflare Pages, bind the D1 database as `DB`. The database name and ID should match `website/wrangler.toml`.
3. If Discord login tables have not been created, apply `migrations/0001_discord_auth.sql` to that D1 database.
4. Apply `migrations/0002_admin_content.sql` to the same D1 database.
5. Ensure the existing Discord OAuth environment variables and secret are configured as described in `DISCORD-AUTH-SETUP.md`.
6. Deploy the latest `main` branch.

## Sign in

1. Open the public website and press **PLAYER LOGIN**.
2. Choose **Continue with Discord** and sign in to the Discord account whose ID is allow-listed.
3. Open `/admin.html` on the same website domain.

The panel checks the authenticated Discord ID on the server for every admin API request. Other signed-in accounts receive HTTP 403.

## What this first version manages

- Store product catalogue: names, server, category, coin amount, INR price, descriptions, artwork paths and optional product flags.
- Changes are stored in D1 and the public store reads the saved catalogue from `/api/site-config`.

This first version does not yet edit homepage layout/text, FAQ entries, policy pages, payment settings, or game-server delivery. Those require their own safe editing controls and validation; the admin panel does not make payments or Minecraft delivery live.

## Safety

Never put Discord OAuth client secrets, PayPal secrets, or server delivery tokens in this panel or in browser JavaScript. Keep those in Cloudflare secrets.