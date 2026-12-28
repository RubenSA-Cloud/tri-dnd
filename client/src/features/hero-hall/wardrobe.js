import { classDetails } from '../../../../shared/classDetails.mjs';

// Los cortes y tintes se resuelven desde la clase y la armadura visible.
// En la ficha solo se guardan las excepciones elegidas por el jugador.
export const garments = {
  chest: { title:'Torso', cuts:{ plain:'Liso', strap:'Bandolera', cross:'Arnés cruzado', tunic:'Cruzado', vest:'Jubón', herald:'Heráldico', scales:'Escamas', fluted:'Acanalado' } },
  shoulders: { title:'Hombros', cuts:{ none:'Sin hombreras', round:'Redondas', layered:'Escalonadas', fur:'Pieles', leaf:'Hojas', puff:'Abullonadas', spire:'Puntas' } },
  collar: { title:'Cuello', cuts:{ simple:'Bajo', scarf:'Pañuelo', high:'Alzado', ruff:'Gola', chain:'Medallón' } },
  cloak: { title:'Capa', cuts:{ none:'Sin capa', long:'Larga', short:'Corta', side:'De un lado', torn:'Desgarrada' } },
  cuffs: { title:'Puños', cuts:{ guards:'Brazales', wraps:'Vendas', bell:'Acampanados', bands:'Anillas' } },
  belt: { title:'Cintura', cuts:{ buckle:'Hebilla', bags:'Bolsas', sash:'Fajín', jewel:'Joya' } },
  skirt: { title:'Faldón', cuts:{ short:'Corto', tabard:'Tabardo', robe:'Túnica larga', tails:'Levita', petals:'En picos', strips:'Tiras' } },
  boots: { title:'Botas', cuts:{ fitted:'Ajustadas', folded:'Con vuelta', wrapped:'Vendadas', ridge:'Reforzadas' } },
};

export const garmentDyes = ['wine','ochre','pine','sea','indigo','ivory','coal','chestnut','silver','copper','gold'];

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
  // Solo cambian las piezas automáticas al equipar un modelo concreto.
  const details = {
    riveted:{ chest:'plain', shoulders:'round' },
    mesh:{ chest:'strap', shoulders:'none', collar:'simple' },
    lamellar:{ chest:'scales', shoulders:'layered' },
    halfSuit:{ chest:'plain', shoulders:'round' },
    fullSuit:{ chest:'fluted', shoulders:'layered', collar:'chain' },
  }[armorStyle];
  const outfit = {};
  for (const key of Object.keys(garments)) {
    const standard = details?.[key] ?? suit[key];
    const cut = paint?.[key] ?? standard;
    const color = paint?.[key+'Dye'] ?? (key==='cloak' && paint?.cloth!=='class' ? paint?.cloth : null) ?? suit.accents[key];
    outfit[key] = { cut, color: paints[color] ?? base[key], standard };
  }
  return outfit;
}
