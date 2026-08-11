# Screenshot Coverage Summary

Given a completed `--shots` run (its `logs/run-<id>-summary.json` +
the keys-input file it was run with), split every key into **done**
(has a screenshot) vs **not done** (no screenshot — orphan, no route,
or capture failed), and write two dated Markdown tables to `docs/`.

## Reusable prompt

```
Split the screenshot coverage for $KEYS_FILE using the latest run at
$RUN_JSON (logs/run-<id>-summary.json).

1. For every key in $KEYS_FILE, join it against the run's rows on `key`
   to get its screenshot location (`shotLoc`).
2. Split into two groups:
   - done: shotLoc is a real path (not "(no screenshot)")
   - not done: shotLoc is "(no screenshot)"
3. For each group, output a Markdown table with columns:
   key | value | screenshot path
   - key: the key name
   - value: the key's `text` from $KEYS_FILE
   - screenshot path: the shotLoc (or "-" for the not-done table)
4. Save as two files, suffixed with the current datetime
   (YYYYMMDD-HHmmss), matching this project's run-id format:
   - docs/summaries/screenshot-summary-done-<datetime>.md
   - docs/summaries/screenshot-summary-missing-<datetime>.md
5. Each file's header states: source keys file, source run id, total
   count in that group, and generation datetime.
```

## Usage steps

1. Run a `--shots` pass first if you don't already have a recent run:
   `node bin/run.js --keys=$KEYS_FILE --shots [--viewport=WxH]`.
2. Point `$RUN_JSON` at that run's `logs/run-<id>-summary.json` (the
   most recent one for the feature, unless told otherwise).
3. Run the prompt above, or run
   `node bin/screenshot-coverage-summary.js --keys=$KEYS_FILE [--run=<id>]`
   directly (defaults to the latest run in `logs/` when `--run` is
   omitted).
4. Hand the "not done" file to whoever owns the missing routes/copy —
   it's the punch list, not a report of failure.

## Notes

- "Not done" includes orphan keys (no route, never had a chance to
  screenshot) and keys whose capture genuinely failed — the table
  doesn't distinguish the two; cross-reference `flags` in the run JSON
  if that matters.
- A key present in more than one run (different viewport folders) only
  reflects the run you point `$RUN_JSON` at — rerun per resolution if
  you need per-viewport coverage.
