 Here is Claude's plan:
╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌
 Add new KPI/tooltip keys to feat-voucher-pack + make tooltips screenshot

 Context

 backoffice-v2-fe/src/components/features/promotions/part-voucher-packs/table-voucher-pack.tsx was just edited to add 5 more KPI cards (Total Packs Sold, Revenue Generated, Redemption Rate, Breakage %, Outstanding Liability), each with a label + a TooltipInfo tooltip — 10 new translation keys not yet in docs/keys/feat-voucher-pack-keys.json. The user pasted the full, current key→text list (110 keys) and wants:
 1. The keys JSON regenerated/updated per this project's own documented workflow (docs/prompts/prompt-generate-keys.md + prompt-translation-key-locator.md), so route/location is filled in correctly.
 2. A --shots rerun against feat-voucher-pack (same merged screenshot folder as before).
 3. Tooltip keys to actually get screenshotted — previously every *_tooltip key came back (no screenshot).

 Diffed the pasted list against the existing JSON: 10 brand-new keys (the KPI/tooltip pairs above), 0 keys removed, 1 wording change (voucher_pack_list_subtitle, now mentions "revenue and outstanding liability").

 Per prompt-translation-key-locator.md's own workflow, route/component lookup uses bin/run.js's usage scan against $TARGET_REPO, not guessing. Confirmed via that scan + direct read: all 10 new keys live in table-voucher-pack.tsx:355-431, inside the same <Card> as the existing voucher_pack_kpi_active_packs KPI, which already carries route /promotions?tab=view&subtab=packs in the JSON — so the 10 new keys get that same route.

 Why tooltips fail today: TooltipInfo (backoffice-v2-fe/src/cata-design/components/tooltip-info.tsx:26-42) wraps Radix Tooltip.Content with no forceMount — confirmed the tooltip's <p>{text}</p> is not in the DOM at all until the trigger (<span role="button" tabIndex={0}> icon, same file line 29) receives hover or focus. captureKey (src/browser-shot.js) only navigates + waits for network idle; it never hovers anything, so locateText can never find tooltip text no matter how long it waits.

 Fix

 1. Update docs/keys/feat-voucher-pack-keys.json (in place — keeps the screenshots/feat-voucher-pack/ folder mapping from featureNameFromKeysPath in bin/run.js):
 - Add the 10 new keys with route: "/promotions?tab=view&subtab=packs".
 - Update voucher_pack_list_subtitle's text to the new wording.

 2. Add hover-before-capture support in src/browser-shot.js, scoped to tooltip keys only (not the general click-step feature discussed earlier — narrower, matches what's actually needed):
 - New helper locateHoverTrigger(page, labelAnchor): locate the label text, then walk up to 3 ancestor levels (xpath=ancestor::*[1..3]) looking for a role=button descendant (the TooltipInfo icon sits near its label in a shared container) — Radix trigger has no accessible name/testid, so proximity-to-label is the only generic way to target it. Return the first match found, or null.
 - captureKey gains an optional hoverAnchor param: if provided, resolve the trigger via locateHoverTrigger, .hover() it, wait briefly for Radix's open animation (delay is 100ms in TooltipInfo), then proceed to the existing locateText(page, text) call as before. If no trigger is found, fall through to the normal (failing) path rather than throwing.

 3. Wire it up in bin/run.js: for any key matching /_tooltip$/, look up the sibling key (name with _tooltip stripped) in the same keys file; if it exists, pass its text as hoverAnchor to captureKey. Purely convention-based (matches this project's existing *_tooltip naming already used for all 6 KPI tooltips), no schema change needed.

 Test

 Extend tests/browser-shot.test.js with a case for locateHoverTrigger: fake page/locator where the label is found, ancestor-scoped getByRole('button') resolves on the 2nd ancestor level, assert it's returned; and a case where no button is found anywhere, assert null.

 Verification

npm test — all pass.
 - Live run: node bin/run.js --keys=docs/keys/feat-voucher-pack-keys.json --shots.
 - Check logs/run-<new-id>.log: confirm the 6 *_tooltip keys (voucher_pack_kpi_active_packs_tooltip + the 5 new ones) now say SHOT, not FAIL, and confirm the 10 new non-tooltip KPI label keys shoot cleanly too (plain visible text, same pattern as the already-working voucher_pack_kpi_active_packs).
 - Confirm all screenshots still land in the single screenshots/feat-voucher-pack/ folder.
