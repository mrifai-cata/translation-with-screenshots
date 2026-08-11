const fs = require('fs');
const path = require('path');

const CODE_EXT = new Set(['.js', '.jsx', '.ts', '.tsx']);
const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', 'build', '.next', 'coverage']);

function listFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listFiles(full));
    else if (CODE_EXT.has(path.extname(entry.name))) out.push(full);
  }
  return out;
}

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function lineNumberAt(content, index) {
  return content.slice(0, index).split('\n').length;
}

// Groups a matched file into a screenshot folder name, e.g.
// "src/feat/voucher-pack/index.tsx" -> "feat-voucher-pack"
function featureFolder(repoRoot, filePath) {
  const rel = path.relative(repoRoot, path.dirname(filePath));
  const parts = rel.split(path.sep).filter((p) => p && p !== 'src');
  return parts.join('-') || 'root';
}

// keys: { key: { text, route } } — matches the key as a quoted string
// literal anywhere in the file (i18n call, JSX attr, etc). Broad on purpose;
// it's a starting point for review, not a guarantee of the exact call site.
function findKeyUsage(repoRoot, keys) {
  const files = listFiles(repoRoot);
  const usage = {};
  for (const key of Object.keys(keys)) usage[key] = [];

  const patterns = Object.keys(keys).map((key) => ({
    key,
    re: new RegExp(`(['"\`])${escapeRegExp(key)}\\1`, 'g'),
  }));

  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8');
    for (const { key, re } of patterns) {
      re.lastIndex = 0;
      let m;
      while ((m = re.exec(content))) {
        usage[key].push({ file: path.relative(repoRoot, file), line: lineNumberAt(content, m.index) });
      }
    }
  }
  return usage;
}

// Common i18next call shapes. Broad regex, not an AST parse — good enough to
// flag "keys used in code but missing from the input list".
const KEY_CALL_RES = [
  /\bt\(\s*['"`]([a-zA-Z0-9_.-]+)['"`]/g,
  /i18nKey=["']([a-zA-Z0-9_.-]+)["']/g,
];

function scanAllTranslationKeys(repoRoot) {
  const files = listFiles(repoRoot);
  const found = new Set();
  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8');
    for (const re of KEY_CALL_RES) {
      re.lastIndex = 0;
      let m;
      while ((m = re.exec(content))) found.add(m[1]);
    }
  }
  return found;
}

module.exports = { listFiles, findKeyUsage, scanAllTranslationKeys, featureFolder };
