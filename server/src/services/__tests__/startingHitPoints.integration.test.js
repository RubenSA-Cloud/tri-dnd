// Los PG con los que nace un PJ los pone el servidor al terminar la ficha
// (#62). Se prueba contra el servidor real porque lo que importa es que una
// petición hecha a mano no pueda elegirlos.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import Database from 'better-sqlite3';
import { startTestServer, registerUser, apiFetch } from './helpers/liveServer.js';

const abilities = (con) => ({ str: 15, dex: 12, con, int: 10, wis: 10, cha: 8 });

test('el servidor fija los PG iniciales al completar la ficha', { timeout: 30000 }, async () => {
  const server = await startTestServer();
  const db = new Database(path.join(server.dataDir, 'tri-dnd.db'));
  try {
    db.prepare("INSERT INTO srd_entries (category, idx, name_en, data) VALUES ('classes', 'fighter', 'Fighter', ?)")
      .run(JSON.stringify({ index: 'fighter', hit_die: 10, proficiencies: [] }));
    const cookie = await registerUser(server.baseUrl, { username: 'gorka', displayName: 'Gorka' });
    const create = async (body) => (await apiFetch(server.baseUrl, cookie, 'POST', '/api/characters', body)).body.character.id;
    const put = async (id, body) => {
      const response = await apiFetch(server.baseUrl, cookie, 'PUT', `/api/characters/${id}`, body);
      assert.equal(response.status, 200, JSON.stringify(response.body));
      return response.body.character;
    };
    const hp = ({ hp_max: max, hp_current: current }) => [max, current];
    const base = { class_index: 'fighter', race_index: 'human' };

    // Recorrido del asistente: la CON cambia en el borrador y manda la última.
    const guiado = await create({ name: 'Guiado' });
    await put(guiado, { ...base, abilities: abilities(10) });
    await put(guiado, { abilities: abilities(14) });
    assert.deepEqual(hp(await put(guiado, { status: 'complete' })), [12, 12], 'd10 + 2 de CON');

    // PG inventados, antes y en la propia petición de cierre.
    const inflado = await create({ name: 'Inflado' });
    await put(inflado, { ...base, abilities: abilities(14), hp_max: 999, hp_current: 999 });
    assert.deepEqual(hp(await put(inflado, { status: 'complete', hp_max: 500, hp_current: 1 })), [12, 12]);

    // Ruta directa: todo en una sola petición, sin pasar por el asistente.
    const directo = await create({ name: 'Directo' });
    assert.deepEqual(hp(await put(directo, { ...base, abilities: abilities(16), hp_max: 999, status: 'complete' })), [13, 13]);

    // Aunque la mesa empiece más arriba, la ficha nace a nivel 1: los demás PG
    // llegan con cada subida.
    const userId = db.prepare("SELECT id FROM users WHERE username = 'gorka'").get().id;
    const campaignId = Number(db.prepare("INSERT INTO campaigns (name, dm_user_id, invite_code, starting_level) VALUES ('Mesa', ?, 'PG62', 3)")
      .run(userId).lastInsertRowid);
    db.prepare("INSERT INTO campaign_members (campaign_id, user_id, role) VALUES (?, ?, 'dm')").run(campaignId, userId);
    const veterano = await create({ name: 'Veterano' });
    const cerrado = await put(veterano, { ...base, abilities: abilities(14), campaign_id: campaignId, status: 'complete' });
    assert.equal(cerrado.level, 1);
    assert.deepEqual(hp(cerrado), [12, 12]);

    // Guardar otra vez una ficha terminada no la cura ni recalcula nada.
    await put(guiado, { hp_current: 5 });
    assert.deepEqual(hp(await put(guiado, { status: 'complete', notes: 'Herido' })), [12, 5]);

    // Las fichas del DM conservan sus PG a mano.
    const pnj = await create({ name: 'Tabernera', kind: 'boss', dm_category: 'pnj' });
    assert.deepEqual(hp(await put(pnj, { hp_max: 77, hp_current: 70 })), [77, 70]);
  } finally {
    db.close();
    await server.stop();
  }
});
