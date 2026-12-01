# The Joshua Family Gift Draw

A small private app for a family's end-of-year gift exchange. Members sign in with a PIN, fold and
shuffle the slips, and draw one name. On gift day everyone finds out who drew them.

TanStack Start (Node), MongoDB, optional Cloudflare R2 for photos.

## Local development

```bash
npm install
docker run -d -p 127.0.0.1:27018:27017 -v joshua-gift-mongo:/data/db --name joshua-gift-mongo mongo:8
cp .env.example .env      # fill in; `npm run hash-password` makes the admin hash
npm run seed:dev          # adds the family, PIN 1234 each (refuses in production)
npm run dev               # APP_URL must match the address you open
```

| Command            | What it does                                                 |
| ------------------ | ------------------------------------------------------------ |
| `npm test`         | Unit tests                                                   |
| `npm run test:all` | Unit and integration tests (needs Docker)                    |
| `npm run test:e2e` | Build, then Playwright on a throwaway MongoDB (needs Docker) |
| `npm run icons`    | Regenerate favicons and app icons from `assets/icon.svg`     |

## Deploying (Coolify)

Build with the `Dockerfile`; the container listens on port **3000** and has a health check on
`/api/health`. Run **one instance only**: sign-in rate limits are kept in memory.

Environment variables (the server refuses to start if a required one is missing or malformed):

| Variable              | Notes                                                                |
| --------------------- | -------------------------------------------------------------------- |
| `APP_URL`             | The public `https://` address, exactly. Other origins get 403.       |
| `MONGODB_URI`         | A database user limited to this app's database                       |
| `MONGODB_DB`          | Defaults to `joshua-gift-draw`                                       |
| `SESSION_SECRET`      | 32+ characters: `openssl rand -base64 48`                            |
| `ADMIN_EMAIL`         |                                                                      |
| `ADMIN_PASSWORD_HASH` | `npm run hash-password`. Use a new password, not the local test one. |
| `R2_*`                | All five or none; see `.env.example`                                 |

Client IPs (used for rate limits) are read from `X-Forwarded-For`, so keep the app behind the proxy
and don't publish the container port directly.

## Privacy on shared phones

Sign-in lasts about two months, but a match is never part of the page. It stays folded until the
member opens it, and the server only hands it over (or lets them draw) within 5 minutes of their
PIN being typed. It folds again when the tab is hidden.

## Running the draw

1. In `/admin`, add each member with a photo and their own PIN, then set the gift day.
2. Do a dry run: open the draw, try it with one member, then **Start over**.
3. Open the draw for real, then share the link and send each person their PIN **privately**.
4. The reveal opens by itself on gift day.

Chat apps cache share previews. If you change the gift day, the new picture appears for links
shared after the change.
