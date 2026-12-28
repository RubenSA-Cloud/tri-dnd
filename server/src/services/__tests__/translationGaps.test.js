import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import Database from 'better-sqlite3';
import { translationGaps } from '../translationGaps.js';

const run = promisify(execFile);
const serverDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');

test('cuenta huecos de nombre y descripción y detecta claves huérfanas', () => {
  const entries = [
    { category: 'feats', idx: 'completa', data: { desc: ['Text'] } },
    { category: 'feats', idx: 'sin-clave', data: { desc: ['Text'] } },
    { category: 'feats', idx: 'solo-nombre', data: { desc: 'Text' } },
    { category: 'feats', idx: 'nombre-vacio', data: { desc: [] } },
    { category: 'traits', idx: 'rasgo', data: {} },
  ];
  const translations = {
    feats: {
      completa: { name: 'Completa', desc: ['Texto'] },
      'solo-nombre': { name: 'Solo nombre', desc: [''] },
      'nombre-vacio': { name: '  ' },
      retirada: { name: 'Retirada' },
    },
  };
  assert.deepEqual(translationGaps(entries, translations, ['feats', 'traits', 'backgrounds']), [
    {
      category: 'feats',
      total: 4,
      withoutName: ['sin-clave', 'nombre-vacio'],
      withoutDesc: ['sin-clave', 'solo-nombre'],
      orphans: ['retirada'],
    },
    { category: 'traits', total: 1, withoutName: ['rasgo'], withoutDesc: [], orphans: [] },
    { category: 'backgrounds', total: 0, withoutName: [], withoutDesc: [], orphans: [] },
  ]);
});

test('el comando lee la base sin modificarla y avisa si está vacía', async () => {
  const dataDir = await fs.mkdtemp(path.join(os.tmpdir(), 'tridnd-gaps-'));
  const report = (...args) => run(process.execPath, ['scripts/srd-pendientes.js', ...args], {
    cwd: serverDir,
    env: { ...process.env, TRIDND_DATA_DIR: dataDir, JWT_SECRET: 'secreto-de-prueba' },
  });
  try {
    await assert.rejects(report(), /npm run sync-srd/);

    const file = path.join(dataDir, 'tri-dnd.db');
    const db = new Database(file);
    db.exec('CREATE TABLE srd_entries (category TEXT, idx TEXT, name_en TEXT, name_es TEXT, desc_es TEXT, data TEXT)');
    const insert = db.prepare('INSERT INTO srd_entries (category, idx, name_en, data) VALUES (?, ?, ?, ?)');
    insert.run('conditions', 'blinded', 'Blinded', JSON.stringify({ desc: ['Text'] }));
    insert.run('traits', 'rasgo-inventado', 'Made-up trait', JSON.stringify({ desc: ['Text'] }));
    db.close();
    const before = await fs.readFile(file);

    const gaps = JSON.parse((await report('--json')).stdout);
    const find = (category) => gaps.find((gap) => gap.category === category);
    assert.deepEqual(find('traits').withoutName, ['rasgo-inventado']);
    assert.deepEqual(find('conditions').withoutName, [], 'cegado ya está en es.json');
    assert.ok(find('conditions').orphans.length > 0, 'las demás condiciones no están en esta muestra');

    const { stdout } = await report('--detalle');
    assert.match(stdout, /^traits +1 +1 +1 +0$/m);
    assert.match(stdout, /rasgo-inventado/);
    assert.deepEqual(await fs.readFile(file), before, 'la base queda byte a byte igual');
  } finally {
    await fs.rm(dataDir, { recursive: true, force: true });
  }
});
