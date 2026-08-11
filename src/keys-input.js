const fs = require('fs');

// Accepts either shape per key:
//   "key": "English text"
//   "key": { "text": "English text", "route": "/promotions/voucher-pack/create" }
// `route` is optional — it's only needed for the screenshot phase.
function loadKeys(filePath) {
  const raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  const keys = {};
  for (const [key, value] of Object.entries(raw)) {
    if (typeof value === 'string') {
      keys[key] = { text: value, route: null };
    } else {
      keys[key] = { text: value.text, route: value.route || null };
    }
  }
  return keys;
}

module.exports = { loadKeys };
