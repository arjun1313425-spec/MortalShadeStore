# MortalShade Admin Panel

The private dashboard is at `/admin.html`. Server-side access is restricted to Discord user ID `1227425503384698967`.

## Required setup

1. Cloudflare Pages must deploy this repository's `main` branch with project root `website` and build output `.`.
2. Bind the correct D1 database to the Pages project as `DB`.
3. Apply `migrations/0001_discord_auth.sql` if Discord auth tables are not already present.
4. Apply `migrations/0002_admin_content.sql` to the same database. It creates the `site_content` table used for products and site settings.
5. Apply `migrations/0003_player_suggestions.sql` to the same database. It creates the player suggestion submission table.
6. Configure the Discord OAuth variables and secret from `DISCORD-AUTH-SETUP.md`.
7. Deploy the latest `main` branch.

## Sign in

1. Open the website and choose **PLAYER LOGIN**.
2. Sign in using the Discord account with the allow-listed ID.
3. Open `/admin.html` on the same website domain.

Every admin API request checks the authenticated Discord ID on the server. Other signed-in accounts receive HTTP 403.

## What the dashboard can edit

- Homepage hero heading, intro, button label/link, server address, Bedrock port and small note.
- Main logo and homepage hero logo image URLs.
- Game-mode titles, descriptions, taglines and image URLs for Survival, LifeSteal, BedWars, PvP and Mini-Games.
- Recent Buyers and Quick Questions headings/intros, plus the four FAQ questions and answers.
- Store page heading, Discord invite and footer text.
- Add up to 12 custom homepage sections with heading, paragraph, optional image and optional button.
- Store product catalogue: product IDs, names, server, category, prices, coin amounts, descriptions, artwork paths and optional product flags. Use the Product artwork uploader to upload an image, then copy its generated `/media/...` path into the product `art` field.

Changes are stored in D1 and served by `/api/site-config`. Public pages load them on refresh. The editor accepts public HTTPS image URLs, existing site paths such as `./assets/server-logo.png`, or direct uploads. Uploads support PNG, JPG, GIF, WebP and AVIF up to 8 MB. Uploaded image files are stored in Cloudflare R2 and served through `/media/<generated-file-name>`.

## Enable direct image uploads

1. In Cloudflare Dashboard, open **R2 Object Storage** and create a bucket named `mortalshade-media` (or choose another name).
2. Open **Workers & Pages → mortalshadestore → Settings → Bindings**.
3. Add an **R2 bucket** binding with the variable name `MEDIA` and select the bucket you created.
4. Save the binding and trigger a new Pages deployment from `main`.
5. Open `/admin.html`, choose an image in the Website editor and press **Upload image file**. For product artwork, use the uploader in the Store products tab and copy the generated `/media/...` path into the product `art` field.

No public R2 bucket or separate public bucket domain is required; the Pages Function serves uploaded objects from your website domain. Uploads are limited to 8 MB and support PNG, JPG, GIF, WebP and AVIF. SVG uploads are intentionally disabled.

## Current limitations
- This version edits supported content fields and adds custom homepage sections; it is not a full drag-and-drop CSS/layout builder.
- It does not activate PayPal checkout, payment processing, or automatic Minecraft delivery.
- Policy page content, every navigation label and advanced visual styling are not yet editable from this dashboard.

## Safety

Never put Discord OAuth client secrets, PayPal secrets, or server delivery tokens in this panel or browser JavaScript. Keep secrets in Cloudflare environment secrets.


## New community features

- **Staff page:** `staff.html` displays the supplied Owner, Co-Owner, CEO and Manager roster.
- **Events page:** `events.html` reads the event title, description, date/time and badge from the Website editor. Leave the date blank to show the no-event-announced state. Set an ISO date/time with timezone to activate the live countdown.
- **Rank comparison:** `rank-comparison.html` compares the current LifeSteal and Survival rank products directly from the store catalogue.
- **Player suggestions:** `suggestions.html` accepts player ideas and stores them as pending rows in D1. Apply migration 0003 before enabling submissions. Owners can review submissions in Admin → Player suggestions and mark each as approved, rejected or pending.

The event editor fields are under Website editor → Events and countdown. Example: `2026-12-20T18:00:00+05:45`.


## Public player suggestions board

Apply migrations in order to the same Cloudflare D1 database bound as `DB`:

1. `0001_discord_auth.sql`
2. `0002_admin_content.sql`
3. `0003_player_suggestions.sql`
4. `0004_suggestion_reactions.sql`

The public Suggestions page shows approved ideas. Visitors can submit new ideas for staff review and react to approved ideas with 👍, ❤️, or 🔥. Reactions use an anonymous, first-party browser cookie and are unique per browser, suggestion, and emoji; clearing cookies or switching browsers can create a new visitor identity. Public users cannot edit posts or add comments. Staff moderation remains in the admin panel.
