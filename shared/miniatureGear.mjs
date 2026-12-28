// Contrato visual del borrador y la mesa. Solo salen formas conocidas,
// nunca nombres, identificadores del inventario ni datos de reglas.
const armors = new Map([
  ['padded', 'quilted'], ['padded-armor', 'quilted'],
  ['leather', 'leather'], ['leather-armor', 'leather'],
  ['studded-leather', 'riveted'], ['studded-leather-armor', 'riveted'],
  ['hide', 'pelt'], ['hide-armor', 'pelt'],
  ['chain-shirt', 'mailShirt'],
  ['scale-mail', 'lamellar'],
  ['breastplate', 'cuirass'],
  ['half-plate', 'halfSuit'], ['half-plate-armor', 'halfSuit'],
  ['ring-mail', 'ringed'],
  ['chain-mail', 'mesh'],
  ['splint', 'splinted'], ['splint-armor', 'splinted'],
  ['plate', 'fullSuit'], ['plate-armor', 'fullSuit'],
]);

const blades = new Map([
  ['shortsword','shortBlade'], ['greatsword','greatBlade'],
  ['rapier','duelist'], ['scimitar','curved'], ['longsword','sword'],
]);

function weaponShape(item) {
  if (!item?.weapon) return null;
  const id = typeof item.srdIndex === 'string' ? item.srdIndex : '';
  // Armas arrojadizas ligeras o sin arco propio no deben pintarse como arco y carcaj.
  if (/^(dart|sling|blowgun|net)$/.test(id)) return null;
  if (blades.has(id)) return blades.get(id);
  if (id.includes('crossbow')) return 'crossbow';
  if (id.endsWith('bow')) return 'bow';
  if (/axe|halberd/.test(id)) return 'axe';
  if (/hammer|maul|mace|club|flail|morningstar/.test(id)) return 'hammer';
  if (/spear|javelin|pike|lance|glaive|trident/.test(id)) return 'spear';
  if (id.includes('staff')) return 'staff';
  if (/dagger|knife/.test(id)) return 'dagger';
  if (id.includes('sword')) return 'sword';
  return item.weapon.weaponRange === 'Ranged' ? 'bow' : 'sword';
}

export function visibleGear(inventory) {
  const items = Array.isArray(inventory) ? inventory : [];
  const slot = key => items.find(i => i?.slot === key);
  const body = slot('armadura');
  const category = body?.armor?.category;
  const armor = !body?.armor ? null : ['Light','Medium','Heavy'].includes(category) ? category : 'Medium';
  const armorStyle = armor && armors.get(body.srdIndex);
  const main = slot('mano-principal');
  const both = main?.weapon?.properties?.includes?.('two-handed');
  return {
    armor, ...(armorStyle && { armorStyle }),
    primary: weaponShape(main),
    secondary: both ? null : slot('escudo')?.armor ? 'shield' : weaponShape(slot('mano-secundaria')),
  };
}

// Un grimorio no tiene ranura de mano. El dueño puede mostrarlo expresamente.
export function hasBook(inventory) {
  return Array.isArray(inventory) && inventory.some(i => i?.srdIndex==='spellbook' && (i.qty ?? 1)>0);
}
