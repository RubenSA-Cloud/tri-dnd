import test from 'node:test';
import assert from 'node:assert/strict';
import { SPECIES_ART_INDICES, CLASS_ART_INDICES } from '../../lib/creatorArt.js';
import { variation } from './variations.js';
import { figureFrame, paintModel } from './palette.js';
import { garments } from './wardrobe.js';
import { sculptBase } from './sculpt.js';

test('el azar respeta los rasgos de especie, los distintivos y la forma de llevar el equipo',()=>{
  const paint = Object.freeze({head:'visor',carry:'stowed',shieldStyle:'kite',quiver:'hide',book:'show'});
  for (const race of SPECIES_ART_INDICES) for (const style of CLASS_ART_INDICES) {
    const visual = Object.freeze({race,style,paint,armor:'Heavy',primary:'sword',secondary:'shield'});
    const next = variation(visual,()=>.23);
    const model = paintModel({...visual,paint:next});
    assert.notDeepEqual(next,variation(visual,()=>.95));
    for (const key of ['race','style','primary','secondary','armor','inventory','avatar_path']) {
      assert.ok(!Object.hasOwn(next,key));
    }
    for (const [key,value] of Object.entries(paint)) assert.equal(next[key],value);
    for (const key of ['mantle','motif','memento']) assert.equal(model[key],paintModel(visual)[key]);
    if (race==='dragonborn') assert.ok(!next.hair && !next.beard);
    if (race==='dwarf') assert.notEqual(next.beard,'none');
  }
});

test('la cámara distingue cada prenda y encuadra toda la peana al girar',()=>{
  for (const size of [{width:320,height:220},{width:470,height:600}]) {
    for (const race of SPECIES_ART_INDICES) {
      const visual = {race};
      const full = figureFrame(visual,size,false);
      for (const part of Object.keys(garments)) {
        const {zoom,center} = figureFrame(visual,size,part);
        assert.ok(zoom>full.zoom && center>0,part+' '+race);
      }
    }
    const {zoom,center,tilt} = figureFrame({},size,'base');
    for (const base of ['slate','moss','sand','snow','lava','temple']) {
      const mesh = sculptBase({paint:{base,rim:'coal'}});
      const pos = mesh.attributes.position;
      for (let i=0;i<pos.count;i++) {
        const radius = Math.hypot(pos.getX(i),pos.getZ(i));
        assert.ok(radius*zoom < size.width/2);
        assert.ok((Math.abs(pos.getY(i)*Math.cos(tilt)-center)+radius*Math.sin(tilt))*zoom < size.height/2);
      }
      mesh.dispose();
    }
  }
});
