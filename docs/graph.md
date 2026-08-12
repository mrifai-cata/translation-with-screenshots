# Call Graph — app-test-translation-screenshots

Simplified. See Source Anchors for exact definitions.

## Capture run (bin/run.js)

```ts
main()
  → loadConfig()
  → loadKeys()
  → findKeyUsage()
  → scanAllTranslationKeys()
  → featureNameFromKeysPath()
  → launch()
  → loginAndGetStorageState()
  → captureKey() × keys
    → expandAllAccordions()
    → locateHoverTrigger()
      → anchorText()
    → locateText()
      → anchorText()
    → drawRedBox()
  → buildRows()
  → writeRunOutputs()
    → toMarkdownTable()
    → toCsv()
    → toJson()
```

## Coverage summary (bin/screenshot-coverage-summary.js)

```ts
main()
  → loadKeys()
  → mergeAllRuns()
  → table() × 2
```

## Usage scanning (src/find-usage.js, shared by both entrypoints' repo-scan phase)

```ts
findKeyUsage()
  → listFiles()
scanAllTranslationKeys()
  → listFiles()
```

## Source Anchors

- `bin/run.js:53` `main()`
- `bin/run.js:24` `parseArgs()`
- `bin/run.js:34` `parseViewport()`
- `bin/run.js:45` `featureNameFromKeysPath()`
- `bin/run.js:19` `runTimestamp()`
- `bin/screenshot-coverage-summary.js:48` `main()`
- `bin/screenshot-coverage-summary.js:26` `mergeAllRuns()`
- `bin/screenshot-coverage-summary.js:41` `table()`
- `src/config.js:5` `loadConfig()`
- `src/keys-input.js:7` `loadKeys()`
- `src/find-usage.js:37` `findKeyUsage()`
- `src/find-usage.js:67` `scanAllTranslationKeys()`
- `src/find-usage.js:7` `listFiles()`
- `src/find-usage.js:28` `featureFolder()` (unused by either entrypoint — dead code)
- `src/browser-shot.js:14` `launch()`
- `src/browser-shot.js:21` `loginAndGetStorageState()`
- `src/browser-shot.js:122` `captureKey()`
- `src/browser-shot.js:70` `expandAllAccordions()`
- `src/browser-shot.js:55` `locateText()`
- `src/browser-shot.js:89` `locateHoverTrigger()`
- `src/browser-shot.js:43` `anchorText()`
- `src/browser-shot.js:101` `drawRedBox()`
- `src/report.js:5` `buildRows()`
- `src/report.js:44` `writeRunOutputs()`
- `src/report.js:27` `toMarkdownTable()`
- `src/report.js:33` `toCsv()`
- `src/report.js:40` `toJson()`
