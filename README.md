# Southern Communities Council website

The new sccnsw.org.au: a Next.js site with a 3D home page and a built-in admin
(Payload CMS) where admins and assigned editors change pages, gallery albums,
events, news and board members.

## What's inside

| Part | Where |
| --- | --- |
| Public site (same addresses as the old WordPress site) | `src/app/(frontend)` |
| Admin at `/admin` | `src/app/(payload)` |
| Content types and who can edit them | `src/collections`, `src/access` |
| Page building blocks (banner, cards, lists, forms…) | `src/blocks`, `src/components/RenderBlocks.tsx` |
| 3D home banner (plain WebGL; artwork cut from the logo in `public/hero`) | `src/components/Hero3D.tsx` |
| Colours, type and layout | `src/app/(frontend)/styles.css` |
| Business cards for board members (`/admin/business-cards`, admins only) | `src/lib/businessCard.ts`, `src/components/admin/BusinessCards` |
| Forms: membership, contact, donation receipts | `src/components/Forms.tsx`, `src/app/(frontend)/actions.ts` |
| Content copied from the old site | `src/seed` |

### Pages and addresses

`/`, `/about-us`, `/board-members`, `/our-gallery` (+ `/our-gallery/<album>`),
`/what-we-do`, `/membership`, `/donate`, `/volunteer`, `/event` (+ `/event/<event>`),
`/news`, `/contact-us`, `/privacy-policy`. News posts live at `/<post-address>`,
as they did on WordPress. Any new page an admin adds appears at `/<its-address>`.

### Who can edit what

- **Admin**: everything, including users and Site settings (menu, contact details, bank details, footer).
- **Editor**: only the pages listed in *Pages this person can edit*, plus any sections ticked in
  *Sections this person can manage* (gallery, events, news, board members, form submissions).
  Editors can't add or delete pages or change their own permissions.

Pages, events and news have drafts: *Save draft* keeps changes private, *Publish changes* puts them live.
The eye button on a page previews the draft on the real site.

## Run it locally

```bash
docker compose up -d          # Postgres on port 5432 (or use your own)
cp .env.example .env          # then fill in PAYLOAD_SECRET and the SEED_ADMIN_* values
npm install
npm run seed                  # copies the old site's content and creates the first admin
npm run dev                   # http://localhost:3000 and http://localhost:3000/admin
```

After changing a collection or block: `npm run generate:types`, `npm run generate:importmap`
and `npx payload migrate:create <name>` to add a database migration.

## Deploy on Vercel

1. Import this repository as a new Vercel project (framework: Next.js).
2. Add a Postgres database (Neon from the Vercel Marketplace) and a Blob store to the project.
   They set `DATABASE_URL` (or `SCC_WEBSITE_DB_DATABASE_URL` with the store prefix) and `BLOB_READ_WRITE_TOKEN`.
   Also create a second Blob store with **private** access for payment receipts. Connect it with a read-write token
   and make sure the variable is called `RECEIPTS_BLOB_READ_WRITE_TOKEN`. Until it exists, the forms refuse receipt files.
3. Add `PAYLOAD_SECRET` (a long random string) and `NEXT_PUBLIC_SERVER_URL` (the site's address).
4. Deploy. The `vercel-build` script runs the database migrations, loads the old site's content
   if the database has no pages yet, then builds the site.
5. Open `/admin` on the new site. The first account created there becomes the admin.

### Moving older receipts

With both Blob tokens and `DATABASE_URL` set: `npm run receipts:move` counts, `npm run receipts:move -- --copy` copies.
Then deploy, check that receipts open in the admin, and finish with `npm run receipts:move -- --delete-public`.

## Still to do

- Facebook and Instagram sync into the gallery (albums already have `source`, `externalId` and `externalUrl` fields for it).
- Email notifications for form submissions: add a Payload email adapter (for example Resend) and set
  *Send new form submissions to* in Site settings. Until then, submissions are saved in the admin only.
