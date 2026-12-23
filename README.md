# homepage

Arian Šajina's homepage: a static [Astro](https://astro.build) site, served by Caddy on
[Railway](https://railway.com), with media (video, audio, images) on Cloudflare R2.

- **Landing**: four menu words that scramble between English, German, Italian and Croatian
  (Latin, Cyrillic, Glagolitic), over a looping video revealed by a stain spreading out
  from the island of Vis.
- **About**, **Works** (a diagonal timeline + one page per work), **Letters** (long-form
  essays), **Dances** (a grid of short videos that play full screen) and **Conversations**
  (a shelf of books, films, podcasts and pages, filterable by kind).
- A **music player** and a **"where to find me next"** ticker in the top-right corner. Both
  survive page navigation (Astro's client router + `transition:persist`), so the music keeps
  playing while visitors move around.

## Running locally

```bash
npm install
npm run dev          # http://localhost:4321
```

Media is read from `public/media/` when `PUBLIC_MEDIA_URL` is unset. That folder mirrors
the R2 bucket, and everything in it except its README is gitignored, so media is never
committed. Unzip the media bundle into it (or use `scripts/encode-media.sh`) to see the
video, photo and music locally. To use the real bucket instead:
`PUBLIC_MEDIA_URL=https://media.<your-domain> npm run dev`.

The stain tuner at <http://localhost:4321/dev/stain> exists only on the dev server.

```bash
npm run build        # static site in dist/
npm run preview      # serve dist/
npm run check        # type + content-schema check
npm test             # unit tests for the stain model
npm run test:smoke   # browser smoke test (needs Playwright + Chromium; see tests/smoke.cjs)
npm run format       # prettier
```

## Content

Everything is files in this repo:

| What                  | Where                                                                                                                     |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Works                 | `src/content/works/<slug>.md`: front matter (title, year, date, links, credits, shows, photos) + a short description      |
| Letters               | `src/content/letters/<slug>.md`: front matter (title, published, edited?, description?, cover?, closing?) + Markdown body |
| Dances                | `src/data/dances.yaml` (title, length, `video` + `poster` R2 keys; empty video = grey placeholder)                        |
| Conversations         | `src/data/conversations.yaml` (title, by, kind, note, optional `href` and `pics`; shelf order = file order)               |
| Music                 | `src/data/tracks.yaml` (play order; `src` = R2 key)                                                                       |
| Where to find me next | `src/data/upcoming.yaml` (empty list hides the button)                                                                    |
| CMS                   | `src/config/cms.yml` (the forms at `/admin/`; see [Editing with the CMS](#editing-with-the-cms))                          |
| About                 | `src/content/about.md`                                                                                                    |
| Landing words         | `src/config/landing.yaml`                                                                                                 |
| Feature flags         | Env vars (see `.env.example`): `FEATURE_TRACES=true` shows the Conversations page; unset or `false` hides it              |

Media fields hold an R2 **key** such as `dances/sprezzatura.mp4`, never a full URL;
`src/lib/media.ts` turns it into a URL.

Inside a letter, media goes in the Markdown as HTML, e.g.
`<figure class="wide"><img src="https://media.example.com/letters/x.jpg" alt="…"><figcaption>…</figcaption></figure>`
(`wide` reaches past the text column, `pair` puts two side by side).

Notes (in letters, works and the about text): write `[1]` in the text, and end it with a paragraph that says `Notes:`
followed by a numbered list (see `breaking-olympics.md`). Each `[n]` then links to its
note and shows it in a pop-up on hover, and each note links back. Without a `Notes:` list,
`[n]` stays plain text.

A letter's `cover` takes `type` (`image` or `video`), `src` (R2 key), `alt`, and optionally
`caption`. For an image, also give its pixel `width` and `height`, so the text doesn't
jump when it loads. An image cover is also the letter's picture in link previews, and a
work's first photo is that work's; every other page uses `share/arian.png` (the figure from
the site icon).

## Editing with the CMS

[Sveltia CMS](https://sveltiacms.app) runs at **`/admin/`** on the live site: a form for
every work, letter and list in the table above. Saving commits straight to `main`, so
Railway redeploys a minute later, just like a push. If a value breaks a content schema,
the Railway build fails and the live site stays as it was.

- **Media is not uploaded through the CMS.** Upload it to R2 first
  (`scripts/upload-media.sh`), then type its key into the field.
- Letters and work descriptions are edited as raw Markdown, so the `<figure>` HTML and the
  text are saved exactly as typed.
- The CMS rewrites a whole file when it saves: `src/data/*.yaml` lose their header
  comments, and flow-style lists in front matter become block style. The values don't
  change. (The output already matches Prettier.)
- The configuration is `src/config/cms.yml`. Its fields mirror `src/content.config.ts`:
  add a field to both.
- Locally, `npm run dev` and open <http://localhost:4321/admin/>, then **Work with Local
  Repository** (Chrome or Edge) and pick this folder. That edits your checkout directly;
  nothing is committed.

### One-time sign-in setup

GitHub sign-in goes through the [Sveltia CMS Authenticator](https://github.com/sveltia/sveltia-cms-auth),
a small Cloudflare Worker (free plan), with a GitHub App that can only reach this repo.

1. **Deploy the Worker**: open
   <https://deploy.workers.cloudflare.com/?url=https://github.com/sveltia/sveltia-cms-auth>
   and follow the steps, on the same Cloudflare account as R2. Note the Worker URL,
   `https://sveltia-cms-auth.<subdomain>.workers.dev`.
2. **Register a GitHub App**: open the
   [pre-filled form](https://github.com/settings/apps/new?name=Sveltia+CMS+Auth+for+homepage&url=https://github.com/sveltia/sveltia-cms-auth&webhook_active=false&contents=write&pull_requests=write).
   Set **Callback URL** to `<Worker URL>/callback` and leave the rest as filled in
   (Contents and Pull requests read & write, webhook off, only on this account). Create
   it, copy the **Client ID**, then **Generate a new client secret** and copy it.
3. **Install the app**: on the app's page → **Install App** → your account → **Only select
   repositories** → this repo.
4. **Configure the Worker**: Cloudflare → Workers → `sveltia-cms-auth` → Settings →
   Variables and secrets:
   - `GITHUB_CLIENT_ID` = the Client ID
   - `GITHUB_CLIENT_SECRET` = the client secret (type _Secret_)
   - `ALLOWED_DOMAINS` = your site's hostname, e.g. `example.com` (only pages on it can
     get a token)
5. **Point the site at it**: Railway → service → Variables → `CMS_AUTH_URL` = the Worker
   URL (no trailing slash). Redeploy.

Then open `https://<your-domain>/admin/` → **Sign In with GitHub**. Anyone with write
access to the repo can sign in. Until `CMS_AUTH_URL` is set, `/admin/` offers only
**Sign In Using Access Token** (a fine-grained GitHub token with Contents read & write on
this repo).

The CMS itself loads from unpkg at a pinned version (`src/pages/admin/index.astro`); to
upgrade, change the version and its `integrity` hash there (the command is in that file).

## Media on R2

1. **Encode** with `scripts/encode-media.sh` (needs ffmpeg). It writes into `public/media/`:
   ```bash
   scripts/encode-media.sh dance ~/Movies/solo.mov dances/solo     # solo.mp4 + solo-poster.jpg
   scripts/encode-media.sh audio ~/Music/track.wav music/track      # track.mp3
   scripts/encode-media.sh image ~/Pictures/me.heic about/arian     # arian.jpg
   scripts/encode-media.sh bg    background.webm landing/background # .webm + .mp4 loop
   scripts/encode-media.sh dither juga.mp4 landing/juga-coast 640:554:0:233 public/landing/coast-mask.png
   ```
   `dither` is for 1-bit dithered footage like the landing video (dots of 2x2 pixels). The
   crop keeps only what the landing frame shows: the frame's aspect ratio (the mask's,
   1490:1290) at `background.position` (40% down), in half-size pixels. The
   mask (optional) leaves white what the coastline hides anyway, so encode again if the mask
   changes. That example turns the 65 MB `landing/juga.mp4` into a 15 MB
   `landing/juga-coast.mp4` with every visible dot intact, plus `landing/juga-coast-still.png`,
   shown instead of the video to visitors who prefer reduced motion.
   Videos are H.264 MP4 with "faststart", so playback starts immediately; R2 serves byte
   ranges, so seeking works.
2. **Reference** the key in content (`video: dances/solo.mp4`, `poster: dances/solo-poster.jpg`).
3. **Upload** `public/media/` to the bucket (only new/changed files are sent), with the AWS
   CLI and an R2 API token:

   ```bash
   export R2_ACCOUNT_ID=… R2_BUCKET=… AWS_ACCESS_KEY_ID=… AWS_SECRET_ACCESS_KEY=…
   scripts/upload-media.sh
   ```

   Uploads are cached for a day, so a file replaced under the same key can show its old
   version until then. To show it at once, use a new key. (Files uploaded before this rule
   carry a one-year cache: to shorten it for them too, add a Cache Rule for the media domain
   in Cloudflare, Browser TTL and Edge TTL → override → 1 day.)

   Or drag the files into the bucket in the Cloudflare dashboard, keeping the same paths.

Files the site expects in the bucket:

- Every key named in the content: `src/content/` (work photos, letter images), `src/data/`
  (dances and their posters, music, conversation pictures).
- The keys named in the pages themselves:

```
landing/juga-coast.mp4      # src/config/landing.yaml
landing/juga-coast-still.png
about/arian.png
share/arian.png
letters/email.png
works/delaj-loop.mp4
dances/backdrop.png
```

The coastline mask (`public/landing/coast-mask.png`) stays in the repo: it is applied to
the video at runtime, and the stain reads its pixels, which requires the same origin. How
the stain works and how to tune it: [docs/stain.md](docs/stain.md).

### One-time R2 setup

1. Cloudflare dashboard → R2 → create a bucket.
2. Bucket → Settings → **Custom Domains** → connect e.g. `media.<your-domain>` (the domain's
   DNS must be on Cloudflare). Don't use the `r2.dev` URL in production; it is rate-limited.
3. R2 → **Manage API tokens** → create a token with _Object Read & Write_ on that bucket
   (for `scripts/upload-media.sh`).

No CORS rules are needed: the site only plays and displays media, it never reads its bytes
from script.

## Deploying on Railway

The site builds to static files and is served by Caddy (`Dockerfile`, `Caddyfile`,
`railway.json`).

1. Railway → New Project → Deploy from GitHub repo → this repo. Railway picks up
   `railway.json` and builds the `Dockerfile`.
2. Service → **Variables**:
   - `PUBLIC_MEDIA_URL` = `https://media.<your-domain>` (required; the build fails without it)
   - `SITE_URL` = `https://<your-domain>` (canonical URLs, Open Graph and `sitemap-index.xml`)
   - `CMS_AUTH_URL` = the sign-in Worker's URL (optional; see
     [Editing with the CMS](#one-time-sign-in-setup))
   - `UMAMI_WEBSITE_ID` = the website's ID in [Umami](https://umami.is) (optional;
     cookieless analytics, so no consent banner. Unset: no tracker). Visits count only on
     `SITE_URL`'s host. For a self-hosted Umami, also set `UMAMI_SCRIPT_URL` to its
     `script.js`.
     Besides page views, Umami gets these events (Umami → Events): `player-open`,
     `next-open`, `play`, `next-track`, `previous-track` and `track-finished`, the last
     four with the track's title; and `dance-play` (a dance video is opened) and
     `dance-finished` (it played to the end), with the dance's title.
3. Service → Settings → Networking → **Custom Domain** → add your domain, then create the
   CNAME record Railway shows in Cloudflare DNS (set to _DNS only_, grey cloud, so Railway
   can issue the certificate).

Every push to the default branch redeploys.

GitHub Actions (`.github/workflows/checks.yml`) runs the type check, unit tests, build and
browser smoke test on every pull request and every push to `main`, CMS saves included. By
itself it only reports: to keep a failing commit off the live site, turn on **Wait for CI**
in Railway → service → Settings.
