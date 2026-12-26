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

Neon gives the function its `DATABASE_URL`, so there are no secrets to set. After changing `schema.sql`, run the same change on the database first.

## How the encryption works

- The master password goes through PBKDF2 (SHA-256, 600,000 rounds) and HKDF to make two keys. One is sent as proof when signing in, and the server stores a scrypt hash of it. The other never leaves the device.
- A random 256-bit vault key encrypts each item with AES-256-GCM. The server stores that key only in wrapped form, once under the master password and once under the recovery code.
- Share links carry their own key after the `#`, which browsers do not send.

The code is in `client/src/lib/crypto.ts`.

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
