#!/usr/bin/env node
/** node tools/s2s-i18n/validate.cjs <strings.json> <dict.json>: every string translated, numbered tags and {slots} kept. */
const fs = require('fs');
const [stringsFile, dictFile] = process.argv.slice(2);
const strings = JSON.parse(fs.readFileSync(stringsFile, 'utf8'));
const dict = JSON.parse(fs.readFileSync(dictFile, 'utf8'));
const marks = s => (s.match(/<\/?\d+\/?>|\{\w+\}|&\w+;/g) || []).sort().join(' ');
let bad = 0;
for (const s of strings) {
    if (!dict[s]) { bad++; console.log(`MISSING: ${s.slice(0, 90)}`); continue; }
    if (marks(s) !== marks(dict[s])) { bad++; console.log(`TAGS/SLOTS DIFFER: ${s.slice(0, 90)}\n   en: ${marks(s)}\n   tr: ${marks(dict[s])}`); }
}
const extra = Object.keys(dict).filter(k => !strings.includes(k));
if (extra.length) console.log(`${extra.length} entries are not in the string list (kept, unused)`);
console.log(bad ? `${bad} problems` : `ok: ${strings.length} strings`);
process.exit(bad ? 1 : 0);
