#!/usr/bin/env node
/**
 * content/rates/*.json  ->  src/data/rates.json
 *
 * Har file ek category hai:
 *   banks.json  -> FD (banks[] with rates{1y,2y,3y,5y})
 *   <id>.json   -> { id, title, items: [{ name, sub, highlight, score, details[] }] }
 *
 * Naya category add karna ho to content/rates/ me nayi file daal do - app khud utha lega.
 *
 *   node scripts/build-rates.mjs
 */
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const RATES = path.join(ROOT, 'content', 'rates');
const OUT = path.join(ROOT, 'src', 'data', 'rates.json');

const readJson = async (p) => JSON.parse(await readFile(p, 'utf8'));
const stamp = new Date().toISOString().slice(0, 10);

const files = (await readdir(RATES)).filter((f) => f.endsWith('.json') && f !== 'govt.json').sort();
const categories = [];

const ICONS = { banks: 'bank', cards: 'card', loans: 'home', savings: 'piggy', insurance: 'shield' };
const ORDER = ['banks', 'cards', 'loans', 'savings', 'insurance'];

for (const file of files) {
  const id = path.basename(file, '.json');
  const data = await readJson(path.join(RATES, file));

  // ---- banks: FD rows
  if (Array.isArray(data.banks)) {
    const rows = data.banks.map((b) => {
      const r = b.rates || {};
      const nums = Object.values(r).filter((x) => typeof x === 'number');
      const best = nums.length ? Math.max(...nums) : 0;
      return {
        id: b.id || b.name,
        name: b.name,
        sub: (b.type || 'Bank') + (b.minDeposit ? ' · Min Rs ' + b.minDeposit : ''),
        highlight: best ? best + '%' : '',
        score: best,
        rate: best,
        min: b.minDeposit || 0,
        details: Object.keys(r).map((k) => ({ label: k.toUpperCase(), value: r[k] + '%' })),
        url: b.url || ''
      };
    }).sort((a, b) => b.score - a.score);

    categories.push({
      id: 'fd', name: data.title || 'FD', icon: 'bank', unit: 'percent',
      sortBy: 'score', sortDir: 'desc',
      columns: [{ key: 'rate', label: 'Rate', type: 'percent' }, { key: 'min', label: 'Min amount', type: 'money' }],
      rows
    });
    continue;
  }

  // ---- generic items file
  const items = Array.isArray(data.items) ? data.items : [];
  if (!items.length) continue;
  const dir = data.sortDir === 'asc' ? 'asc' : 'desc';
  const rows = items.map((it) => ({
    id: it.id || it.name,
    name: it.name,
    sub: it.sub || '',
    highlight: it.highlight || '',
    score: typeof it.score === 'number' ? it.score : 0,
    rate: typeof it.score === 'number' ? it.score : 0,
    min: 0,
    details: it.details || [],
    url: it.url || ''
  })).sort((a, b) => (dir === 'asc' ? a.score - b.score : b.score - a.score));

  categories.push({
    id,
    name: data.title || id.charAt(0).toUpperCase() + id.slice(1),
    icon: ICONS[id] || 'tag',
    unit: 'text',
    sortBy: 'score',
    sortDir: dir,
    columns: [{ key: 'highlight', label: 'Best', type: 'text' }],
    rows
  });
}

// order: fd pehle, phir known, phir naye
categories.sort((a, b) => {
  const ai = a.id === 'fd' ? -1 : ORDER.indexOf(a.id);
  const bi = b.id === 'fd' ? -1 : ORDER.indexOf(b.id);
  const av = ai === -1 ? -1 : (ai === -1 ? 0 : ai);
  const bv = bi === -1 ? -1 : bi;
  if (av === bv) return a.name.localeCompare(b.name);
  return av - bv;
});

const out = { version: 1, updatedOn: stamp, categories };
await mkdir(path.dirname(OUT), { recursive: true });
await writeFile(OUT, JSON.stringify(out, null, 2) + '\n');
console.log('rates.json: ' + categories.length + ' categories, ' + categories.reduce((n, c) => n + c.rows.length, 0) + ' rows');
for (const c of categories) console.log('  ' + c.name + ': ' + c.rows.length + ' rows');
