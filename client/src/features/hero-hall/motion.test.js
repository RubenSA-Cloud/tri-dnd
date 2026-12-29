import test from 'node:test';
import assert from 'node:assert/strict';
import { CLASS_ART_INDICES, SPECIES_ART_INDICES } from '../../lib/creatorArt.js';
import { Vector3 } from 'three';
import { idleMotion, demoSeconds } from './heroMotion.js';
import { enemyVisual } from './enemies.js';
import { sculpt } from './sculpt.js';
import { poseFigure, previewMotion, rigFigure } from './motion.js';

test('el paso alterna piernas y brazos, el equipo sigue la mano y la peana permanece fija', () => {
  const visual = { race:'dwarf', style:'fighter', primary:'sword', secondary:'shield', paint:{cloak:'long',pack:'expedition'} };
  const geometry = sculpt(visual);
  const rig = rigFigure(geometry);
  const joint = (name) => rig.byName.get(name).bone;
  poseFigure(rig,visual,previewMotion(.625,visual));
  assert.ok(joint('hip1').rotation.x * joint('hip-1').rotation.x < 0);
  assert.ok(joint('cape').rotation.x > 0);
  assert.ok(joint('arm1').rotation.x * joint('hip1').rotation.x < 0);
  poseFigure(rig,visual,previewMotion(2.2,visual));
  assert.ok(joint('hand-1').rotation.x > .5);
  assert.equal(joint('hand-1').parent, joint('elbow-1'));
  assert.equal(joint('elbow-1').parent, joint('arm-1'));
  assert.equal(rig.root.rotation.x,0);
  poseFigure(rig,visual,{});
  for (const bone of rig.skeleton.bones) assert.equal(bone.quaternion.w,1);
  rig.skeleton.dispose();
  geometry.dispose();
});

test('las criaturas públicas generan articulaciones válidas también para nombres sin modelo propio', () => {
  const names = ['Lobo','Araña','Dragón','Bandido arquero','Esqueleto','Mefito de magma','Azer guardián',
    'Ghoul','Vhorra, la Escoria Roja','Caballero','Trasgo','Orco','Cultista','Figura extraña'];
  for (const name of names) {
    const visual = enemyVisual(name);
    const geometry = sculpt(visual,true);
    const rig = rigFigure(geometry);
    assert.ok(geometry.attributes.skinIndex.array.every((i) => i < rig.skeleton.bones.length), name);
    assert.ok(geometry.index.count/3 <= 5000,name);
    for (const kind of ['melee','ranged','cast']) {
      poseFigure(rig,visual,{kind,attack:.48,walk:.6,stride:1.8,recoil:.1});
      rig.root.updateMatrixWorld(true);
      rig.skeleton.update();
      assert.ok(rig.skeleton.boneMatrices.every(Number.isFinite), name);
    }
    geometry.dispose();
    rig.skeleton.dispose();
  }
  assert.equal(enemyVisual('Bandido arquero').primary,'bow');
  assert.equal(enemyVisual('Figura extraña').creature,'bandit');
});

function withRig(visual,small,run) {
  const g=sculpt(visual,small);
  const rig=rigFigure(g);
  try {
    run(rig,name=>rig.byName.get(name).bone);
  } finally {
    rig.skeleton.dispose();
    g.dispose();
  }
}

test('las doce posturas y las acciones de clase conservan la peana fija',()=>{
  const stances=new Set(), actions=new Set();
  for(const style of CLASS_ART_INDICES) {
    const visual={style,race:'human',paint:{head:'open',hair:'waves',cloak:'long'}};
    withRig(visual,false,(rig,bone)=>{
      const sample=t=>{
        poseFigure(rig,visual,previewMotion(t,visual),t);
        rig.root.updateMatrixWorld(true);
        rig.skeleton.update();
        assert.ok(rig.skeleton.boneMatrices.every(Number.isFinite),style);
        assert.equal(rig.root.rotation.x,0);
        assert.equal(rig.root.position.length(),0);
        return ['head','torso','arm-1','arm1','elbow1'].flatMap(n=>bone(n).quaternion.toArray()).join(',');
      };
      stances.add(sample(0));
      for(const t of [.4,1.3,1.82,2.1,3.06,4.52,demoSeconds]) sample(t);
      actions.add(sample(2.12));
      assert.ok(Math.abs(bone('hair').rotation.x)>.001);
      assert.ok(Math.abs(bone('cape').rotation.x)>.001);
      poseFigure(rig,visual,{},1.01);
      assert.ok(bone('eye1').scale.y<.1);
      assert.equal(bone('eye1').scale.y,bone('eye-1').scale.y);
      // Cambiar a movimiento reducido a mitad de parpadeo restituye todo.
      poseFigure(rig,visual,{});
      for (const b of rig.skeleton.bones) {
        assert.equal(b.quaternion.w,1,b.name);
        assert.equal(b.scale.y,1,b.name);
      }
    });
  }
  assert.equal(stances.size,12);
  assert.ok(actions.size>=8);
  assert.equal(idleMotion('wizard',1.25).blink,0);
});

test('la mano de tiro alcanza la cuerda sin estirar huesos y el arco guardado no tensa',()=>{
  for (const [i,race] of SPECIES_ART_INDICES.entries()) for(const small of [true,false]) {
    const visual={style:'ranger',race,primary:'bow',paint:{physique:['broad','slim','athletic'][i%3]}};
    withRig(visual,small,(rig,bone)=>{
      const length=bone('hand1').position.length();
      const nock=bone('string').position.clone();
      for(const attack of [.25,.37,.45,.49]) {
        poseFigure(rig,visual,{attack,kind:'ranged'},1.7);
        rig.root.updateMatrixWorld(true);
        const point=name=>bone(name).getWorldPosition(new Vector3());
        assert.ok(point('hand1').distanceTo(point('string'))<.001,race);
        assert.equal(length,bone('hand1').position.length());
      }
      poseFigure(rig,visual,{});
      assert.ok(bone('string').position.distanceTo(nock)<1e-6);
    });
    withRig({...visual,paint:{carry:'stowed'}},small,rig=>assert.ok(!rig.byName.has('string')));
  }
});

test('un pie permanece apoyado y el bastón del mago no atraviesa la peana al caminar y caer',()=>{
  for (const race of SPECIES_ART_INDICES) {
    const visual={race,style:'wizard',primary:'staff'};
    withRig(visual,true,(rig,bone)=>{
      const bottom=new Vector3(.032,.04-rig.byName.get('hand-1').rest.y,0);
      for (let i=0;i<=75;i++) {
        const t=i/10;
        const action=t<demoSeconds ? previewMotion(t,visual) : {collapse:(t-5.5)/2};
        poseFigure(rig,visual,action,t);
        rig.root.updateMatrixWorld(true);
        const feet=[-1,1].map(s=>bone('foot'+s).getWorldPosition(new Vector3()).y);
        assert.ok(Math.abs(Math.min(...feet)-rig.byName.get('foot1').rest.y)<1e-6,race+' '+t);
        assert.ok(bone('hand-1').localToWorld(bottom.clone()).y>=0,race+' '+t);
      }
    });
  }
});
