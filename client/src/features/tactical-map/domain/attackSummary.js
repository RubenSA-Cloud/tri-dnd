// Desglose legible de un ataque en el tablero: cómo impacta (d20, característica,
// competencia, alcance/modo y ventaja) y cuánto daño hace (dados, modificador,
// furia, tipo, rango mínimo–máximo y crítico).
//
// Vive en domain/ para poder probarlo sin montar React y reutilizarlo tanto en
// el panel de personaje (AttackPanel) como en el de monstruo (MonsterAttackPanel).

import {
  ABILITIES,
  DAMAGE_TYPE_NAMES,
  abilityModifier,
  formatModifier,
  proficiencyBonus,
  weaponAbility,
  weaponAttackBonus,
  weaponDamageModifier,
} from '../../../lib/dnd.js';
import { isProficientWithWeapon } from '../../../lib/proficiency.js';

const ABILITY_SHORT = Object.fromEntries(ABILITIES.map((a) => [a.key, a.short]));

export function parseDiceSpec(dice) {
  const match = /^\s*(\d+)\s*d\s*(\d+)\s*$/i.exec(String(dice ?? ''));
  if (!match) return null;
  const count = Number(match[1]);
  const sides = Number(match[2]);
  if (count <= 0 || sides <= 0) return null;
  return { count, sides };
}

export function formatDiceWithModifier(dice, modifier = 0) {
  if (!dice) return String(modifier);
  if (!modifier) return dice;
  return `${dice} ${modifier > 0 ? '+' : '−'} ${Math.abs(modifier)}`;
}

export function doubleDice(dice) {
  const parsed = parseDiceSpec(dice);
  if (!parsed) return null;
  return `${parsed.count * 2}d${parsed.sides}`;
}

export function diceDamageRange(dice, modifier = 0) {
  const parsed = parseDiceSpec(dice);
  if (!parsed) return null;
  const min = Math.max(0, parsed.count + modifier);
  const max = Math.max(0, parsed.count * parsed.sides + modifier);
  return { min, max, label: min === max ? `${min} PG` : `${min}–${max} PG` };
}

export function formatAttackMode(geometry, { thrown = false } = {}) {
  if (!geometry) return 'Cuerpo a cuerpo · 5 pies';
  if (geometry.ranged || thrown) {
    const normal = (geometry.normalRange ?? 0) * 5;
    const long = (geometry.longRange ?? geometry.normalRange ?? 0) * 5;
    const prefix = thrown || geometry.thrown ? 'Arrojadiza' : 'A distancia';
    if (normal <= 0) return prefix;
    return long > normal ? `${prefix} · ${normal}/${long} pies` : `${prefix} · ${normal} pies`;
  }
  const reachFeet = (geometry.reach ?? 1) * 5;
  return `Cuerpo a cuerpo · ${reachFeet} pies`;
}

export function formatHitFormula(bonus, advantage = 'none') {
  const die = advantage === 'adv' ? '2d20 (mejor)' : advantage === 'dis' ? '2d20 (peor)' : '1d20';
  if (!bonus) return die;
  return `${die} ${bonus > 0 ? '+' : '−'} ${Math.abs(bonus)}`;
}

/**
 * Explica cómo y cuánto pega un ataque de personaje (arma equipada o golpe desarmado).
 */
export function describeCharacterAttack(character, row, { thrown = false, geometry = null, advantage = 'none' } = {}) {
  const mode = formatAttackMode(geometry ?? row.geometry, { thrown });

  if (row.unarmed) {
    const strMod = abilityModifier(character?.abilities?.str ?? 10);
    const prof = proficiencyBonus(character?.level ?? 1);
    const mod = row.modifier ?? strMod;
    const hitBonus = row.attackBonus ?? mod + prof;
    const abilityLabel = mod !== strMod ? 'DES' : 'FUE';
    const hitBreakdown = `${abilityLabel} ${formatModifier(mod)} + comp. ${formatModifier(prof)}`;

    if (row.die) {
      const damageFormula = formatDiceWithModifier(row.die, mod);
      const critDice = doubleDice(row.die);
      const critFormula = critDice ? formatDiceWithModifier(critDice, mod) : null;
      return {
        mode,
        hitBonus,
        hitFormula: formatHitFormula(hitBonus, advantage),
        hitBreakdown,
        damageFormula,
        damageType: 'contundente',
        damageRange: diceDamageRange(row.die, mod),
        damageBreakdown: mod !== 0 ? `${row.die} + ${abilityLabel} ${formatModifier(mod)}` : row.die,
        critFormula,
        critRange: critDice ? diceDamageRange(critDice, mod) : null,
      };
    }

    const total = Math.max(0, row.damageTotal ?? Math.max(1, 1 + strMod));
    return {
      mode,
      hitBonus,
      hitFormula: formatHitFormula(hitBonus, advantage),
      hitBreakdown,
      damageFormula: String(total),
      damageType: 'contundente',
      damageRange: { min: total, max: total, label: `${total} PG fijo` },
      damageBreakdown: `1 + FUE ${formatModifier(strMod)}`,
      critFormula: null,
      critRange: null,
    };
  }

  const weapon = row.weapon;
  const abilityKey = weaponAbility(character, weapon);
  const abilityShort = ABILITY_SHORT[abilityKey] ?? 'FUE';
  const abilityMod = abilityModifier(character?.abilities?.[abilityKey] ?? 10);
  const prof = proficiencyBonus(character?.level ?? 1);
  const proficient =
    character.kind === 'boss' ||
    isProficientWithWeapon(character.weapon_proficiencies, row.srdIndex, weapon.weaponCategory);
  const hitBonus = weaponAttackBonus(character, row);
  const hitBreakdown = proficient
    ? `${abilityShort} ${formatModifier(abilityMod)} + comp. ${formatModifier(prof)}`
    : `${abilityShort} ${formatModifier(abilityMod)} (sin comp.)`;

  const dmgMod = weaponDamageModifier(character, weapon, { thrown });
  const rageBonus = abilityKey === 'str' && !thrown ? character.rage_bonus ?? 0 : 0;
  const damageDice = weapon.damageDice;
  const damageFormula = formatDiceWithModifier(damageDice, dmgMod);
  const damageType = DAMAGE_TYPE_NAMES[weapon.damageType] ?? '';
  const damageRange = diceDamageRange(damageDice, dmgMod);

  const damagePieces = [damageDice];
  if (abilityMod !== 0) damagePieces.push(`${abilityShort} ${formatModifier(abilityMod)}`);
  if (rageBonus > 0) damagePieces.push(`Furia ${formatModifier(rageBonus)}`);
  const damageBreakdown = damagePieces.join(' + ');

  const critDice = doubleDice(damageDice);
  const critFormula = critDice ? formatDiceWithModifier(critDice, dmgMod) : null;

  return {
    mode,
    hitBonus,
    hitFormula: formatHitFormula(hitBonus, advantage),
    hitBreakdown,
    damageFormula,
    damageType,
    damageRange,
    damageBreakdown,
    critFormula,
    critRange: critDice ? diceDamageRange(critDice, dmgMod) : null,
  };
}

/**
 * Explica cómo y cuánto pega un ataque de monstruo (del SRD con variantes).
 */
export function describeMonsterAttack(row, { geometry = null, advantage = 'none' } = {}) {
  const mode = formatAttackMode(geometry ?? row.geometry);
  const hitBonus = row.attackBonus ?? 0;
  const hitFormula = formatHitFormula(hitBonus, advantage);
  const options = row.damageOptions ?? [];

  if (options.length === 0) {
    return {
      mode,
      hitBonus,
      hitFormula,
      hasDamage: false,
      damageFormula: '',
      damageRange: null,
      critFormula: null,
    };
  }

  let totalMin = 0;
  let totalMax = 0;
  const formulaParts = [];
  const critParts = [];

  for (const opt of options) {
    const dice = opt.parsed?.dice;
    const mod = opt.parsed?.modifier ?? 0;
    const formula = formatDiceWithModifier(dice, mod);
    const typeLabel = opt.typeName ? ` ${opt.typeName}` : '';
    formulaParts.push(`${formula}${typeLabel}`);

    const range = diceDamageRange(dice, mod);
    if (range) {
      totalMin += range.min;
      totalMax += range.max;
    }

    const critDice = doubleDice(dice);
    if (critDice) {
      critParts.push(formatDiceWithModifier(critDice, mod));
    }
  }

  return {
    mode,
    hitBonus,
    hitFormula,
    hasDamage: true,
    damageFormula: formulaParts.join(' + '),
    damageRange: {
      min: totalMin,
      max: totalMax,
      label: totalMin === totalMax ? `${totalMin} PG` : `${totalMin}–${totalMax} PG`,
    },
    critFormula: critParts.length > 0 ? critParts.join(' + ') : null,
  };
}
