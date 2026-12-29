import test from 'node:test';
import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';
import { poseFigure, rigFigure } from './motion.js';
import { sculpt } from './sculpt.js';
import { figureFrame, paintModel } from './palette.js';
import { starterShirts } from '../../../../shared/miniatureLooks.mjs';
import { garments, starterPaint } from './wardrobe.js';
import { CLASS_ART_INDICES, SPECIES_ART_INDICES } from '../../lib/creatorArt.js';

test('las nueve especies generan figuras finitas y ligeras en el tablero y el Salón', () => {
  const weapons = ['axe','dagger','crossbow','hammer','staff','spear','sword','bow',null];
  for (const [i,race] of SPECIES_ART_INDICES.entries()) {
    for (const small of [true,false]) {
      const geometry = sculpt({ race, style:'wizard', primary: weapons[i], secondary:'shield',
        paint: { hair:'braid', beard:'long', physique:'stout', height:'tall', pose:'advance' } },small);
      assert.ok(Number.isFinite(geometry.boundingSphere.radius));
      for (const attr of Object.values(geometry.attributes)) assert.ok(attr.array.every(Number.isFinite));
      assert.ok(geometry.index.count/3 <= (small ? 5000 : 30000), race);
      geometry.dispose();
    }
  }
});

test('cada rasgo cambia la geometría tanto en el taller como en la mesa', () => {
  const variants = {
    face:['natural','square','round','heart','angular','long'],
    expression:['natural','smile','smirk','stern','worried'],
    eyes:['natural','round','almond','narrow','downturned'],
    nose:['natural','broad','button','aquiline','fine','snub'],
    hair:['cropped','braid','mane','crest','bald','bun','bob','curls','swept','pony','waves','locs'],
    physique:['regular','slim','stout','athletic','broad','curvy'],
  };
  for (const small of [true,false]) {
    for (const [key,values] of Object.entries(variants)) {
      const seen = [];
      for (const choice of values) {
        const g = sculpt({ race:'tiefling', style:'paladin', primary:'sword', secondary:'shield', armor:'Heavy',
          paint:{ head:'open', beard:'long', [key]:choice } },small);
        const positions = g.attributes.position.array;
        assert.ok(positions.every(Number.isFinite) && g.attributes.normal.array.every(Number.isFinite));
        assert.ok(g.index.count/3 <= (small ? 5000 : 30000),choice);
        assert.ok(!seen.some(other=>isDeepStrictEqual(other,positions)),key+' '+choice);
        seen.push(positions);
        g.dispose();
      }
    }
  }
});

test('los dracónidos cambian de hocico y conservan la cabeza sin pelo', () => {
  const head = paint => {
    const g = sculpt({ race:'dragonborn', style:'fighter', paint });
    g.dispose();
    return g.attributes.position.array;
  };
  assert.deepEqual(head({}),head({ hair:'bun', beard:'long' }));
  assert.notDeepEqual(head({ nose:'fine' }),head({ nose:'broad' }));
});

test('el color del iris modifica solo la pintura y conserva la abertura de los ojos', () => {
  for (const small of [true,false]) {
    const a = sculpt({ race:'elf', style:'fighter', paint:{ eyes:'round' } },small);
    const b = sculpt({ race:'elf', style:'fighter', paint:{ eyes:'round', eyeColor:'ice' } },small);
    assert.deepEqual(a.attributes.position.array,b.attributes.position.array);
    assert.notDeepEqual(a.attributes.color.array,b.attributes.color.array);
    a.dispose();
    b.dispose();
  }
});

test('las doce clases tienen siluetas distintas con el mismo equipo y sin tocado', () => {
  const seen = [];
  for (const style of CLASS_ART_INDICES) {
    const g = sculpt({ race:'human', style, armor:'Light', paint:{ head:'open', cloth:'pine' } },true);
    assert.ok(!seen.some(a=>isDeepStrictEqual(a,g.attributes.position.array)),style);
    seen.push(g.attributes.position.array);
    g.dispose();
  }
  assert.equal(seen.length,12);
});

test('cada pieza admite cortes distintos y cambiar su tinte conserva el resto del atuendo', () => {
  const hero = { race:'human', style:'fighter', armor:'Medium' };
  const original = paintModel(hero);
  for (const [part,{ cuts }] of Object.entries(garments)) {
    const dyed = paintModel({ ...hero, paint:{ [part+'Dye']:'indigo' } });
    for (const key of Object.keys(garments)) {
      if (key===part) assert.notEqual(dyed.outfit[key].color,original.outfit[key].color);
      else assert.deepEqual(dyed.outfit[key],original.outfit[key]);
    }
    for (const small of [true,false]) {
      const seen = [];
      for (const cut of Object.keys(cuts)) {
        const g = sculpt({ ...hero, armor:part==='chest' ? null : hero.armor, paint:{ [part]:cut } },small);
        const positions=g.attributes.position.array;
        assert.ok(positions.every(Number.isFinite) && g.attributes.normal.array.every(Number.isFinite));
        assert.ok(!seen.some(a=>isDeepStrictEqual(a,positions)),part+' '+cut);
        seen.push(positions);
        g.dispose();
      }
    }
  }
});

test('la clase y la armadura actualizan solo las prendas automáticas', () => {
  const paint = { shoulders:'spire', cloakDye:'wine' };
  const first = paintModel({ style:'wizard', paint });
  const second = paintModel({ style:'fighter', armor:'Heavy', paint });
  assert.equal(first.outfit.shoulders.cut,second.outfit.shoulders.cut);
  assert.equal(first.outfit.cloak.color,second.outfit.cloak.color);
  assert.notEqual(first.outfit.cloak.cut,second.outfit.cloak.cut);
  assert.notEqual(first.outfit.shoulders.color,second.outfit.shoulders.color);
  assert.ok(first.robe && !second.robe);
  assert.deepEqual(paint,{ shoulders:'spire', cloakDye:'wine' });
});

test('los conjuntos con más adornos se mantienen dentro del presupuesto', () => {
  const hero = { style:'fighter', primary:'staff', secondary:'shield' };
  const paint = { beard:'long', head:'open', cloak:'long', cuffs:'wraps' };
  const full = sculpt({ ...hero, race:'elf', armor:'Medium', paint:{ ...paint, hair:'braid',
    chest:'scales', shoulders:'leaf', collar:'high', skirt:'strips', boots:'wrapped', belt:'bags' } });
  const board = sculpt({ ...hero, race:'tiefling', armor:'Heavy', paint:{ ...paint, hair:'mane',
    chest:'tunic', shoulders:'spire', collar:'chain', skirt:'petals', boots:'ridge', belt:'sash' } },true);
  assert.ok(full.index.count/3<=30000);
  assert.ok(board.index.count/3<=5000);
  full.dispose();
  board.dispose();
});

test('la pintura de la peana y la ropa no cambia las dimensiones de la escultura', () => {
  const a = sculpt({ race:'elf', style:'ranger' },true);
  const b = sculpt({ race:'elf', style:'ranger', paint:{ base:'snow', cloth:'wine' } },true);
  assert.deepEqual(a.attributes.position.array,b.attributes.position.array);
  assert.notDeepEqual(a.attributes.color.array,b.attributes.color.array);
  a.dispose();
  b.dispose();
});

test('las prendas se deforman con las caderas y los dos niveles conservan el mismo esqueleto', () => {
  for (const [i,style] of CLASS_ART_INDICES.entries()) {
    const visual = {
      style, race:'tiefling', armor:'Heavy', primary:i%2 ? 'staff' : 'axe', secondary:'shield',
      paint:{ head:'open', hair:i%2 ? 'mane' : 'braid', beard:'long', pose:'advance' },
    };
    const full = sculpt(visual);
    const board = sculpt(visual,true);
    try {
      assert.deepEqual(board.userData.joints,full.userData.joints);
      assert.ok(board.index.count/3<=5000 && full.index.count/3<=30000,style);
      for (const g of [board,full]) {
        const { position,skinWeight,skinIndex } = g.attributes;
        const joints = g.userData.joints;
        assert.equal(g.groups.length,0);
        assert.ok(g.index.array.every(v=>v<position.count));
        assert.ok(skinIndex.array.every(j=>j<joints.length));
        const affected = new Set();
        for (let k=0;k<position.count;k++) {
          const total=skinWeight.getX(k)+skinWeight.getY(k)+skinWeight.getZ(k)+skinWeight.getW(k);
          assert.ok(Math.abs(total-1)<1e-6);
          if (skinWeight.getY(k)>0) affected.add(joints[skinIndex.getY(k)].name);
          if (skinWeight.getZ(k)>0) affected.add(joints[skinIndex.getZ(k)].name);
        }
        const knees=paintModel(visual).robe ? [] : ['knee-1','knee1'];
        assert.deepEqual(affected,new Set(['hip-1','hip1','elbow-1','elbow1','hair',...knees]));
      }
    } finally {
      full.dispose();
      board.dispose();
    }
  }
});

test('la cámara de detalle sigue la altura del cráneo, incluso con gorro o cuernos', () => {
  for (const [i,race] of SPECIES_ART_INDICES.entries()) {
    const visual = { race, style:'wizard', paint:{ height:i%2 ? 'short' : 'tall' } };
    const size = { width: 312, height: 226 };
    const { zoom, center, tilt } = figureFrame(visual,size,true);
    const geometry = sculpt(visual);
    const { position,skinIndex } = geometry.attributes;
    const head = geometry.userData.joints.findIndex(j=>j.name==='head');
    let highest = -Infinity;
    for (let k=0;k<position.count;k++) {
      if (skinIndex.getX(k)!==head) continue;
      const radius = Math.hypot(position.getX(k),position.getZ(k));
      const y = position.getY(k)*Math.cos(tilt)+radius*Math.sin(tilt);
      highest=Math.max(highest,(y-center)*zoom);
    }
    assert.ok(highest>0 && highest<size.height/2,race);
    geometry.dispose();
  }
});

test('las camisas iniciales respetan la armadura y se recuperan al desequiparla',()=>{
  for (const chest of Object.keys(starterShirts)) {
    const paint=Object.freeze({...starterPaint('paladin'),chest,cloth:'pine'});
    const hero={style:'paladin',paint};
    for (const [armor,armorStyle] of [['Light','leather'],['Medium','lamellar'],['Heavy','fullSuit'],['Medium',undefined]]) {
      const covered=paintModel({...hero,armor,armorStyle}).outfit.chest;
      assert.equal(covered.cut,covered.standard);
    }
    const model=paintModel(hero);
    assert.equal(model.outfit.chest.cut,chest);
    assert.equal(model.outfit.chest.color,model.dye);
  }
});

test('la ropa base cabe en el presupuesto de ambas vistas y conserva sus anclajes',()=>{
  for (const [i,race] of SPECIES_ART_INDICES.entries()) {
    const style=CLASS_ART_INDICES[i];
    for (const small of [true,false]) {
      for (const [j,chest] of Object.keys(starterShirts).entries()) {
        const physique=['regular','curvy','athletic','broad','slim','stout'][(i+j)%6];
        const paint={...starterPaint(style),chest,physique,hair:i%2 ? 'waves' : 'locs',pose:['advance','guard','rest'][j%3]};
        const g=sculpt({race,style,paint},small);
        const label=[race,chest,physique].join(' ');
        for (const joint of ['torso','arm-1','arm1','elbow-1','elbow1','hand-1','hand1']) {
          assert.ok(g.userData.joints.some(j=>j.name===joint),label+' '+joint);
        }
        assert.ok(g.index.count/3 <= (small ? 5000 : 30000),label);
        const {position,normal}=g.attributes;
        assert.ok(position.array.every(Number.isFinite) && normal.array.every(Number.isFinite),label);
        assert.ok(g.index.array.every(v=>v<position.count),label);
        g.dispose();
      }
    }
  }
});

test('las placas y las bandas siguen las articulaciones en las nueve especies',()=>{
  for (const [i,race] of SPECIES_ART_INDICES.entries()) {
    const paint={...starterPaint('fighter'),hair:i%2 ? 'waves' : 'locs',chest:'jerkin',
      physique:['athletic','slim','broad'][i%3],pose:['guard','advance','rest'][i%3],carry:'hand'};
    for (const armorStyle of ['fullSuit','splinted']) for (const small of [true,false]) {
      const visual={race,style:'fighter',armor:'Heavy',armorStyle,primary:'sword',paint};
      const g=sculpt(visual,small), rig=rigFigure(g);
      try {
        const {position,normal,skinWeight,skinIndex}=g.attributes;
        const joints=g.userData.joints;
        const pairs=new Set();
        for (let k=0;k<position.count;k++) {
          const weight=skinWeight.getY(k);
          if (weight>0 && weight<1) {
            pairs.add(joints[skinIndex.getX(k)].name+'/'+joints[skinIndex.getY(k)].name);
          }
        }
        for (const s of [-1,1]) {
          assert.ok(pairs.has('arm'+s+'/elbow'+s),race);
          assert.ok(pairs.has('hand'+s+'/elbow'+s),race);
          assert.ok(pairs.has('hip'+s+'/knee'+s),race);
        }
        poseFigure(rig,visual,{walk:.7,stride:1.9,attack:.37});
        rig.root.updateMatrixWorld(true);
        rig.skeleton.update();
        assert.ok(rig.skeleton.boneMatrices.every(Number.isFinite));
        assert.ok(position.array.every(Number.isFinite) && normal.array.every(Number.isFinite));
        assert.ok(g.index.count/3 <= (small ? 5000 : 30000),race+' '+armorStyle);
        assert.equal(g.groups.length,0);
      } finally {
        rig.skeleton.dispose();
        g.dispose();
      }
    }
  }
});

test('la cola arranca dentro de la cintura con y sin capa',()=>{
  for (const race of ['tiefling','dragonborn']) for (const physique of ['slim','broad']) {
    for (const cloak of ['none','long']) for (const small of [true,false]) {
      const visual={race,style:'fighter',paint:{...starterPaint('fighter'),physique,cloak}};
      const g=sculpt(visual,small);
      const {w,h}=paintModel(visual);
      const tail=g.userData.joints.findIndex(j=>j.name==='tail');
      const [x,y,z]=g.userData.joints[tail].pivot;
      assert.ok(Math.abs(x)<.1*w && y>1.3*h && y<1.46*h && z>-.255*w && z<0);
      const {position,skinIndex}=g.attributes;
      let inside=false;
      for (let k=0;k<position.count;k++) {
        if (skinIndex.getX(k)!==tail) continue;
        if (position.getY(k)>1.35*h && position.getZ(k)>-.24*w) inside=true;
      }
      assert.ok(inside,race+' '+physique);
      g.dispose();
    }
  }
});
