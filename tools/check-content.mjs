// Checks the course content: every language has every word, romanization where needed, and proverbs.
// Run from the repo root:  npm run check-content
import { readdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const { UNITS } = await import(pathToFileURL(path.join(root, 'src/content/course.ts')).href);
const { LANGUAGES } = await import(pathToFileURL(path.join(root, 'src/content/languages.ts')).href);

const packs = {};
const dir = path.join(root, 'src/content/langs');
for (const file of readdirSync(dir).filter((f) => f.endsWith('.ts'))) {
  const mod = await import(pathToFileURL(path.join(dir, file)).href);
  for (const [code, pack] of Object.entries(mod)) {
    if (packs[code]) console.error(`✗ ${code} is defined twice (again in ${file})`);
    packs[code] = pack;
  }
}

const NON_LATIN = /[^\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]/u;
const ids = UNITS.flatMap((u) => u.items.map((i) => i.id));
let problems = 0;
const warn = (msg) => {
  problems++;
  console.error('✗ ' + msg);
};

for (const lang of LANGUAGES) {
  const pack = packs[lang.code];
  if (!pack) {
    warn(`${lang.code} (${lang.name}) has no words file`);
    continue;
  }
  for (const id of ids) {
    const v = pack.w[id];
    if (typeof v !== 'string' || !v.trim()) {
      warn(`${lang.code}: missing "${id}"`);
      continue;
    }
    const [text, roman] = v.split('|');
    if (NON_LATIN.test(text) && !roman) warn(`${lang.code}: "${id}" is not in Latin letters but has no romanization`);
    if (v.split('|').length > 2) warn(`${lang.code}: "${id}" has more than one |`);
  }
  for (const id of Object.keys(pack.w)) if (!ids.includes(id)) warn(`${lang.code}: unknown word id "${id}"`);
  // The same answer twice in one unit makes a quiz question with two right answers.
  for (const unit of UNITS) {
    const seen = new Map();
    for (const item of unit.items) {
      const text = (pack.w[item.id] ?? '').split('|')[0].trim().toLowerCase();
      if (seen.has(text)) warn(`${lang.code}: "${item.id}" and "${seen.get(text)}" are both "${text}" in ${unit.title}`);
      seen.set(text, item.id);
    }
  }
  if (!Array.isArray(pack.p) || pack.p.length < 2) warn(`${lang.code}: needs at least 2 proverbs`);
  for (const p of pack.p ?? []) if (p.length !== 3 || p.some((s) => !s?.trim())) warn(`${lang.code}: a proverb is incomplete`);
}
for (const code of Object.keys(packs)) if (!LANGUAGES.some((l) => l.code === code)) warn(`${code} has words but is not in languages.ts`);

const done = LANGUAGES.filter((l) => packs[l.code]).length;
console.log(`${done} of ${LANGUAGES.length} languages, ${ids.length} words each.`);
if (problems) {
  console.error(`${problems} problem(s).`);
  process.exit(1);
}
console.log('Content looks good.');
