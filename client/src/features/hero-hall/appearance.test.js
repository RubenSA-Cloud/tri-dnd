import test from 'node:test';
import assert from 'node:assert/strict';
import { appearance, portraits } from './appearance.js';
import { starterGarmentCuts, starterHeadOptions, starterPaint } from './wardrobe.js';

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

test('dardos y armas arrojadizas ligeras de un monje no se pintan como arco y carcaj', () => {
  const look = appearance({
    class_index: 'monk',
    race_index: 'elf',
    inventory: [
      { name: 'Dardo', slot: 'mano-principal', srdIndex: 'dart', weapon: { weaponRange: 'Ranged' } },
      { name: 'Honda', slot: 'mano-secundaria', srdIndex: 'sling', weapon: { weaponRange: 'Ranged' } },
    ],
  });
  assert.equal(look.visual.primary, null);
  assert.equal(look.visual.secondary, undefined);
});

test('el creador limita el atuendo inicial a prendas humildes de nivel 1', () => {
  const monkChest = starterGarmentCuts('monk', null, 'chest');
  const monkShoulders = starterGarmentCuts('monk', null, 'shoulders');
  const monkCuffs = starterGarmentCuts('monk', null, 'cuffs');
  assert.deepEqual(Object.keys(monkChest), ['bare','plain','lace','wrap','jerkin','mantlelet','tunic']);
  assert.deepEqual(Object.keys(monkShoulders), ['none']);
  assert.deepEqual(Object.keys(monkCuffs), ['none', 'wraps']);

  const fighterChest = starterGarmentCuts('fighter', null, 'chest');
  const fighterShoulders = starterGarmentCuts('fighter', null, 'shoulders');
  assert.equal(fighterChest.fluted, undefined);
  assert.equal(fighterChest.scales, undefined);
  assert.deepEqual(Object.keys(fighterShoulders), ['none', 'round']);

  const wizardSkirt = starterGarmentCuts('wizard', null, 'skirt');
  assert.ok(wizardSkirt.robe);
  assert.equal(wizardSkirt.tails, undefined);

  const allHeads = { auto: 'Automática', open: 'Descubierta', helmet: 'Casco nasal', visor: 'Yelmo cerrado', hood: 'Capucha' };
  const monkHeads = starterHeadOptions('monk', null, allHeads);
  assert.deepEqual(Object.keys(monkHeads), ['auto', 'open', 'hood']);

  const fighterHeads = starterHeadOptions('fighter', null, allHeads);
  assert.ok(fighterHeads.helmet);
  assert.equal(fighterHeads.visor, undefined);

  // Si ya hay un valor guardado previamente, se conserva para no romper fichas existentes.
  const preserved = starterHeadOptions('monk', null, allHeads, 'visor');
  assert.ok(preserved.visor);

  // La plantilla inicial de nivel 1 nace con piel visible, sin camisa, puños, capa, hombreras, casco ni distintivos.
  const starterMonk = starterPaint('monk');
  assert.equal(starterMonk.chest, 'bare');
  assert.equal(starterMonk.cuffs, 'none');
  assert.equal(starterMonk.shoulders, 'none');
  assert.equal(starterMonk.cloak, 'none');
  assert.equal(starterMonk.head, 'open');
  assert.equal(starterMonk.mantle, 'none');
  assert.equal(starterMonk.motif, 'none');
  assert.equal(starterMonk.memento, 'none');
  assert.equal(starterMonk.skirt, 'short');
  assert.equal(starterPaint('wizard').skirt, 'robe');
});
