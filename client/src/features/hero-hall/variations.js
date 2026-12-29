import { starterShirts } from '../../../../shared/miniatureLooks.mjs';

export function randomShirt(random=Math.random) {
  const cuts=Object.keys(starterShirts);
  return cuts[Math.floor(random()*cuts.length)];
}

// Se sortean rasgos y una combinación de tintes. Los cortes y distintivos
// automáticos se resuelven de nuevo para la clase y el equipo actuales.
const palettes = {
  fighter:['wine','coal','slate'], paladin:['sea','ivory','temple'],
  barbarian:['ochre','wine','snow'], cleric:['ivory','sea','temple'],
  ranger:['pine','ochre','moss'], rogue:['coal','indigo','slate'],
  monk:['ochre','ivory','sand'], druid:['pine','sea','moss'],
  bard:['wine','indigo','temple'], wizard:['indigo','sea','snow'],
  sorcerer:['wine','ochre','lava'], warlock:['indigo','coal','lava'],
};
const complexions = {
  'half-orc':['jade','ash','umber'], dragonborn:['copper','wine','jade','ash'],
  tiefling:['wine','ash','copper'], elf:['ivory','sand','ebony','ash'],
};

export function variation({race,style,paint,armor},random=Math.random) {
  const pick = values => values[Math.floor(random()*values.length)];
  const [main,accent,base] = palettes[style] ?? ['sea','ivory','slate'];
  const next = {
    skin:pick(complexions[race] ?? ['ivory','sand','umber','ebony']),
    face:pick(['square','long','round','angular','heart']),
    eyes:pick(['round','almond','narrow','downturned']),
    nose:pick(['fine','snub','broad','aquiline','button']),
    eyeColor:pick(['hazel','azure','amber','emerald','ice']),
    physique:pick(armor==='Heavy' ? ['athletic','broad','stout'] : ['regular','slim','athletic','curvy','stout']),
    height:pick(['short','normal','tall']), expression:pick(['smile','smirk','stern']),
    cloth:pick(['class',main]), cloakDye:accent, trim:pick(['silver','gold','copper']),
    pose:pick(['advance','guard','rest']), base,
  };
  if (race!=='dragonborn') {
    next.hair=pick(['cropped','braid','mane','curls','bun','bob','swept','pony','waves','locs']);
    next.hairColor=pick(['coal','chestnut','auburn','wheat','silver','snow']);
    next.beard=race==='dwarf' ? pick(['short','long']) : 'none';
  }
  for (const key of ['carry','shieldStyle','shieldDye','book','quiver','head']) {
    if (paint?.[key]) next[key]=paint[key];
  }
  return next;
}
