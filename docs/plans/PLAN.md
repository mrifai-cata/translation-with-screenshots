# translation-screenshots

Implements `supports/prompts/prompt-localazy-key-screenshot-tool.md`.

## Flow

1. `keys-input.js` loads a key→text (or key→{text,route}) JSON file.
2. `find-usage.js` greps `--repo` for each key as a quoted string literal
   (component location) and separately extracts every `t('...')` /
   `i18nKey="..."` call in the repo (for the untracked-key diff).
3. If `--shots` is passed and a key has a `route`, `browser-shot.js` opens
   Playwright, navigates to `feHost + route`, locates the rendered text,
   draws a red box around it, and screenshots into
   `screenshots/<feature-folder>/shot-<key>.png`.
4. `report.js` joins usage + screenshot results into the summary table
   (md + csv) and the untracked-keys list, written to `logs/`.

## Known limits (documented, not fixed — lazy tool, not a full i18n linter)

- Component-location match is a literal string-quote grep, not an AST/call
  parse — it will flag any occurrence of the key as a quoted string, not
  just i18n calls. Good enough to point QA at a file; verify the call site.
- Route must be supplied by the caller per key (`route` field in the keys
  JSON). Auto-deriving a route from a component file isn't reliable across
  arbitrary React apps, so this stays manual.
- Locale switching isn't implemented — only viewport (`--viewport=WxH`) is.
  Add a `--locale=` flag + app-specific locale-switch call when needed.
