<div align="center">
  <img src="docs/images/logo.svg" alt="PassVault logo" width="96" height="96">
  <h1>PassVault</h1>
  <p><strong>Every pass. One lock.</strong><br>Passwords, tickets, memberships and documents in one vault, encrypted on your device before they are saved.</p>
  <p>
    <img alt="Node.js 22 or later" src="https://img.shields.io/badge/Node.js-22%2B-100E0D">
    <img alt="React 18" src="https://img.shields.io/badge/React-18-100E0D">
    <img alt="PostgreSQL" src="https://img.shields.io/badge/PostgreSQL-Neon-100E0D">
    <img alt="Installable web app" src="https://img.shields.io/badge/PWA-installable-100E0D">
    <a href="https://github.com/Vineetsahoo/Passvault/actions/workflows/test.yml"><img alt="Tests" src="https://github.com/Vineetsahoo/Passvault/actions/workflows/test.yml/badge.svg"></a>
    <a href="LICENSE.md"><img alt="MIT licence" src="https://img.shields.io/badge/licence-MIT-C4121A"></a>
  </p>
  <p>
    <a href="https://passvault-liard.vercel.app">Live site</a> |
    <a href="#features">Features</a> |
    <a href="#run-it-on-your-computer">Run it</a> |
    <a href="#put-it-online">Put it online</a> |
    <a href="SECURITY.md">Security</a>
  </p>
</div>

![The front page: "Every pass. One lock." over a red sun, a steel padlock and a mountain, with ticket ribbons crossing below](docs/images/landing.webp)

## Why PassVault

Tickets live in email, membership cards in a drawer, and passwords in a browser, a notes app and someone's memory. PassVault keeps them together without handing them to anyone:

- Your browser locks everything before it is sent. The server stores it and has no key.
- Scan a card once, and the same code is on your phone at the gate, even with no signal.
- Give anything a date, and you hear about it before it runs out.

## Screenshots

These show the real app, filled with sample data.

| Home | Passes |
|---|---|
| ![Home, with counts of passwords, passes and documents](docs/images/home.webp) | ![Passes as tickets, each with its own QR code or barcode](docs/images/passes.webp) |
| **Link a phone** | **Feature posters** |
| ![A one-time QR code that opens the vault on another device](docs/images/link.webp) | ![Posters for each feature on a strip that bends](docs/images/features.webp) |

<p align="center">
  <img src="docs/images/phone-home.webp" alt="Home on a phone" width="30%">
  <img src="docs/images/phone-passes.webp" alt="Passes on a phone" width="30%">
  <img src="docs/images/phone-scan.webp" alt="The scanner reading a barcode on a phone" width="30%">
</p>

## Features

| Area | What you get |
|---|---|
| **Passwords** | Generator, categories, stored two-step codes, earlier passwords, import and export as CSV |
| **Passes** | Tickets, memberships and loyalty cards with their real code: QR, Aztec, PDF417, Data Matrix or barcode |
| **Documents** | Photos and PDFs up to 2 MB, with expiry dates |
| **Scanner** | Reads any code without an account: Wi-Fi, contacts, UPI, links, boarding passes. Says what a code does before it opens, and makes new ones |
| **Every device** | Link a phone by QR code, changes appear in about a second, sign out any device from another |
| **Alerts** | Phone and desktop notifications for expiry dates, sign-ins and opened links |
| **Sharing** | Links that close after a number of openings or a set time |
| **Safety net** | Encrypted backups, undo delete, a recovery code, a check for weak, reused and leaked passwords |
| **Installable** | Its own icon and window, opens offline, accepts pictures from your phone's share menu |

## Built with

| Part | Tools |
|---|---|
| Screens | React 18, TypeScript, Vite, Tailwind CSS, GSAP, OGL |
| Codes | ZXing (reading), bwip-js and qrcode.react (drawing) |
| Server | Node.js, Hono, Web Push |
| Database | PostgreSQL |
| Encryption | Web Crypto: PBKDF2, HKDF, AES-256-GCM |
| Tests | Node's test runner, on every push |

```mermaid
flowchart LR
  B[Browser: locks and unlocks] -->|pages| V[Vercel]
  B -->|"/api, already encrypted"| V
  V -->|"/api"| F[Neon Function: Hono API]
  F -->|live updates| B
  F --> N[(Neon: PostgreSQL)]
  T[Hourly trigger] --> F
  F -.->|reminders| P[Google, Apple, Mozilla or Microsoft push]
  P -.-> B
```

## Run it on your computer

You need [Node.js 22](https://nodejs.org) or later and a PostgreSQL database.

```sh
cd server
npm install
createdb passvault && psql passvault -f schema.sql
DATABASE_URL=postgres://localhost/passvault npm run dev     # API on port 5000

# in a second terminal
cd client
npm install
npm run dev                                                 # open http://localhost:5173
```

The camera, notifications and installing need an https address, or `localhost`.

## Settings

The core app needs only the first one. Online, Neon fills it in by itself.

| Setting | Needed | What it is |
|---|---|---|
| `DATABASE_URL` | Yes | Your PostgreSQL database |
| `APP_URL` | On your own address | The address people open, used in notifications and emails |
| `BREVO_API_KEY`, `MAIL_FROM` | No | Turns on email alerts. They stay hidden without it |

## Put it online

The pages run on Vercel. The API and the database run on Neon.

1. **Neon:** create a project, run `server/schema.sql` in its SQL editor, then deploy the API:

   ```sh
   npx neon login
   npx neon functions deploy api --src server/src/index.js --project-id your-project-id
   ```

2. **Vercel:** import this repository and leave the root directory empty. In [`vercel.json`](vercel.json), change the `/api` address to your function's address.
3. **Reminders:** in Neon, add a schedule trigger for the `api` function with the path `/api/cron/reminders` and the schedule `31 * * * *`.
4. **Email alerts, if you want them:** make a free [Brevo](https://www.brevo.com) account, verify a sender address, create an API key, and deploy again with `--env BREVO_API_KEY=your-key --env MAIL_FROM=the-verified-address`.

After that, pushing to `main` updates the pages. The API is updated with the deploy command. `schema.sql` can be run again safely.

The live API started from a small loader that runs `server/release/api.mjs` from one fixed commit after checking its SHA-256. The deploy command replaces it, and `server/release` can then be deleted.

**What the free plan means:** the database sleeps when nobody is using it. An open vault keeps it awake, which uses up the monthly hours.

**Before other people use it**, have someone qualified read `/terms`, `/privacy` and `/cookies`. They describe what this code does, but they aren't legal advice. PassVault has not had an outside security audit.

## Tests

```sh
cd client && npm test      # encryption, scanning, reminders
cd server && npm test      # the API. DATABASE_URL must point at an empty database with schema.sql applied
```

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

## Where things are

| Folder | What's in it |
|---|---|
| `client/src/app` | The vault: passwords, passes, documents, sharing, alerts, backups, devices, settings |
| `client/src/pages`, `client/src/site` | The website, its motion and its components |
| `client/src/lib` | Encryption, syncing, scanning, reminders |
| `client/src/icons.tsx` | The icon family with keyhole eyes |
| `client/public/art` | Artwork modelled and rendered for this project |
| `client/src/vendor/reactbits` | Two components from React Bits, with their licence |
| `server/src` | The API: accounts, items, live updates, notifications |
| `docs/images` | The images on this page |

Messages from the contact page are saved in the `contact_messages` table: `select * from contact_messages order by id desc;`

## Licence

[MIT](LICENSE.md). The two React Bits components keep [their own licence](client/src/vendor/reactbits/LICENSE.md).
