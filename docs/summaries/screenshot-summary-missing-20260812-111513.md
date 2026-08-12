# Screenshot Coverage — Not Done

- Keys file: `docs/keys/feat-voucher-pack-keys.json`
- Runs: `20260811-093321-FUrDTrEu`, `20260811-114041-IUQHWO32`, `20260811-114819-SG1B7Ezm`, `20260811-115647-Ti2MFE1P`, `20260811-124928-8x2LHhxc`, `20260812-093918-aWHpWw5g`, `20260812-102122-jQG5ON9v`, `20260812-103618-vNwg2r6N`, `20260812-103858-O_sltFuv`, `20260812-104026-j4dODEjU`, `20260812-105044-XsMbtBcj`, `20260812-111500-manual`
- Count: 9
- Generated: 20260812-111513

## Why these 9 are still missing

`voucher_pack_published` and `voucher_pack_deactivated` got captured this
pass (see below) — everything else is unchanged from the prior report's
analysis, `screenshot-summary-missing-20260812-104506.md`.

**How `published`/`deactivated` were finally captured** — created a fresh
throwaway pack ("Toast Test Pack") through the real create flow with a
correct 1600×900 image (the FE's `useImageUpload` hard-rejects any other
size — my first attempt used a 1×1 placeholder and it silently never
attached), a fixed-inventory qty, 1 voucher, valid dates, and a price;
saved as draft, published it, then deactivated it — capturing both toasts
cleanly. Fixed two real bugs found along the way, neither a tool gap:

- **Toast timing**: the flat 300ms post-click wait wasn't enough — the
  archive/publish PATCH round-trips to the BE *before* Sonner's `toast()`
  even gets called, so the toast was still mid-slide-in (or already
  outside the 1920×1080 viewport) when the first attempt screenshotted.
  Fixed by waiting for the toast text to actually be visible before boxing
  it (see `captureToast` pattern) — `deactivate`/`published` steps in
  `feat-voucher-pack-keys.json` now carry an explicit longer `wait`.
- **Edit Voucher Pack loads empty** — a real product bug, not mine: editing
  an existing draft (`/promotions/voucher-pack/edit/{id}`) rendered every
  field blank (name, inventory, vouchers, price, duration all "Not Set")
  instead of hydrating from the saved pack, only the image persisted.
  Worth its own ticket — not investigated further here, just routed
  around by creating the pack complete in one shot instead of editing it
  after the fact.

Leftover from this pass in the shared staging tenant: two packs now sit
Archived — "Toast Test Pack" (intentional, used for the toast captures)
and "Throwaway Test Pack" (an earlier failed attempt with no image,
deactivated afterward for cleanliness rather than left as a broken Draft).

| key | value | screenshot path |
|---|---|---|
| voucher_pack_audience_description | Distributed only through Voucher Packs. No coupons are issued when this voucher is published. | - |
| voucher_pack_inventory_required | Set the number of packs available to sell. | - |
| voucher_pack_deactivate_partial | Deactivated {done} of {total} voucher packs. The rest could not be deactivated — try again. | - |
| voucher_pack_unlimited_savings | Unlimited Savings* | - |
| voucher_pack_unlimited_savings_footnote | * This pack contains an unlimited-value percentage voucher, so total face value can't be capped to a fixed figure. | - |
| voucher_pack_terms_on_publish_short | Generated on publish | - |
| voucher_pack_selection_summary | {vouchers} voucher(s) · {units} units | - |
| voucher_pack_status_sold_out | Sold Out | - |
| voucher_pack_empty_state | No voucher packs match your search or filter. | - |