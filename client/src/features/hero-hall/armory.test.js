import test from 'node:test';
import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';
import { visibleGear } from '../../../../shared/miniatureGear.mjs';
import { starterPaint } from './wardrobe.js';
import { paintModel } from './palette.js';
import { sculpt } from './sculpt.js';

const actor={ race:'human', style:'fighter' };
const armor=(srdIndex,category)=>({ slot:'armadura', srdIndex, armor:{category} });
const weapon=(srdIndex,weapon={})=>({ slot:'mano-principal',srdIndex,weapon });

test('el equipo visual contempla índices antiguos, categorías, genéricos y piezas sin modelo',()=>{
  const srdArmors = [
    ['padded-armor','Light','quilted'], ['padded','Light','quilted'],
    ['leather-armor','Light','leather'], ['leather','Light','leather'],
    ['studded-leather','Light','riveted'], ['studded-leather-armor','Light','riveted'],
    ['hide-armor','Medium','pelt'], ['hide','Medium','pelt'],
    ['chain-shirt','Medium','mailShirt'],
    ['scale-mail','Medium','lamellar'],
    ['breastplate','Medium','cuirass'],
    ['half-plate-armor','Medium','halfSuit'], ['half-plate','Medium','halfSuit'],
    ['ring-mail','Heavy','ringed'],
    ['chain-mail','Heavy','mesh'],
    ['splint-armor','Heavy','splinted'], ['splint','Heavy','splinted'],
    ['plate-armor','Heavy','fullSuit'], ['plate','Heavy','fullSuit'],
  ];
  for (const [id,category,form] of srdArmors) {
    const gear = visibleGear([armor(id,category)]);
    assert.equal(gear.armorStyle,form);
    geometry(gear,true);
    geometry(gear,false);
  }
  assert.equal(visibleGear([armor('local','Light')]).armor,'Light');
  assert.equal(visibleGear([armor('local',null)]).armor,'Medium');
  assert.equal(visibleGear([weapon('local',{ weaponRange:'Ranged' })]).primary,'bow');
  assert.equal(visibleGear([weapon('local')]).primary,'sword');
  assert.equal(visibleGear([{slot:null,srdIndex:'longsword',weapon:{}}]).primary,null);
  assert.equal(visibleGear([weapon('longbow',{properties:['two-handed']}),{slot:'escudo',armor:{category:'Shield'}}]).secondary,null);
});

function geometry(visual,small) {
  const g=sculpt({ ...actor,...visual },small);
  const { position,normal,surface }=g.attributes;
  assert.equal(surface.count,position.count);
  assert.ok(position.array.every(Number.isFinite) && normal.array.every(Number.isFinite));
  assert.ok(g.index.count/3 <= (small ? 5000 : 30000),JSON.stringify(visual));
  assert.equal(g.groups.length,0);
  g.dispose();
  return g;
}

test('la malla y los acabados distinguen cinco armaduras con la misma pose y la cabeza descubierta',()=>{
  for (const small of [true,false]) {
    const seen=[];
    for(const [id,category] of [['studded-leather','Light'],['chain-mail','Heavy'],['scale-mail','Medium'],
      ['half-plate','Medium'],['plate','Heavy']]) {
      const equipment=visibleGear([armor(id,category)]);
      const { position,surface }=geometry({ ...equipment,paint:{ head:'open',chestDye:'indigo' } },small).attributes;
      assert.ok(surface.array.includes(1) && surface.array.includes(2) && surface.array.includes(3));
      assert.equal(surface.array.includes(4),id==='chain-mail');
      assert.ok(!seen.some(p=>isDeepStrictEqual(p,position.array)),id);
      seen.push(position.array);
    }
  }
});

test('la mano se vacía al guardar el arma y el escudo sigue en la otra mano',()=>{
  function vertices(g,name) {
    const index=g.userData.joints.findIndex(j=>j.name===name);
    const skin=g.attributes.skinIndex;
    let count=0;
    for(let i=0;i<skin.count;i++) if(skin.getX(i)===index) count++;
    return count;
  }
  for(const small of [true,false]) {
    const empty=geometry({secondary:'shield'},small);
    for(const primary of ['sword','curved','duelist','greatBlade','shortBlade','dagger','axe','hammer','staff','spear','bow','crossbow']) {
      const secondary=['sword','duelist','curved'].includes(primary) ? 'shield' : null;
      const drawn=geometry({ primary,secondary,paint:{carry:'hand',pose:'rest'} },small);
      const stored=geometry({ primary,secondary,paint:{pose:'rest'} },small);
      assert.equal(vertices(stored,'hand-1'),vertices(empty,'hand-1'),primary);
      assert.ok(vertices(drawn,'hand-1')>vertices(stored,'hand-1'));
      assert.ok(vertices(stored,'torso')>vertices(drawn,'torso'));
      if(secondary) assert.equal(vertices(stored,'hand1'),vertices(empty,'hand1'));
    }
  }
});

test('cascos, máscaras, carcaj y libro respetan los dos niveles de detalle',()=>{
  for(const small of [true,false]) {
    const book={book:'show'};
    const bow={primary:'bow',paint:book};
    const bare=geometry({primary:'bow',paint:{quiver:'hide'}},small);
    const quiver=geometry({primary:'bow'},small);
    assert.ok(quiver.index.count>bare.index.count);
    assert.equal(geometry({...bow,canShowBook:false},small).index.count,quiver.index.count);
    assert.ok(geometry({...bow,canShowBook:true},small).index.count>quiver.index.count);
    for(const [i,head] of ['helmet','plume','visor','mask','cowl','hood','open'].entries()) {
      geometry({race:i%2 ? 'tiefling' : 'dragonborn',primary:'sword',secondary:'shield',
        armor:'Heavy',armorStyle:'fullSuit',paint:{head,shieldStyle:i%2 ? 'kite':'tower',beard:'long'}},small);
    }
  }
});

test('las armas guardadas y el carcaj quedan junto al jubón sin capa',()=>{
  for (const race of ['gnome','tiefling','dragonborn']) for (const small of [true,false]) {
    for (const primary of ['staff','axe','hammer','spear','crossbow','bow']) {
      const paint={...starterPaint('fighter'),chest:'jerkin',carry:'stowed',physique:'slim'};
      const visual={race,primary,style:'fighter',paint};
      const {w,h}=paintModel(visual);
      const g=geometry(visual,small);
      const {position,skinIndex}=g.attributes;
      const torso=g.userData.joints.findIndex(j=>j.name==='torso');
      let depth=0;
      for(let k=0;k<position.count;k++) {
        const y=position.getY(k)/h;
        if (skinIndex.getX(k)!==torso || y<1.46 || y>2.2) continue;
        depth=Math.max(depth,-position.getZ(k)/w);
      }
      const limit=primary==='bow' ? .61 : primary==='crossbow' ? .68 : .54;
      assert.ok(depth>.35 && depth<limit,[race,primary,depth].join(' '));
    }
  }
});
