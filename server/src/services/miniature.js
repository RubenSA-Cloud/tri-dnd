import { starterShirts, hairstyles } from '../../../shared/miniatureLooks.mjs';
import { classDetails } from '../../../shared/classDetails.mjs';
import { hasBook, visibleGear } from '../../../shared/miniatureGear.mjs';

// La miniatura pública solo describe la forma y pintura visibles.
// Nunca serializar los objetos, sus nombres ni identificadores de contenido privado.
const garmentDyes = ['wine','ochre','pine','sea','indigo','ivory','coal','chestnut','silver','copper','gold'];
const OPTIONS = {
  ...Object.fromEntries(Object.entries(classDetails).map(([key,part])=>[key,Object.keys(part.options)])),
  chest: [...Object.keys(starterShirts),'strap','cross','tunic','vest','herald','scales','fluted'],
  shoulders: ['none','round','layered','fur','leaf','puff','spire'],
  collar: ['simple','scarf','high','ruff','chain'],
  cloak: ['none','long','short','side','torn'],
  cuffs: ['none','guards','wraps','bell','bands'],
  belt: ['buckle','bags','sash','jewel'],
  skirt: ['short','tabard','robe','tails','petals','strips'],
  boots: ['fitted','folded','wrapped','ridge'],
  chestDye: garmentDyes, shouldersDye: garmentDyes, collarDye: garmentDyes, cloakDye: garmentDyes,
  cuffsDye: garmentDyes, beltDye: garmentDyes, skirtDye: garmentDyes, bootsDye: garmentDyes,
  physique: ['slim', 'regular', 'stout', 'athletic', 'broad', 'curvy'],
  height: ['short', 'normal', 'tall'],
  skin: ['ivory', 'sand', 'umber', 'ebony', 'jade', 'ash', 'copper', 'wine'],
  face: ['round', 'square', 'long', 'heart', 'angular'],
  age: ['young','mature','elder'],
  expression: ['smile','smirk','stern','worried'],
  scar: ['brow','cheek','claw'],
  tattoo: ['rune','moon','stars'],
  freckles: ['light','dense','off'],
  warpaint: ['stripe','claws','eyes','sun'],
  ink: ['wine','coal','ivory','sea','indigo','ochre','pine','copper'],
  earrings: ['off','stud','ring','drop'],
  patch: ['left','right'],
  crown: ['diadem','royal','laurel'],
  necklace: ['amulet','torc','beads'],
  gem: ['emerald','azure','amber','violet','ice','ruby'],
  pack: ['satchel','hiker','expedition'],
  pouches: ['purse','vials','mixed'],
  eyes: ['round', 'almond', 'narrow', 'downturned'],
  eyeColor: ['hazel', 'emerald', 'azure', 'amber', 'violet', 'ice', 'ruby'],
  nose: ['fine', 'broad', 'snub', 'aquiline', 'button'],
  hair: Object.keys(hairstyles),
  hairColor: ['coal', 'chestnut', 'auburn', 'wheat', 'silver', 'snow'],
  beard: ['none', 'short', 'long'],
  head: ['open', 'hood', 'auto', 'helmet', 'visor', 'plume', 'cowl', 'mask'],
  carry: ['hand','stowed'],
  quiver: ['hide','show'],
  book: ['show'],
  shieldStyle: ['kite','tower'],
  shieldDye: garmentDyes,
  cloth: ['class', 'wine', 'pine', 'sea', 'indigo', 'ochre', 'ivory', 'coal'],
  trim: ['gold', 'silver', 'copper'],
  base: ['slate', 'moss', 'sand', 'snow', 'lava', 'temple'],
  rim: ['gold','silver','copper','coal'],
  pose: ['guard', 'advance', 'rest'],
};

export function validMiniature(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    && Object.entries(value).every(([key, choice]) => Object.hasOwn(OPTIONS, key) && OPTIONS[key].includes(choice));
}

export function validFavorites(sets) {
  return Array.isArray(sets) && sets.length <= 6 && sets.every(set =>
    set && typeof set.name === 'string' && set.name.trim() && set.name.length <= 32
    && validMiniature(set.paint) && Object.keys(set).length === 2);
}

const races = ['human','elf','half-elf','dwarf','gnome','halfling','half-orc','tiefling','dragonborn'];
const classes = ['fighter','wizard','warlock','bard','barbarian','druid','rogue','ranger','sorcerer','cleric','paladin','monk'];

export function tableMiniature(row) {
  const inventory = JSON.parse(row.inventory || '[]');
  const paint = JSON.parse(row.miniature || '{}');
  const visible = validMiniature(paint) ? paint : {};
  if (!hasBook(inventory)) delete visible.book;
  return {
    paint: visible,
    race: races.includes(row.race_index) ? row.race_index : 'human',
    style: classes.includes(row.class_index) ? row.class_index : null,
    ...visibleGear(inventory),
  };
}
