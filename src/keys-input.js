const fs = require('fs');

// Accepts either shape per key:
//   "key": "English text"
//   "key": { "text": "English text", "route": "/promotions/voucher-pack/create" }
// `route` is optional — it's only needed for the screenshot phase. `steps`
// is an optional array of pre-capture UI actions (see browser-shot.js
// runSteps) for content gated behind a toggle, a drawer, or a button click.
function loadKeys(filePath) {
  const raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  const keys = {};
  for (const [key, value] of Object.entries(raw)) {
    if (typeof value === 'string') {
      keys[key] = { text: value, route: null, steps: [], skipAccordionExpand: false };
    } else {
      keys[key] = {
        text: value.text,
        route: value.route || null,
        steps: value.steps || [],
        skipAccordionExpand: value.skipAccordionExpand || false,
      };
    }
  }
  return keys;
}

module.exports = { loadKeys };
