# translation-screenshots

Given a set of Localazy translation keys, finds where each is used in a
target frontend repo, optionally screenshots its rendered location with a
red box, and writes a key → component → screenshot summary for translation
QA. Follows the `tester-backoffice-e2e` project pattern.

## Install

```bash
npm install
npx playwright install chromium   # only needed for --shots
cp .env.example .env
```

## Keys input

JSON, one entry per key. Two accepted shapes:

```json
{
  "voucher_pack_details": "Pack Details",
  "voucher_pack_purchase_window": {
    "text": "Purchase Window",
    "route": "/promotions/voucher-pack/create"
  }
}
```

`route` is optional — only needed if you want a screenshot for that key.
See `docs/keys/sample-keys.json` for the reusable template.

## Run

```bash
# usage scan only: where is each key referenced in the code
node bin/run.js --repo=/path/to/backoffice-v2-fe --keys=docs/keys/sample-keys.json

# + screenshots for keys that have a "route"
node bin/run.js --repo=/path/to/backoffice-v2-fe --keys=docs/keys/sample-keys.json \
  --shots --fe-host=http://localhost:3000 --viewport=1280x800
```

`--repo` and `--fe-host` fall back to `TARGET_REPO`/`FE_HOST` in `.env`. If
`USERNAME`/`PASSWORD` are set, the browser logs in before navigating.

## Output

- `id` is `<datetime>-<hash>` (e.g. `20260811-153045-FPzNroP5`), so run files sort by name in creation order.
- `logs/run-<id>-summary.md` / `.csv` / `.json` — key | component location |
  screenshot location | flags
- `screenshots/<feature>-<width>x<height>/shot-<key>.png` — one folder per
  keys-input file + capture resolution (e.g. `feat-voucher-pack-keys.json`
  at `--viewport=1920x1080` -> `screenshots/feat-voucher-pack-1920x1080/`;
  no `--viewport` passed -> default `1280x800`)
- `logs/run-<id>.log` — full run log

Flags per row:

- `orphan` — key in the input, not found anywhere in the repo
- `multi-occurrence` — key referenced from more than one file (each gets
  its own screenshot if it has a route)
- `interpolated` — text contains a `{placeholder}`; the tool matches on the
  text before the placeholder since the literal string won't render as-is

The run also reports **untracked keys**: keys it found used in code
(`t('...')` / `i18nKey="..."` calls) that aren't in your input list.

## Limits

- Component-location match is a quoted-string grep, not an AST parse — it
  flags every occurrence of the key as a string literal, not just i18n call
  sites. Good enough to point QA at a file; verify the call site.
- `route` is manual per key — auto-deriving a route from a component file
  isn't reliable across arbitrary apps.
- No locale switching yet, only `--viewport=WxH`. Add a `--locale=` flag +
  an app-specific locale-switch call if you need per-locale screenshots.

See `docs/plans/PLAN.md` for the implementation notes.

## Upload screenshots to Localazy

Attaches each allowlisted key's screenshot (from a `--shots` run, see
above) to that key's own Screenshots tab on Localazy.

```bash
# one-time: log in via Google SSO in the browser that opens, then reuse the session
node bin/upload-localazy-screenshots.js --login

# see what would be uploaded, without touching Localazy
node bin/upload-localazy-screenshots.js --dry-run \
  --project=backofficev2 --allowlist=/path/to/translation-cata-<date>-done.json

# calibrate against a single key first
node bin/upload-localazy-screenshots.js --headed --only=<key> \
  --project=backofficev2 --allowlist=/path/to/translation-cata-<date>-done.json

# full batch
node bin/upload-localazy-screenshots.js \
  --project=backofficev2 --allowlist=/path/to/translation-cata-<date>-done.json
```

- `--summary=<path>` overrides the auto-picked latest
  `docs/summaries/screenshot-summary-done-*.md` (defaults to the newest one).
- `--allowlist=<path>` (required) is the reviewed subset to actually upload
  — typically `translation-cata-<date>-done.json` from the
  `translation-localazy-docs` repo. Only keys present in both the summary
  and the allowlist get uploaded.
- `--delay=<ms>` (default 800) — pause between per-key uploads.
- Session is cached in `.localazy-storage-state.json` (gitignored) — rerun
  `--login` only if it expires.
- No de-dup: rerunning the same summary/allowlist pair re-uploads and
  double-attaches. Point `--allowlist` at a new dated file each cycle.

### Current batch (2026-08-12, feat-voucher-pack)

```bash
node bin/upload-localazy-screenshots.js --login

node bin/upload-localazy-screenshots.js --dry-run \
  --project=backofficev2 \
  --allowlist=/home/riefive/Documents/samba-technologies/works/translation-localazy-docs/translation-cata-20260812-done.json

node bin/upload-localazy-screenshots.js --headed --only=voucher_pack_drawer_subtitle \
  --project=backofficev2 \
  --allowlist=/home/riefive/Documents/samba-technologies/works/translation-localazy-docs/translation-cata-20260812-done.json

node bin/upload-localazy-screenshots.js \
  --project=backofficev2 \
  --allowlist=/home/riefive/Documents/samba-technologies/works/translation-localazy-docs/translation-cata-20260812-done.json
```
