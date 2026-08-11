# Translation Key Locator Run

Given any Localazy-style keys JSON file, find where each key is used in
`$TARGET_REPO` and which route renders it. Output: key → component
location → route table. Screenshots optional, not the goal.

## Reusable prompt

```
Run the translation key locator against $KEYS_FILE.

1. Usage scan:
   node bin/run.js --repo=$TARGET_REPO --keys=$KEYS_FILE

2. Check logs/run-<id>-summary.md and give me a table of:
   - key
   - component location (file path from the usage scan)
   - route (from the keys JSON if set, else the route you find the
     component mounted at in $TARGET_REPO's routing)

3. Also flag:
   - orphan keys (in $KEYS_FILE, not found anywhere in $TARGET_REPO)
   - untracked keys (found in code, missing from $KEYS_FILE)
   - multi-occurrence keys — list every file/route they hit, one row each
   - keys with no route in the JSON and none inferable from routing —
     mark route as "unknown", don't guess

Output the key | component | route table, then the flag lists.
```

## Usage steps

1. `cp .env.example .env` and set `TARGET_REPO` to the frontend repo to
   scan.
2. Point `$KEYS_FILE` at any keys JSON under `docs/keys/` (or a path
   supplied per run — don't hardcode a specific feature's file).
3. Run the prompt above. No dev server or `--shots` needed — this is a
   usage-scan-only run, route comes from the JSON or from reading the
   repo's routing, not from navigating a live page.
4. Review the flagged rows before handing the table to translation QA.

## Notes

- Component-location match is a quoted-string grep (see README limits) —
  it flags every occurrence of the key as a string literal, not just the
  i18n call site. Good enough to point at a file; verify the call site
  yourself.
- If a key's JSON entry has no `route` and the component is shared across
  multiple pages, list every route it could render on rather than picking
  one.
