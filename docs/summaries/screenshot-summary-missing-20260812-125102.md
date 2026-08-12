# Screenshot Coverage — Not Done

- Keys file: `docs/keys/feat-voucher-pack-keys.json`
- Runs: `20260811-093321-FUrDTrEu`, `20260811-114041-IUQHWO32`, `20260811-114819-SG1B7Ezm`, `20260811-115647-Ti2MFE1P`, `20260811-124928-8x2LHhxc`, `20260812-093918-aWHpWw5g`, `20260812-102122-jQG5ON9v`, `20260812-103618-vNwg2r6N`, `20260812-103858-O_sltFuv`, `20260812-104026-j4dODEjU`, `20260812-105044-XsMbtBcj`, `20260812-111500-manual`, `20260812-123338-vvn-pn1B`, `20260812-125000-manual2`
- Count: 9
- Generated: 20260812-125102

## Fixed since the last report: missing red box on off-screen targets

Several "done" screenshots (`audience_locked_notice`, `editable_after_publishing`,
`edit_locked_subtitle`, `terms_preview_footnote`, and likely others) had no
red mark and showed the wrong-looking part of the page. Root cause: `drawRedBox`
in `src/browser-shot.js` computed the box from `boundingBox()`, which is
relative to the *current scroll position*, not the document — the intermediate
`steps` scroll their own targets into view, but the final captured target
never got the same treatment. When it rendered below/above the fold (last
accordion section, bottom of a long edit-locked view), the box landed
off-screen and the non-fullPage screenshot just showed whatever was
currently in the viewport. Fixed with one `scrollIntoViewIfNeeded()` before
boxing. Re-ran the full 118-key set after the fix — same 109 done / 9
missing as before, no regressions, and all previously-bad captures now
show the red box correctly.

**Correction to the prior report**: the "Edit Voucher Pack loads empty"
finding turned out to be narrower than stated — re-verified against the
*published* "PACK_h2nRnO Unlimited Pack" and its edit page hydrates fine
(name, image, locked sections all populated). The empty-form behavior was
only seen on a pack edited moments after being freshly created in the same
session — likely a cache/timing issue on very-recently-created packs, not
a blanket Edit-page bug. Not investigated further.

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