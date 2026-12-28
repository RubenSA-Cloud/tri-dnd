import test from 'node:test';
import assert from 'node:assert/strict';
import { SPECIES_ART_INDICES } from '../../lib/creatorArt.js';
import { faceUniforms, updateFace } from './facePaint.js';
import { paintModel, paints } from './palette.js';
import { sculpt } from './sculpt.js';

test('las cuatro marcas se combinan, se borran y no se comparten entre miniaturas',()=>{
  const a=faceUniforms(), b=faceUniforms();
  const paint=Object.freeze({scar:'claw',tattoo:'moon',freckles:'dense',warpaint:'eyes',ink:'sea',age:'elder'});
  updateFace(a,paintModel({race:'dragonborn',paint}));
  updateFace(b,paintModel({race:'elf'}));
  assert.deepEqual(a.markings.value.toArray(),[3,3,2,2]);
  assert.equal(a.pigment.value.getHexString(),paints.sea.slice(1));
  assert.equal(a.portraitFrame.value.w,2);
  assert.deepEqual(b.markings.value.toArray(),[0,0,0,1]);
  updateFace(a,paintModel({race:'elf',paint:{freckles:'off'}}));
  assert.deepEqual(a.markings.value.toArray(),[0,0,0,0]);
  assert.equal(a.portraitFrame.value.w,0);
});

function anchors(paint,small) {
  const g=sculpt({race:'human',style:'monk',paint},small);
  const counts={};
  const skin=g.attributes.skinIndex;
  for(let i=0;i<skin.count;i++) {
    const name=g.userData.joints[skin.getX(i)].name;
    counts[name]=(counts[name] ?? 0)+1;
  }
  g.dispose();
  return counts;
}

test('el equipo de viaje sigue el torso y las joyas de la cabeza se ocultan bajo casco o capucha',()=>{
  for (const small of [true,false]) {
    const bare=anchors({},small);
    const jewelry={crown:'royal',earrings:'ring'};
    for(const [joint,paint] of [['head',jewelry],['torso',{pack:'satchel'}],
      ['torso',{necklace:'beads'}],['torso',{pouches:'mixed'}]]) {
      const decorated=anchors(paint,small);
      assert.ok(decorated[joint]>bare[joint]);
      assert.deepEqual(decorated,{...bare,[joint]:decorated[joint]});
    }
    for (const head of ['hood','helmet']) {
      assert.deepEqual(anchors({head,...jewelry},small),anchors({head},small));
    }
  }
});

test('las nueve especies admiten accesorios con distintas poses y dentro del presupuesto de triángulos',()=>{
  for(const [i,race] of SPECIES_ART_INDICES.entries()) for(const small of [true,false]) {
    const paint={
      physique:['slim','athletic','broad','curvy','stout','regular'][i%6],
      pose:race==='tiefling' ? 'guard' : ['advance','rest','guard'][i%3],
      age:['young','mature','elder'][i%3],expression:['smile','smirk','stern','worried'][i%4],
      head:'open',patch:i%2 ? 'right':'left',beard:'long',hair:small ? 'mane':'braid',
      crown:'laurel',earrings:'ring',necklace:'beads',pack:'expedition',pouches:'vials',book:'show',
      cloak:'long',cuffs:'wraps',...(small ?
        {chest:'tunic',shoulders:'fur',collar:'ruff',belt:'sash',skirt:'petals',boots:'ridge'} :
        {chest:'scales',shoulders:'leaf',collar:'high',belt:'jewel',skirt:'strips',boots:'wrapped'}),
    };
    const gear=small ? {armor:'Heavy',armorStyle:'fullSuit',primary:'bow',secondary:'curved'} :
      {armor:'Light',armorStyle:'riveted',primary:'staff',secondary:'shield'};
    const g=sculpt({race,style:'fighter',paint,...gear},small);
    for(const attr of Object.values(g.attributes)) assert.ok(attr.array.every(Number.isFinite));
    assert.ok(g.index.count/3 <= (small ? 5000 : 30000),race+' '+g.index.count/3);
    assert.equal(g.groups.length,0);
    g.dispose();
  }
});
