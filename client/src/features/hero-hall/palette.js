import { classStyle, resolveOutfit } from './wardrobe.js';

export const paints = {
  hazel: '#a46939', emerald: '#18b885', azure: '#399afd', amber: '#ffac28',
  violet: '#ae75f7', ice: '#aadff1', ruby: '#ee4252',
  ivory: '#eee1c6', sand: '#bd895a', umber: '#925336', ebony: '#54312a',
  jade: '#648457', ash: '#9384ac', copper: '#be6838', wine: '#922e36',
  coal: '#252532', chestnut: '#573427', auburn: '#a44a27', wheat: '#d5a252',
  silver: '#c4cbd0', snow: '#e6edf2', pine: '#275f48', sea: '#177583',
  indigo: '#453d83', ochre: '#cb8127', gold: '#e3b15b', slate: '#48444a', moss: '#606532',
  lava: '#432c35', temple: '#bab6a3',
};
const classColor = {
  wizard: '#395999', sorcerer: '#9d3547', warlock: '#76479e', bard: '#993968',
  paladin: '#375e88', fighter: '#983524', rogue: '#473956', monk: '#af5825',
  ranger: '#316754', druid: '#527342', barbarian: '#884630', cleric: '#378187',
};

export function defaults({ race, style }) {
  const skin = { 'half-orc': 'jade', dragonborn: 'copper', tiefling: 'wine', elf: 'ivory' };
  return {
    face: 'natural', eyes: 'natural', eyeColor: 'natural', nose: 'natural',
    age:'natural', expression:'natural', scar:'natural', tattoo:'natural', freckles:'natural',
    warpaint:'natural', ink:'wine', earrings:'natural', patch:'natural', crown:'natural',
    necklace:'natural', gem:'emerald', pack:'natural', pouches:'natural',
    height: 'normal', physique: 'regular', skin: skin[race] ?? 'sand',
    hair: race === 'elf' ? 'mane' : 'cropped', hairColor: race === 'elf' ? 'wheat' : 'chestnut',
    beard: race === 'dwarf' ? 'long' : 'none', head: 'auto',
    cloth: 'class', trim: 'gold', base: style === 'ranger' ? 'moss' : 'slate', pose: 'guard',
  };
}

export function paintModel(visual) {
  const options = { ...defaults(visual), ...classStyle(visual.creature ? null : visual.style), ...visual.paint };
  const { race, style } = visual;
  const [height, width, head] = ({
    dwarf: [.79,1.14,1.05], halfling: [.71,.8,.86], gnome: [.67,.74,1.04],
    elf: [1.035,.9,.98], 'half-elf': [1,.96,1], 'half-orc': [1.04,1.1,1.07], dragonborn: [1.04,1.1,1.08],
  })[race] ?? [1,1,1];
  const h = height * ({ short:.94, normal:1, tall:1.05 }[options.height] ?? 1);
  const dye = paints[options.cloth] ?? classColor[style] ?? '#476479';
  const outfit = resolveOutfit(visual,dye,paints);
  return {
    ...visual, ...options,
    h, headY: 2.443*h+.294*head,
    w: width * ({ slim:.89, regular:1, stout:1.1 }[options.physique] ?? 1),
    headSize: head, faceScale: head * (race==='dragonborn' ? .91 : ['half-orc','dwarf'].includes(race) ? .84 : .8),
    robe: outfit.skirt.cut === 'robe',
    dye, outfit,
  };
}

// Encuadre ortográfico. La vista de rostro comparte el centro de la escultura.
export function figureFrame(visual, { width, height }, closeUp) {
  if (!closeUp) return { zoom: Math.min(width/2.95,height/4.36), center: 1.73, tilt: .134 };
  const { headY, headSize, h, w } = paintModel(visual);
  if (closeUp === 'shirt') {
    const top=headY+.57*headSize, bottom=1.05*h;
    return {zoom:Math.min(width/(2.14*w),height/(top-bottom)),center:(top+bottom)/2,tilt:.075};
  }
  if (closeUp === 'silhouette') return { zoom:Math.min(width/2.45,height/(1.85*h+.55*headSize)), center:2.08*h+.14*headSize, tilt:.075 };
  if (closeUp === 'base') return { zoom:Math.min(width/2.65,height/2.25), center:.24, tilt:.49 };
  // Altura del centro, anchura y altura del recorte en unidades de la escultura.
  const part = {
    chest:[1.93,1.58,1.49], shoulders:[2.13,2.1,1.6], collar:[2.26,1.43,1.2],
    cloak:[1.42,2.37,2.98], cuffs:[1.7,2.05,1.6], belt:[1.46,1.53,1.21],
    skirt:[1,1.74,1.78], boots:[.41,1.84,1.29],
  }[closeUp];
  if (part) return {
    zoom:Math.min(width/(part[1]*w),height/(part[2]*h)),
    center:part[0]*h, tilt:.1,
  };
  return {
    zoom: Math.min(width/1.53,height/1.49)/headSize,
    center: headY-.045*headSize,
    tilt: .04,
  };
}
