import test from 'node:test';
import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';
import { classDetails } from '../../../../shared/classDetails.mjs';
import { CLASS_ART_INDICES } from '../../lib/creatorArt.js';
import { classStyle, resetWardrobe } from './wardrobe.js';
import { paintModel } from './palette.js';
import { sculpt } from './sculpt.js';

test('los doce estilos son distintos y solo cambian los distintivos automáticos',()=>{
  const seen=new Set();
  for(const style of CLASS_ART_INDICES) {
    const pieces=classStyle(style);
    seen.add(JSON.stringify(pieces));
    const paint=Object.freeze({mantle:'none',memento:'lute',hair:'bun',scar:'brow',cloakDye:'wine'});
    const m=paintModel({style,paint});
    assert.equal(m.mantle,'none');
    assert.equal(m.memento,'lute');
    assert.equal(m.motif,pieces.motif);
    for(const [key,value] of Object.entries(pieces)) {
      assert.ok(Object.hasOwn(classDetails[key].options,value));
      assert.equal(paintModel({style})[key],value);
    }
    const restored=resetWardrobe(paint);
    assert.deepEqual(restored,{hair:'bun',scar:'brow'});
    const reset=paintModel({style,paint:restored});
    for(const [key,value] of Object.entries(pieces)) assert.equal(reset[key],value);
  }
  assert.equal(seen.size,12);
  for(const visual of [{},{style:'inventada'},{creature:'bandit', style:'rogue'}]){
    const m=paintModel(visual);
    for(const key of Object.keys(classDetails)) assert.equal(m[key],'none');
  }
});

test('cada realce, motivo y adorno tiene forma propia en ambos niveles de detalle',()=>{
  for (const small of [true,false]) for (const [part,{options}] of Object.entries(classDetails)) {
    const seen=[];
    for (const value of Object.keys(options)) {
      const g=sculpt({race:'human',style:'monk',paint:{[part]:value}},small);
      const vertices=g.attributes.position.array;
      assert.ok(vertices.every(Number.isFinite));
      assert.ok(!seen.some(v=>isDeepStrictEqual(v,vertices)),value);
      seen.push(vertices);
      g.dispose();
    }
  }
});

test('las combinaciones más cargadas de distintivos, atuendo y equipo conservan una sola malla ligera',()=>{
  const paint={head:'open',patch:'right',beard:'long',expression:'smile',necklace:'beads',
    earrings:'ring',crown:'laurel',pack:'expedition',pouches:'vials',cloak:'long',cuffs:'wraps',
    mantle:'branches',motif:'arcane'};
  for (const small of [true,false]) {
    const model=small ? {
      armor:'Heavy',armorStyle:'fullSuit',primary:'bow',
      paint:{...paint,book:'show',hair:'bob',chest:'tunic',shoulders:'fur',collar:'ruff',
        belt:'sash',skirt:'petals',boots:'ridge',memento:'pipes'},
    } : {
      armor:'Light',armorStyle:'riveted',primary:'axe',
      paint:{...paint,hair:'braid',chest:'scales',shoulders:'leaf',collar:'high',
        belt:'jewel',skirt:'strips',boots:'wrapped',memento:'lute'},
    };
    const g=sculpt({race:'tiefling',style:'fighter',secondary:'shield',...model},small);
    assert.ok(g.index.count/3 <= (small ? 5000 : 30000),String(g.index.count/3));
    assert.equal(g.groups.length,0);
    for(const a of Object.values(g.attributes)) assert.ok(a.array.every(Number.isFinite));
    g.dispose();
  }
});
