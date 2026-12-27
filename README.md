# PassVault

Passwords, passes, documents and transactions in one vault. Everything is encrypted in the browser before it is saved.

```
client/   React, TypeScript, Vite, Tailwind, GSAP. Hosted on Vercel.
server/   Hono API and Postgres schema. Hosted on Neon Functions, next to the database.
vercel.json   Builds client/ and forwards /api/* to the server.
```

## Run it locally

You need Node 22 or later and a Postgres database.

```sh
cd server
npm install
createdb passvault && psql passvault -f schema.sql
DATABASE_URL=postgres://localhost/passvault npm run dev     # API on :5000

cd ../client
npm install
npm run dev                                                 # site on :5173
```

Tests: `npm test` in either folder. The server tests need `DATABASE_URL` to point at an empty database with `schema.sql` applied.

## Deploy

**Website:** pushing to `main` deploys it through Vercel.

**API:** deploy after changing anything in `server/src`:

```sh
npx neon login
npx neon functions deploy api --src server/src/index.js --project-id hidden-shape-25700966
```

The first version was put live with a small starter that loads `server/release/api.mjs` from one fixed commit and checks its SHA-256 before running it. The command above replaces that with the full package, and `server/release` can then be deleted.

Neon gives the function its `DATABASE_URL`, so there are no secrets to set for the core app. `schema.sql` can be run again safely; run it on the database before deploying an API that needs it.

**Reminders:** a Neon trigger named `reminders` calls `POST /api/cron/reminders` at 31 minutes past every hour.

**Email alerts (optional):** they stay hidden until a mail service is set up. Make a free [Brevo](https://www.brevo.com) account, verify a sender address, create an API key, then:

```sh
npx neon functions deploy api --src server/src/index.js --project-id hidden-shape-25700966 \
  --env BREVO_API_KEY=your-key --env MAIL_FROM=the-verified-address
```

Phone and desktop notifications need no account or key. The server makes its own push keys the first time.

## How the encryption works

- The master password goes through PBKDF2 (SHA-256, 600,000 rounds) and HKDF to make two keys. One is sent as proof when signing in, and the server stores a scrypt hash of it. The other never leaves the device.
- A random 256-bit vault key encrypts each item with AES-256-GCM. The server stores that key only in wrapped form, once under the master password and once under the recovery code.
- Share links carry their own key after the `#`, which browsers do not send.

The code is in `client/src/lib/crypto.ts`.

## How the live parts work

- **Sync:** each open vault holds a server-sent events stream (`server/src/live.js`). The server checks a counter once a second while someone is connected, and the app fetches what changed. If the stream is blocked, the app checks once a minute.
- **Linking by QR code:** the code holds a one-time secret that locks the vault key. The server passes on the locked key only after the first device approves. See `/account/pair` in `server/src/app.js`.
- **Notifications:** Web Push, handled by `client/src/sw.ts`. They never name an item, because the server can't read names.
- **Scanner:** `/scan` reads QR, Aztec, PDF417, Data Matrix and common barcodes on the device with ZXing, and `client/src/lib/scan.ts` explains what each one does.
- **Offline:** the encrypted vault is kept in IndexedDB and opens with the master password.

## Design

- `client/src/icons.tsx` holds the whole icon set: tiles with keyhole eyes, and the small control marks.
- `client/public/art` holds the artwork. It was modelled and rendered for this project, so there is nothing to license.
- `client/src/site/Motion.tsx` holds the parallax stage, torn edges and pen marks. Everything respects the reduced motion setting.

## Contact messages

The contact form saves to the `contact_messages` table. Read them in the Neon SQL editor:

```sql
select * from contact_messages order by id desc;
```

## License

MIT
