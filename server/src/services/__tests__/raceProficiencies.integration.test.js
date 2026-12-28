// Competencias a elegir de la especie (#58), de la sincronización a la API.
// sync-srd corre de verdad, dos veces, contra una API local con lo justo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import Database from 'better-sqlite3';
import { startTestServer, registerUser, apiFetch } from './helpers/liveServer.js';

const run = promisify(execFile);
const serverDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');

const reference = (index, name) => ({ option_type: 'reference', item: { index, name } });
const choose = (count, ...options) => ({ choose: count, type: 'proficiencies', from: { option_set_type: 'options_array', options } });
const stealth = reference('skill-stealth', 'Skill: Stealth');
const arcana = reference('skill-arcana', 'Skill: Arcana');

const CATALOG = {
  races: [
    { index: 'half-elf', name: 'Half-Elf', traits: [{ index: 'darkvision' }, { index: 'skill-versatility' }] },
    { index: 'human', name: 'Human', traits: [] },
    // Forma antigua de la API: la elección en la propia especie.
    { index: 'dwarf', name: 'Dwarf', traits: [], starting_proficiency_options: choose(1, reference('smiths-tools', "Smith's Tools")) },
  ],
  traits: [
    { index: 'darkvision', name: 'Darkvision', desc: ['You can see in the dark.'] },
    // La opción repetida comprueba que no se ofrece dos veces.
    { index: 'skill-versatility', name: 'Skill Versatility', desc: ['Two skills.'], proficiency_choices: choose(2, stealth, arcana, stealth) },
  ],
  proficiencies: [
    { index: 'skill-stealth', name: 'Skill: Stealth', type: 'Skills' },
    { index: 'skill-arcana', name: 'Skill: Arcana', type: 'Skills' },
  ],
};

async function startFakeApi() {
  const api = http.createServer((req, res) => {
    const [, , , category, index] = req.url.split('/');
    const entries = CATALOG[category] ?? [];
    const body = index
      ? entries.find((entry) => entry.index === index)
      : { results: entries.map((entry) => ({ index: entry.index, name: entry.name, url: `/api/2014/${category}/${entry.index}` })) };
    res.writeHead(body ? 200 : 404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(body ?? {}));
  });
  await new Promise((resolve) => api.listen(0, '127.0.0.1', resolve));
  return api;
}

test('la especie expone sus competencias a elegir y resincronizar no duplica', { timeout: 30000 }, async () => {
  const api = await startFakeApi();
  const server = await startTestServer();
  const db = new Database(path.join(server.dataDir, 'tri-dnd.db'), { readonly: true });
  try {
    const sync = () => run(process.execPath, ['scripts/sync-srd.js'], {
      cwd: serverDir,
      env: { ...process.env, TRIDND_DATA_DIR: server.dataDir, TRIDND_SRD_API: `http://127.0.0.1:${api.address().port}` },
    });
    const cookie = await registerUser(server.baseUrl, { username: 'lia', displayName: 'Lia' });
    const get = async (url) => {
      const response = await apiFetch(server.baseUrl, cookie, 'GET', url);
      assert.equal(response.status, 200, JSON.stringify(response.body));
      return response.body;
    };
    const choices = async (race) => (await get(`/api/srd/races/${race}`)).data.proficiency_choices_resolved;
    const snapshot = async () => ({
      rows: db.prepare('SELECT COUNT(*) AS n FROM srd_entries').get().n,
      indexed: db.prepare('SELECT COUNT(*) AS n FROM srd_fts').get().n,
      halfElf: await choices('half-elf'),
      search: await get('/api/srd/buscar?q=semielfo'),
    });

    await sync();
    const first = await snapshot();
    assert.equal(first.halfElf.length, 1);
    const [versatility] = first.halfElf;
    assert.equal(versatility.trait.index, 'skill-versatility');
    assert.equal(versatility.choose, 2, 'el semielfo elige dos');
    assert.deepEqual(versatility.options.map(({ index, skill }) => [index, skill]),
      [['skill-stealth', 'stealth'], ['skill-arcana', 'arcana']]);
    assert.match(versatility.options[0].name, /Sigilo/, 'con el nombre en español del compendio');

    assert.deepEqual(await choices('human'), [], 'una especie sin opciones no ofrece nada');
    assert.deepEqual(await choices('dwarf'), [
      { trait: null, choose: 1, options: [{ index: 'smiths-tools', name: "Smith's Tools", skill: null }] },
    ]);

    assert.ok(JSON.stringify(first.search).includes('half-elf'), 'la búsqueda encuentra la especie');
    assert.equal(first.rows, first.indexed);

    await sync();
    assert.deepEqual(await snapshot(), first, 'la segunda sincronización deja lo mismo');
  } finally {
    db.close();
    await server.stop();
    await new Promise((resolve) => api.close(resolve));
  }
});
