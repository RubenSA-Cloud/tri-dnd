import test from 'node:test';
import assert from 'node:assert/strict';
import {
  describeCharacterAttack,
  describeMonsterAttack,
  diceDamageRange,
  doubleDice,
  formatAttackMode,
  formatDiceWithModifier,
  formatHitFormula,
} from '../domain/attackSummary.js';
import { unarmedSlot } from '../domain/weaponSlots.js';

const donChaco = {
  level: 1,
  kind: 'pc',
  abilities: { str: 12, dex: 16, con: 12, int: 10, wis: 10, cha: 10 },
  weapon_proficiencies: ['simple-weapons', 'martial-weapons'],
  rage_bonus: 0,
};

const granGarrote = {
  id: 1,
  name: 'Gran garrote',
  srdIndex: 'greatclub',
  weapon: {
    weaponCategory: 'Simple',
    weaponRange: 'Melee',
    damageDice: '1d8',
    damageType: 'bludgeoning',
    properties: ['two-handed'],
  },
};

test('explica cómo y cuánto pega un arma cuerpo a cuerpo (Gran garrote)', () => {
  const info = describeCharacterAttack(donChaco, granGarrote, {
    geometry: { ranged: false, reach: 1, normalRange: null, longRange: null },
  });
  assert.equal(info.mode, 'Cuerpo a cuerpo · 5 pies');
  assert.equal(info.hitFormula, '1d20 + 3');
  assert.equal(info.hitBreakdown, 'FUE +1 + comp. +2');
  assert.equal(info.damageFormula, '1d8 + 1');
  assert.equal(info.damageType, 'contundente');
  assert.deepEqual(info.damageRange, { min: 2, max: 9, label: '2–9 PG' });
  assert.equal(info.critFormula, '2d8 + 1');
});

test('refleja furia en cuerpo a cuerpo y la quita al lanzar un arma arrojadiza', () => {
  const barbaro = { ...donChaco, abilities: { ...donChaco.abilities, str: 16 }, rage_bonus: 2 };
  const jabalina = {
    id: 2,
    name: 'Jabalina',
    srdIndex: 'javelin',
    weapon: {
      weaponCategory: 'Simple',
      weaponRange: 'Melee',
      damageDice: '1d6',
      damageType: 'piercing',
      properties: ['thrown'],
    },
  };
  const melee = describeCharacterAttack(barbaro, jabalina, {
    thrown: false,
    geometry: { ranged: false, reach: 1, normalRange: null, longRange: null },
  });
  assert.equal(melee.damageFormula, '1d6 + 5');
  assert.match(melee.damageBreakdown, /Furia \+2/);
  assert.equal(melee.damageRange.label, '6–11 PG');

  const thrown = describeCharacterAttack(barbaro, jabalina, {
    thrown: true,
    geometry: { ranged: true, reach: 0, normalRange: 6, longRange: 24, thrown: true },
  });
  assert.equal(thrown.mode, 'Arrojadiza · 30/120 pies');
  assert.equal(thrown.damageFormula, '1d6 + 3');
  assert.doesNotMatch(thrown.damageBreakdown, /Furia/);
});

test('refleja ventaja/desventaja y falta de competencia en la fórmula de impacto', () => {
  const sinComp = { ...donChaco, weapon_proficiencies: ['simple-weapons'] };
  const estoque = {
    id: 3,
    name: 'Estoque',
    srdIndex: 'rapier',
    weapon: {
      weaponCategory: 'Martial',
      weaponRange: 'Melee',
      damageDice: '1d8',
      damageType: 'piercing',
      properties: ['finesse'],
    },
  };
  const info = describeCharacterAttack(sinComp, estoque, { advantage: 'adv' });
  assert.equal(info.hitFormula, '2d20 (mejor) + 3');
  assert.equal(info.hitBreakdown, 'DES +3 (sin comp.)');
  assert.equal(info.damageFormula, '1d8 + 3');
});

test('explica golpe desarmado fijo y de monje con dado', () => {
  const plano = describeCharacterAttack(donChaco, unarmedSlot(donChaco));
  assert.equal(plano.damageFormula, '2');
  assert.equal(plano.damageRange.label, '2 PG fijo');
  assert.equal(plano.critFormula, null);

  const monje = { ...donChaco, unarmed: { modifier: 3, die: '1d4', flat: 4 } };
  const artesMarciales = describeCharacterAttack(monje, unarmedSlot(monje));
  assert.equal(artesMarciales.damageFormula, '1d4 + 3');
  assert.equal(artesMarciales.critFormula, '2d4 + 3');
  assert.equal(artesMarciales.damageRange.label, '4–7 PG');
});

test('explica ataque de monstruo con uno o varios tipos de daño', () => {
  const mordisco = {
    attackBonus: 6,
    geometry: { ranged: false, reach: 2, normalRange: null, longRange: null },
    damageOptions: [
      { parsed: { dice: '2d6', modifier: 4 }, typeName: 'perforante' },
      { parsed: { dice: '1d6', modifier: 0 }, typeName: 'veneno' },
    ],
  };
  const info = describeMonsterAttack(mordisco);
  assert.equal(info.mode, 'Cuerpo a cuerpo · 10 pies');
  assert.equal(info.hitFormula, '1d20 + 6');
  assert.equal(info.damageFormula, '2d6 + 4 perforante + 1d6 veneno');
  assert.equal(info.damageRange.label, '7–22 PG');
  assert.equal(info.critFormula, '4d6 + 4 + 2d6');
});

test('utilidades básicas de dados y formatos', () => {
  assert.equal(doubleDice('1d8'), '2d8');
  assert.equal(formatDiceWithModifier('1d8', -1), '1d8 − 1');
  assert.equal(formatHitFormula(0, 'dis'), '2d20 (peor)');
  assert.deepEqual(diceDamageRange('1d4', -2), { min: 0, max: 2, label: '0–2 PG' });
  assert.equal(formatAttackMode({ ranged: true, normalRange: 16, longRange: 64 }), 'A distancia · 80/320 pies');
});
