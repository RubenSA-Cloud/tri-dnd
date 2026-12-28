import test from 'node:test';
import assert from 'node:assert/strict';
import { appearance, portraits } from './appearance.js';

test('La miniatura usa las ranuras reales sin incluir ni modificar la mochila', () => {
  const inventory = [
    { name: 'Espada larga', slot: 'mano-principal', srdIndex: 'longsword', weapon: {} },
    { name: 'Cota de malla', slot: 'armadura', armor: { category: 'Heavy' } },
    { name: 'Escudo', slot: 'escudo', armor: { category: 'Shield' } },
    { name: 'Espada de repuesto', slot: null, srdIndex: 'longsword', weapon: {} },
  ];
  const before = structuredClone(inventory);
  const look = appearance({ inventory });
  assert.equal(look.visual.primary, 'sword');
  assert.equal(look.visual.secondary, 'shield');
  assert.equal(look.visual.armor, 'Heavy');
  assert.equal(look.gear.length, 3);
  assert.deepEqual(inventory, before);
});

test('El equipo propio conserva el nombre y utiliza el modelo de su categoría', () => {
  const look = appearance({ inventory: [{
    name: 'Aliento del viento', slot: 'mano-principal',
    weapon: { weaponRange: 'Ranged', properties: ['two-handed'] },
  }] });
  assert.equal(look.gear[0].name, 'Aliento del viento');
  assert.equal(look.gear[0].label, 'Dos manos');
  assert.equal(look.visual.primary, 'bow');
  assert.equal(look.visual.secondary, undefined);
});

test('Un borrador sin equipo y un retrato personalizado tienen alternativa visual', () => {
  assert.deepEqual(appearance({}).gear, []);
  const sources = portraits({ avatar_path: '/uploads/retrato.png', class_index: 'wizard' });
  assert.equal(sources[0], '/uploads/retrato.png');
  assert.match(sources[1], /wizard-gen.webp$/);
  assert.match(sources[2], /wizard.svg$/);
});

test('el borrador sigue el inventario actual aunque la respuesta anterior aún tenga otro equipo', () => {
  const visual = { armor:'Heavy', armorStyle:'fullSuit', primary:'sword', secondary:'shield' };
  const inventory = [
    { slot:'armadura', srdIndex:'half-plate-armor', armor:{ category:'Medium' } },
    { slot:'mano-principal', srdIndex:'rapier', weapon:{} },
    { slot:null, srdIndex:'spellbook', qty:1 },
  ];
  const next=appearance({ visual,inventory }).visual;
  assert.equal(next.armorStyle,'halfSuit');
  assert.equal(next.armor,'Medium');
  assert.equal(next.primary,'duelist');
  assert.equal(next.secondary,undefined);
  assert.equal(next.canShowBook,true);
  const empty=appearance({ visual,inventory:[] }).visual;
  assert.equal(empty.armor,null);
  assert.equal(empty.armorStyle,undefined);
  assert.equal(empty.primary,null);
  assert.equal(empty.canShowBook,false);
});
