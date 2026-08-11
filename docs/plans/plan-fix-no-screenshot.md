 Fix "(no screenshot)" failures in run-eUsdrohE

 Context

 Run eUsdrohE screenshotted 108 translation keys for feat-voucher-pack-keys.json against backoffice-v2-fe. 66 rows show (no screenshot). logs/run-eUsdrohE.log shows every failure is the same reason: FAIL <key>: rendered text not found on page (one SKIP for a key with no route). Root cause traced to captureKey/locateText in src/browser-shot.js — the sole function all screenshot attempts route through (bin/run.js:86).

 Two distinct, fixable bugs in that function, plus one structural limitation that isn't fixable without a bigger schema change:

g 1 — aria-label-only text never matches getByText.
 locateText (src/browser-shot.js:47-52) only tries page.getByText(anchor, { exact:false }), which matches visible text content, not attributes. Confirmed by grepping the target repo: voucher_pack_select_all_aria, voucher_pack_qty_aria, voucher_pack_decrease_aria, voucher_pack_increase_aria are all passed to aria-label={t(...)} (e.g. table-voucher-pack.tsx:474, drawer-select-vouchers.tsx:140,152) — there is no visible text node for these, so they fail on every run regardless of app state.

g 2 — anchorText truncation breaks on leading/short placeholders.
 anchorText (src/browser-shot.js:42-45) keeps only the substring before the first {. For interpolated text where the placeholder sits at or near the start (e.g. "{count} voucher packs selected"), the anchor is empty or too short, so locateText returns null immediately without ever searching the DOM. This is why interpolated keys fail far more often (20/21 ≈ 95% in this run) than plain multi-occurrence keys (64/87 ≈ 74%).

 Structural limitation (not fixing now): many remaining failures are text inside closed drawers/dialogs (drawer-select-vouchers.tsx), unclicked "generate terms" panels, or state that requires existing data (e.g. ucher_pack_status_sold_out needs a sold-out pack). captureKey only navigates + waits for network idle — it never clicks/expands anything, and keys-input.js's schema ({ text, route }) has no field for a pre-capture interaction ep. Fixing this needs a schema/feature addition (e.g. an optional beforeShot: [{action:'click', text:...}] step), which is a bigger change than a bug fix. Flagging it as a known gap rather than building it speculatively.

x

it src/browser-shot.js only:

 1. anchorText — instead of "everything before the first {", split the text on all {...} placeholders and take the longest literal segment (trimmed). This fixes placeholder-at-start cases and is a strict improvement over the current leading-substring-only approach.
 2. locateText — after getByText finds nothing, fall back to page.getByLabel(anchor, { exact: false }) (Playwright's getByLabel matches the aria-label attribute, not just <label> associations). This fixes the four confirmed *_aria ys and any future aria-label-only string.

ep the function signatures/return shape (Locator | null) unchanged so captureKey needs no changes.

st

d tests/browser-shot.test.js (repo has no browser installed in test env, so test pure logic with a hand-rolled fake page/locator, matching the style of tests/report.test.js):
anchorText: assert longest-segment behavior for placeholder-at-start, placeholder-in-middle, and no-placeholder text.
 - locateText: fake page where getByText().count() resolves to 0 and getByLabel().count() resolves to 1 → asserts the aria-label locator is returned.

chorText/locateText aren't currently exported from src/browser-shot.js (only launch, captureKey, loginAndGetStorageState are) — add them to module.exports so the test can import them directly.

rification

npm test — new test passes, existing find-usage.test.js/report.test.js still pass.
Can't re-run the real --shots flow here (needs FE_HOST/login against a live backoffice-v2-fe instance), so no live re-shoot of run eUsdrohE's failing keys as part of this fix — note this to the user as a manual follow-up if they want to confirm against the real app.
