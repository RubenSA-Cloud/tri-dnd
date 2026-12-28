// Informe de lo que falta por traducir del compendio (#103). Solo lee: abre
// SQLite en modo lectura y no llama a la API. Uso, desde la raíz:
//   npm run srd:pendientes                 recuento por categoría
//   npm run srd:pendientes -- --detalle    además, los índices de cada hueco
//   npm run srd:pendientes -- --json       lo mismo, para otras herramientas
import fs from 'node:fs';
import Database from 'better-sqlite3';
import { DB_PATH } from '../src/config.js';
import { SRD_CATEGORY_KEYS } from '../src/services/srdShape.js';
import { translationGaps } from '../src/services/translationGaps.js';

function readEntries() {
  if (!fs.existsSync(DB_PATH)) return [];
  const db = new Database(DB_PATH, { readonly: true });
  try {
    if (!db.prepare("SELECT 1 FROM sqlite_master WHERE name = 'srd_entries'").get()) return [];
    return db.prepare('SELECT category, idx, data FROM srd_entries ORDER BY category, idx').all()
      .map((row) => ({ ...row, data: JSON.parse(row.data) }));
  } finally {
    db.close();
  }
}

const COLUMNS = [
  ['Sin nombre', 'withoutName'],
  ['Sin descripción', 'withoutDesc'],
  ['Huérfanas', 'orphans'],
];

function printTable(gaps) {
  const rows = gaps.map((gap) => [gap.category, gap.total, ...COLUMNS.map(([, key]) => gap[key].length)]);
  const totals = ['TOTAL', ...rows[0].slice(1).map((_, column) => rows.reduce((sum, row) => sum + row[column + 1], 0))];
  const table = [['Categoría', 'Entradas', ...COLUMNS.map(([label]) => label)], ...rows, totals];
  const widths = table[0].map((_, column) => Math.max(...table.map((row) => String(row[column]).length)));
  for (const row of table) {
    console.log(row.map((cell, column) => (column ? String(cell).padStart(widths[column]) : cell.padEnd(widths[column]))).join('  '));
  }
}

function printDetail(gaps) {
  for (const gap of gaps) {
    for (const [label, key] of COLUMNS) {
      if (gap[key].length) console.log(`\n${gap.category} · ${label} (${gap[key].length})\n  ${gap[key].join(', ')}`);
    }
  }
}

const entries = readEntries();
if (!entries.length) {
  console.error('El compendio está vacío: ejecuta antes «npm run sync-srd».');
  process.exit(1);
}
const translations = JSON.parse(fs.readFileSync(new URL('../data/translations/es.json', import.meta.url), 'utf8'));
const gaps = translationGaps(entries, translations, SRD_CATEGORY_KEYS);

if (process.argv.includes('--json')) {
  console.log(JSON.stringify(gaps, null, 2));
} else {
  printTable(gaps);
  if (process.argv.includes('--detalle')) printDetail(gaps);
}
