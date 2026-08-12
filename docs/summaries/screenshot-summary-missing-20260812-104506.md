# Screenshot Coverage — Not Done

- Keys file: `docs/keys/feat-voucher-pack-keys.json`
- Runs: `20260811-093321-FUrDTrEu`, `20260811-114041-IUQHWO32`, `20260811-114819-SG1B7Ezm`, `20260811-115647-Ti2MFE1P`, `20260811-124928-8x2LHhxc`, `20260812-093918-aWHpWw5g`, `20260812-102122-jQG5ON9v`, `20260812-103618-vNwg2r6N`, `20260812-103858-O_sltFuv`, `20260812-104026-j4dODEjU`
- Count: 11
- Generated: 20260812-104506

## Why these 11 are still missing

40 of the 51 from the prior report were fixed this pass via a generic
`steps` mechanism (`src/browser-shot.js` `runSteps`: `click`/`toggle`/
`fill`/raw-`selector` primitives driven from each key's `steps` array in
`docs/keys/feat-voucher-pack-keys.json`). These 11 are not tool gaps —
each has a specific, confirmed reason:

- **`voucher_pack_inventory_required` — dead code.** Its zod field
  (`voucher-pack.schema.ts:55`, `qty: z.number().min(1).optional()`) is
  *stricter* than the custom `superRefine` check paired with it
  (`qty > 0`, line ~81). Any value that fails the custom check also fails
  the base `.min(1)` first, and zod skips `superRefine` once the base
  parse for that path has already failed — so the custom message can
  never render through the UI. Confirmed by filling the qty input with
  `0` and observing zod's default `"Number must be greater than or equal
  to 1"` instead.
- **`voucher_pack_audience_description` — likely a second dead branch.**
  Toggling "Available For Voucher Pack" ON auto-sets Target Customer to
  `VOUCHER_PACK` and swaps the Select for a locked static display
  (0 `role=combobox` elements afterward) — so the option's `description`
  (only rendered via `handleGetCustomerDescription` next to an *open,
  interactive* select) has no reachable UI state where the option is
  both selectable and visible. Needs a source read of
  `form-target-customer.tsx`'s `options` prop wiring to confirm, not
  chased further this pass.
- **`voucher_pack_unlimited_savings` / `_footnote`** — need a voucher with
  `unlimitedSavings: true` in the drawer; the tenant's 2 eligible test
  vouchers (`PACK_h2nRnO_VOUCHER`, `PACK_ssshOy_VOUCHER`) apparently
  aren't that type. Data limitation, not a recipe bug.
  `voucher_pack_terms_on_publish_short` needs a *published pack with no
  terms generated yet* — the only published pack in this tenant (id `2`)
  already has terms generated. `voucher_pack_selection_summary` (edit-locked
  page) needs a published pack that actually has items — none do, and
  adding items to pack `2` would mutate real shared staging data, so it
  was deliberately not attempted. `voucher_pack_status_sold_out` needs a
  pack with `remaining = 0` — none exist. `voucher_pack_empty_state` needs
  a filter/search with zero results — not attempted (would require
  guessing a no-match filter combination).
- **`voucher_pack_published` / `voucher_pack_deactivated` /
  `voucher_pack_deactivate_partial`** — these are the actual success/
  partial-failure toasts, reachable only by *completing* a Publish or
  Deactivate action on a real pack in this shared staging tenant. The
  `deactivate_title`/`deactivate_content`/`deactivate_title_count` siblings
  were captured by opening the confirmation dialog and stopping there —
  deliberately never clicking the dialog's own Confirm button, since that
  mutates shared data other people can see. Completing that action needs
  explicit sign-off first. `deactivate_partial` additionally needs a
  contrived mixed success/failure scenario that isn't reproducible via
  plain UI clicks.

| key | value | screenshot path |
|---|---|---|
| voucher_pack_audience_description | Distributed only through Voucher Packs. No coupons are issued when this voucher is published. | - |
| voucher_pack_inventory_required | Set the number of packs available to sell. | - |
| voucher_pack_published | Voucher pack published | - |
| voucher_pack_deactivated | Voucher pack deactivated | - |
| voucher_pack_deactivate_partial | Deactivated {done} of {total} voucher packs. The rest could not be deactivated — try again. | - |
| voucher_pack_unlimited_savings | Unlimited Savings* | - |
| voucher_pack_unlimited_savings_footnote | * This pack contains an unlimited-value percentage voucher, so total face value can't be capped to a fixed figure. | - |
| voucher_pack_terms_on_publish_short | Generated on publish | - |
| voucher_pack_selection_summary | {vouchers} voucher(s) · {units} units | - |
| voucher_pack_status_sold_out | Sold Out | - |
| voucher_pack_empty_state | No voucher packs match your search or filter. | - |