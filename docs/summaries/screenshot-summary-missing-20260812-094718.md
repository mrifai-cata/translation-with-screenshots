# Screenshot Coverage — Not Done

- Keys file: `docs/keys/feat-voucher-pack-keys.json`
- Runs: `20260811-093321-FUrDTrEu`, `20260811-114041-IUQHWO32`, `20260811-114819-SG1B7Ezm`, `20260811-115647-Ti2MFE1P`, `20260811-124928-8x2LHhxc`, `20260812-093918-aWHpWw5g`
- Count: 51
- Generated: 20260812-094718

## Why these 51 are still missing

Not tool bugs — every one needs a UI action the capture script doesn't
perform (it only navigates + expands accordions, per the 2026-08-12 fix
below). Grouped by the action required:

- **Toggle "Available For Voucher Pack" ON** (`/promotions/voucher/create`): `voucher_pack_audience_locked_notice`, `voucher_pack_audience_description` (also needs the Target Customer select opened afterward, to see the new option's description)
- **Open the "Select vouchers" drawer + pick a voucher**: `voucher_pack_drawer_subtitle`, `voucher_pack_unlimited_savings`, `voucher_pack_apply_none`, `voucher_pack_apply_units`, `voucher_pack_over_limit`, `voucher_pack_over_limit_detail`, `voucher_pack_units_chip`, `voucher_pack_face_meta`, `voucher_pack_qty_suffix`, `voucher_pack_qty_aria`, `voucher_pack_decrease_aria`, `voucher_pack_increase_aria`, `voucher_pack_remove_aria`, `voucher_pack_selection_pill`, `voucher_pack_edit_selection`, `voucher_pack_unlimited_savings_footnote`, `voucher_pack_start_bound`, `voucher_pack_end_bound`, `voucher_pack_selection_summary` (edit-locked page — pack `2` currently has 0 vouchers selected)
- **Click "Generate T&C"**: `voucher_pack_terms_on_publish` / `_short`, `voucher_pack_terms_regenerate`, `voucher_pack_terms_outdated` / `_warning`, `voucher_pack_terms_preview_title` / `_name_fallback`, `voucher_pack_terms_includes` / `_empty`, `voucher_pack_terms_clause_1..4`, `voucher_pack_terms_preview_footnote` (all render only after a T&C preview exists)
- **Submit the form empty** (validation errors): `voucher_pack_inventory_required`, `voucher_pack_field_required`, `voucher_pack_error_invalid_form`
- **Open the packs-list "..." row menu → Deactivate**: `voucher_pack_deactivated`, `voucher_pack_deactivate_partial`, `voucher_pack_deactivate_title`, `voucher_pack_deactivate_title_count`, `voucher_pack_deactivate_content`; `voucher_pack_published` is the publish-success toast (needs an actual Publish click)
- **Open the price filter menu** on `/promotions?tab=view&subtab=packs`: `voucher_pack_filter_price_under`, `_mid`, `_over`
- **Open the "+ Create" promotion-type menu** — wrong route in the keys file too (menu lives on the promotions list page, not `/promotions/voucher-pack/create`): `voucher_pack_menu_description`, `promotion_manage_sub_promotions`
- **No reachable data state**: `voucher_pack_status_sold_out` — no pack in the current tenant DB has `remaining = 0`; `voucher_pack_empty_state` — the packs list always has 3 rows, would need a filter/search with zero matches

None of these were attempted this pass (scoped to fixing the capture
tool's own bugs — see `docs/graph.md` — not scripting per-feature UI
flows). A follow-up pass would add a small `steps` field to the keys
input (toggle/click-by-text before capture) to close this list out.

| key | value | screenshot path |
|---|---|---|
| voucher_pack_menu_description | Bundle vouchers into a prepaid pack customers buy upfront. | - |
| voucher_pack_audience_description | Distributed only through Voucher Packs. No coupons are issued when this voucher is published. | - |
| voucher_pack_audience_locked_notice | This voucher will only be distributed through Voucher Packs. Target Customer is locked to Voucher Pack. | - |
| voucher_pack_inventory_required | Set the number of packs available to sell. | - |
| voucher_pack_published | Voucher pack published | - |
| voucher_pack_deactivated | Voucher pack deactivated | - |
| voucher_pack_deactivate_partial | Deactivated {done} of {total} voucher packs. The rest could not be deactivated — try again. | - |
| voucher_pack_deactivate_title | Deactivate this voucher pack? | - |
| voucher_pack_deactivate_title_count | Deactivate {count} voucher packs? | - |
| voucher_pack_deactivate_content | These voucher packs will be deactivated and moved to the Archived section. You won't be able to undo this action. | - |
| voucher_pack_drawer_subtitle | Published, active, Voucher Pack-eligible only. | - |
| voucher_pack_unlimited_savings | Unlimited Savings* | - |
| voucher_pack_apply_none | Apply selection | - |
| voucher_pack_apply_units | Apply {count} unit(s) | - |
| voucher_pack_over_limit | Over the 30-unit limit | - |
| voucher_pack_over_limit_detail | Total is {total} units — remove {excess} to get under the 30-unit limit. | - |
| voucher_pack_units_chip | {units}/30 units | - |
| voucher_pack_face_meta | {type} · face {value} | - |
| voucher_pack_qty_suffix | × {qty} = {units} unit(s) | - |
| voucher_pack_qty_aria | {name} quantity | - |
| voucher_pack_decrease_aria | Decrease {name} quantity | - |
| voucher_pack_increase_aria | Increase {name} quantity | - |
| voucher_pack_remove_aria | Remove {name} | - |
| voucher_pack_selection_pill | {vouchers} vouchers · {units}/30 | - |
| voucher_pack_edit_selection | Edit selection | - |
| voucher_pack_unlimited_savings_footnote | * This pack contains an unlimited-value percentage voucher, so total face value can't be capped to a fixed figure. | - |
| voucher_pack_start_bound | Must start on or after {date} — the latest voucher start date. | - |
| voucher_pack_end_bound | Must end on or before {date} — the earliest voucher expiry. | - |
| voucher_pack_terms_on_publish | Terms & Conditions are generated when this pack is published, from the vouchers it contains plus your platform terms. They are not editable. | - |
| voucher_pack_terms_on_publish_short | Generated on publish | - |
| voucher_pack_terms_regenerate | Regenerate T&C | - |
| voucher_pack_terms_outdated | Outdated · regenerate | - |
| voucher_pack_terms_outdated_warning | Voucher composition changed — regenerate to match the current pack. | - |
| voucher_pack_terms_preview_title | Terms & Conditions — “{name}” | - |
| voucher_pack_terms_preview_name_fallback | this voucher pack | - |
| voucher_pack_terms_includes | This prepaid voucher pack includes: | - |
| voucher_pack_terms_includes_empty | (no vouchers selected) | - |
| voucher_pack_terms_clause_1 | Each voucher is valid for a single use and cannot be exchanged for cash or credit. | - |
| voucher_pack_terms_clause_2 | All vouchers expire on the pack end date shown at checkout. | - |
| voucher_pack_terms_clause_3 | Prepaid packs are non-refundable once purchased, except where required by local consumer law. | - |
| voucher_pack_terms_clause_4 | Redeemable at participating outlets only, subject to availability. | - |
| voucher_pack_terms_preview_footnote | Preview only — customers see this at checkout. Not editable. | - |
| voucher_pack_field_required | This field is required. | - |
| voucher_pack_error_invalid_form | Some details are missing or invalid. Check the highlighted sections and try again. | - |
| voucher_pack_selection_summary | {vouchers} voucher(s) · {units} units | - |
| voucher_pack_status_sold_out | Sold Out | - |
| promotion_manage_sub_promotions | Deals, Voucher, Promo Code | - |
| voucher_pack_filter_price_under | Under {max} | - |
| voucher_pack_filter_price_mid | {min} – {max} | - |
| voucher_pack_filter_price_over | Over {min} | - |
| voucher_pack_empty_state | No voucher packs match your search or filter. | - |