# Localazy Screenshot Prompt

Whenever a new feature adds translation keys, attach a screenshot of each
new key's UI location to Localazy's Screenshots tab, so translators have
visual context.

## Reusable prompt

Run this in Claude Code before pushing, once new keys are added:

```
Compare my current branch against origin/develop and find every translation
key that's new or changed (look for t("...") / t('...') calls in the diff,
and cross-check against locales/en.json if it exists locally).

For each new/changed key, give me a table with:
- key
- file path where it's used (component)
- the route/page URL to open it in the running app (check src/app/**/page.tsx routing)
- one line on what UI element it's on (button label, table column, toast, dialog title, etc.)

Skip keys that only changed wording of an existing string if the UI location
is unchanged — I only need new visual locations to screenshot.

Output as a markdown table so I can go through it and screenshot each row,
then upload to Localazy's Screenshots tab.
```

## Usage steps

1. Run `npm run dev` so Claude can verify routes against `page.tsx` files.
2. Paste the prompt above.
3. Open each route from the resulting table, screenshot the UI element.
4. Upload the screenshots to the Localazy dashboard's Screenshots tab.

No extra tooling required — Localazy's built-in screenshot matching handles
linking the image to the key.
