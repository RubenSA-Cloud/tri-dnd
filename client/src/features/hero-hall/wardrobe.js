import { starterShirts } from '../../../../shared/miniatureLooks.mjs';
import { classDetails } from '../../../../shared/classDetails.mjs';

// Los cortes y tintes se resuelven desde la clase y la armadura visible.
// En la ficha solo se guardan las excepciones elegidas por el jugador.
export const garments = {
  chest: { title:'Torso', cuts:{ ...starterShirts, strap:'Bandolera', cross:'Arnés cruzado', tunic:'Cruzado', vest:'Jubón', herald:'Heráldico', scales:'Escamas', fluted:'Acanalado' } },
  shoulders: { title:'Hombros', cuts:{ none:'Sin hombreras', round:'Redondas', layered:'Escalonadas', fur:'Pieles', leaf:'Hojas', puff:'Abullonadas', spire:'Puntas' } },
  collar: { title:'Cuello', cuts:{ simple:'Bajo', scarf:'Pañuelo', high:'Alzado', ruff:'Gola', chain:'Medallón' } },
  cloak: { title:'Capa', cuts:{ none:'Sin capa', long:'Larga', short:'Corta', side:'De un lado', torn:'Desgarrada' } },
  cuffs: { title:'Puños', cuts:{ none:'Sin puños', guards:'Brazales', wraps:'Vendas', bell:'Acampanados', bands:'Anillas' } },
  belt: { title:'Cintura', cuts:{ buckle:'Hebilla', bags:'Bolsas', sash:'Fajín', jewel:'Joya' } },
  skirt: { title:'Faldón', cuts:{ short:'Corto', tabard:'Tabardo', robe:'Túnica larga', tails:'Levita', petals:'En picos', strips:'Tiras' } },
  boots: { title:'Botas', cuts:{ fitted:'Ajustadas', folded:'Con vuelta', wrapped:'Vendadas', ridge:'Reforzadas' } },
};

export const garmentDyes = ['wine','ochre','pine','sea','indigo','ivory','coal','chestnut','silver','copper','gold'];

const CLASS_ARMOR_TIER = {
  fighter: 'Heavy', paladin: 'Heavy',
  barbarian: 'Medium', cleric: 'Medium', druid: 'Medium', ranger: 'Medium',
  bard: 'Light', rogue: 'Light', warlock: 'Light',
  monk: 'None', wizard: 'None', sorcerer: 'None',
};

const TIER_RANK = { None: 0, Light: 1, Medium: 2, Heavy: 3 };

function effectiveArmorTier(style, armor) {
  const byClass = CLASS_ARMOR_TIER[style] ?? 'Light';
  const byGear = TIER_RANK[armor] != null ? armor : 'None';
  return TIER_RANK[byGear] > TIER_RANK[byClass] ? byGear : byClass;
}

const CASTER_ROBE_CLASSES = new Set(['wizard', 'sorcerer', 'warlock', 'cleric', 'druid']);

// En el creador (nivel 1) solo se ofrecen prendas humildes y coherentes.
// El catálogo completo queda disponible después en el Salón de héroes.
const STARTER_ALLOWED_CUTS = {
  chest: [...Object.keys(starterShirts), 'tunic'],
  shoulders: ['none'],
  collar: ['simple', 'scarf'],
  cloak: ['none', 'short', 'torn'],
  cuffs: ['none', 'wraps'],
  belt: ['buckle', 'sash'],
  skirt: ['short', 'tabard'],
  boots: ['fitted', 'wrapped'],
};

const STARTER_HEAD_OPTIONS = {
  None: ['auto', 'open', 'hood'],
  Light: ['auto', 'open', 'hood'],
  Medium: ['auto', 'open', 'hood'],
  Heavy: ['auto', 'open', 'hood', 'helmet'],
};

export function starterGarmentCuts(style, armor, part, currentValue) {
  const cuts = garments[part]?.cuts ?? {};
  const tier = effectiveArmorTier(style, armor);
  const allowed = new Set(STARTER_ALLOWED_CUTS[part] ?? Object.keys(cuts));
  if (part === 'shoulders' && (tier === 'Heavy' || tier === 'Medium')) allowed.add('round');
  if (part === 'skirt' && CASTER_ROBE_CLASSES.has(style)) allowed.add('robe');
  const filtered = {};
  for (const [key, label] of Object.entries(cuts)) {
    if (allowed.has(key) || key === currentValue) filtered[key] = label;
  }
  return filtered;
}

export function starterHeadOptions(style, armor, allHeadOptions, currentValue) {
  const tier = effectiveArmorTier(style, armor);
  const allowed = new Set(STARTER_HEAD_OPTIONS[tier] ?? ['auto', 'open', 'hood']);
  const filtered = {};
  for (const [key, label] of Object.entries(allHeadOptions)) {
    if (allowed.has(key) || key === currentValue) filtered[key] = label;
  }
  return filtered;
}

// Plantilla inicial mínima para un PJ recién creado de nivel 1:
// piel visible sin camisa ni puños, cabeza descubierta, sin capa, sin hombreras y sin distintivos épicos.
export function starterPaint(style) {
  return {
    head: 'open',
    earrings: 'off',
    chest: 'bare',
    shoulders: 'none',
    collar: 'simple',
    cloak: 'none',
    cuffs: 'none',
    belt: 'buckle',
    skirt: CASTER_ROBE_CLASSES.has(style) ? 'robe' : 'short',
    boots: 'fitted',
    mantle: 'none',
    motif: 'none',
    memento: 'none',
  };
}

// El orden de los argumentos sigue el de las piezas del taller.
function suit(chest,shoulders,collar,cloak,cuffs,belt,skirt,boots,accents) {
  return { chest,shoulders,collar,cloak,cuffs,belt,skirt,boots,accents };
}

const suits = {
  fighter:   suit('fluted','layered','simple','short','guards','bags','strips','ridge', {}),
  paladin:   suit('herald','round','chain','long','guards','buckle','tabard','ridge', { chest:'ivory', skirt:'ivory' }),
  barbarian: suit('cross','fur','simple','torn','bands','buckle','strips','wrapped', { shoulders:'wheat', skirt:'chestnut' }),
  cleric:    suit('herald','round','chain','short','bands','jewel','robe','fitted', { shoulders:'ivory', collar:'ivory', skirt:'ivory' }),
  ranger:    suit('strap','leaf','scarf','side','guards','bags','tails','folded', { collar:'moss', shoulders:'pine' }),
  rogue:     suit('cross','none','scarf','short','guards','bags','short','fitted', { chest:'coal', collar:'wine', skirt:'coal' }),
  monk:      suit('tunic','none','simple','none','wraps','sash','tabard','wrapped', { belt:'wine', cuffs:'ivory', boots:'ivory' }),
  druid:     suit('tunic','leaf','scarf','torn','wraps','bags','petals','wrapped', { shoulders:'moss', cuffs:'wheat', collar:'chestnut' }),
  bard:      suit('vest','puff','ruff','side','bell','sash','tails','folded', { collar:'ivory', cuffs:'ivory', belt:'indigo' }),
  wizard:    suit('tunic','round','high','long','bell','bags','robe','fitted', { collar:'indigo', cuffs:'indigo' }),
  sorcerer:  suit('vest','none','high','side','bands','jewel','petals','fitted', { collar:'wine', belt:'gold', cuffs:'gold' }),
  warlock:   suit('plain','spire','high','torn','bell','jewel','tails','ridge', { shoulders:'coal', cloak:'coal', chest:'coal' }),
};
const traveller = suit('strap','round','simple','long','guards','bags','tabard','fitted',{});

const signatures = {
  barbarian: { mantle:'tusks', motif:'skull', memento:'fangs' },
  bard:      { mantle:'plumes', motif:'scrollwork', memento:'lute' },
  warlock:   { mantle:'horns', motif:'eye', memento:'rune' },
  cleric:    { mantle:'stole', motif:'rays', memento:'seal' },
  druid:     { mantle:'branches', motif:'blossom' },
  ranger:    { mantle:'leaves', motif:'leaf' },
  fighter:   { mantle:'guards' },
  sorcerer:  { mantle:'shards', motif:'arcane', memento:'jewel' },
  wizard:    { motif:'prism', memento:'scrolls' },
  monk:      { motif:'knot', memento:'ribbons' },
  paladin:   { mantle:'wings', motif:'sword', memento:'seal' },
  rogue:     { motif:'blades', memento:'picks' },
};

export function classStyle(style) {
  const { mantle='none', motif='none', memento='none' } = signatures[style] ?? {};
  return { mantle, motif, memento };
}

export function resetWardrobe(paint) {
  const next={ ...paint };
  for (const key of Object.keys(garments)) {
    delete next[key];
    delete next[key+'Dye'];
  }
  for (const key of Object.keys(classDetails)) delete next[key];
  return next;
}

export function resolveOutfit({ style, armor, armorStyle, paint }, dye, paints) {
  const suit = suits[style] ?? traveller;
  const steel = armor === 'Heavy' ? '#95a6b8' : armor === 'Medium' ? '#647886' : null;
  const leather = '#593525';
  const base = {
    chest: steel ?? (armor ? leather : dye),
    shoulders: steel ?? (armor ? leather : dye),
    collar: dye, cloak:dye, cuffs: steel ?? leather, belt:leather, skirt:dye, boots:steel ?? leather,
  };
  // Solo cambian las piezas automáticas al equipar un modelo concreto del SRD.
  const details = {
    quilted:  { chest:'plain', shoulders:'none', cuffs:'wraps' },
    leather:  { chest:'strap', shoulders:'none', cuffs:'guards' },
    riveted:  { chest:'plain', shoulders:'round', cuffs:'guards' },
    pelt:     { chest:'cross', shoulders:'fur', cuffs:'wraps' },
    mailShirt:{ chest:'plain', shoulders:'none', collar:'simple', cuffs:'guards' },
    lamellar: { chest:'scales', shoulders:'layered', cuffs:'guards' },
    cuirass:  { chest:'plain', shoulders:'none', cuffs:'guards' },
    halfSuit: { chest:'plain', shoulders:'round', cuffs:'guards' },
    ringed:   { chest:'strap', shoulders:'round', collar:'simple', cuffs:'guards' },
    mesh:     { chest:'strap', shoulders:'none', collar:'simple', cuffs:'guards' },
    splinted: { chest:'plain', shoulders:'layered', cuffs:'guards' },
    fullSuit: { chest:'fluted', shoulders:'layered', collar:'chain', cuffs:'guards' },
  }[armorStyle];
  const outfit = {};
  for (const key of Object.keys(garments)) {
    const standard = details?.[key] ?? suit[key];
    // La armadura tapa la camisa, pero el corte reaparece al quitársela.
    const shirt = key==='chest' && Object.hasOwn(starterShirts,paint?.chest);
    const covered = armor && (shirt || (details?.[key] && (key==='shoulders' || key==='cuffs') && paint?.[key]==='none'));
    const cut = covered ? standard : (paint?.[key] ?? standard);
    const accent = shirt && !armor ? null : suit.accents[key];
    const color = paint?.[key+'Dye'] ?? (key==='cloak' && paint?.cloth!=='class' ? paint?.cloth : null) ?? accent;
    outfit[key] = { cut, color: paints[color] ?? base[key], standard };
  }
  return outfit;
}
