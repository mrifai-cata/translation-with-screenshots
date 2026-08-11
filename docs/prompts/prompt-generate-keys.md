# Generate Keys JSON

Given a user's raw input (feature description, UI copy list, or a diff),
generate a Localazy-style keys JSON file: `docs/keys/keys-<datetime>.json`.

## Reusable prompt

```
I'll give you raw input describing new/changed UI text (feature spec, list
of strings, or a code diff). Turn it into a translation keys JSON file.

For each distinct piece of user-facing text:
1. key — snake_case, prefixed with the feature/module name
   (e.g. voucher_pack_create_title)
2. text — the exact English string, keep any {placeholder} interpolations
3. component — file path in $TARGET_REPO where this text is/will be
   rendered (grep for it if it already exists; if new, point at the
   closest existing component it belongs in)
4. route — the app route/page that renders it (check $TARGET_REPO's
   routing, e.g. src/app/**/page.tsx)

Skip: non-user-facing strings (console logs, internal ids, code comments),
duplicate text that already has a key, and pure punctuation/whitespace.

If component or route can't be determined, set it to null rather than
guessing.

Output as JSON:
{
  "<key>": { "text": "<string>", "component": "<path or null>", "route": "<route or null>" },
  ...
}

Save it to docs/keys/keys-<YYYYMMDD-HHmmss>.json.
```

## Usage steps

1. Set `$TARGET_REPO` (via `.env` or `--repo` convention used elsewhere in
   this project) so component/route lookup has something to grep against.
2. Paste the prompt above, then paste your raw input (spec text, string
   list, or diff).
3. Confirm the generated JSON — check `null` component/route entries
   manually, don't leave them unresolved.
4. Save the result to `docs/keys/keys-<datetime>.json` (e.g.
   `docs/keys/keys-20260811-143000.json`), matching the naming used by
   `docs/keys/feat-voucher-pack-keys.json` and `sample-keys.json`.
5. Feed the saved file into `prompt-translation-key-locator.md` to verify
   component/route against the live repo, or into `bin/run.js` directly.

## Notes

- This prompt generates candidate keys — it does not verify them against
  the running app. Run the locator/usage-scan prompt afterward to confirm
  matches and catch anything marked `null`.
- Keep `text` as the literal source string; don't paraphrase or fix typos
  in the input copy — translation and QA need the exact string.
