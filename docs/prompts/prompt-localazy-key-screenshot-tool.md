# Localazy Key Screenshot Verification Tool

Build a reusable Playwright tool that locates each Localazy translation key in the codebase, screenshots its rendered UI location with a red box around it, and outputs a summary table for translation QA.

## Context
Project already has a Playwright E2E project (`tester-backoffice-e2e`) to use as the structural template. New project name: `translation-screenshots`. Folder structure mirrors the template: `docs/plans`, `docs/prompts`, `screenshots`, `logs`.

Example input (JSON, key → English string):
```json
{
  "voucher_pack_create_subtitle": "Bundle vouchers into a prepaid pack. Every rule is checked here as you go.",
  "voucher_pack_edit_title": "Edit {name}",
  "voucher_pack_edit_locked_subtitle": "Update the pack's presentation. Voucher composition, price and validity are locked once published.",
  "voucher_pack_editable_after_publishing": "Editable after publishing.",
  "voucher_pack_publish_changes": "Publish Changes",
  "voucher_pack_details": "Pack Details",
  "voucher_pack_purchase_window": "Purchase Window"
}
```

Expected summary output format:
```
keys | lokasi komponent | lokasi screenshot
voucher_pack_create_subtitle | src/feat/voucher-pack.tsx | screenshots/feat-voucher-pack/shot-voucher-pack-create-subtitle.png
voucher_pack_details | src/feat/voucher-pack.tsx | screenshots/feat-voucher-pack/shot-voucher-pack-details.png
```

## Task
Scaffold `translation-screenshots` as a Playwright project that, given a set of Localazy translation keys, finds where each key is used in a target frontend codebase, navigates to the page/component that renders it, captures a screenshot with a red bounding box drawn around the matched element, and produces a markdown/CSV summary table mapping each key to its source file and screenshot path.

## Requirements
- Accept translation keys as reusable input: a JSON file path, inline JSON, or a single key/glob, provided by the user per run (not hardcoded).
- For each key, grep/search the target codebase (e.g. `i18n.t('key')`, `t("key")`, JSX usage) to find the component file(s) that reference it.
- Map each key's matched component to the app route/page needed to render it, launch Playwright, and navigate there.
- Locate the DOM element rendering that key's string and draw a red rectangle overlay around it before capturing the screenshot.
- Save screenshots under `screenshots/<feature-folder>/shot-<key>.png`, named consistently with the feature grouping shown in the example.
- Persist plans in `docs/plans`, prompt/config templates in `docs/prompts`, and run logs in `logs`.
- Generate a final summary table (key | component location | screenshot location) in markdown and/or CSV.
- Design it as a reusable CLI/script, not a one-off script tied to the voucher-pack example.
- Include additional checks that make translation QA more complete:
  - Flag keys present in the input but not found anywhere in the codebase (orphan/unused keys).
  - Flag keys found in code but missing from the input list (untracked keys).
  - Detect a key used in multiple components/pages and screenshot each occurrence.
  - Detect keys with interpolation placeholders (e.g. `{name}`) and verify a sample value renders without breaking layout.
  - Optionally support multiple locales/viewports per key for visual regression comparison.

## Constraints
- Follow the same project structure convention as `tester-backoffice-e2e` (Playwright-based).
- Keep it generic enough to run against any set of Localazy keys the user supplies, not just the voucher-pack example.

## Output
A scaffolded `translation-screenshots` project (folder structure + core scripts/config) plus a sample run producing the screenshot set and the key/component/screenshot summary table for the example keys.
