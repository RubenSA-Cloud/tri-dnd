import test from 'node:test';
import assert from 'node:assert/strict';
import { cinematicPose, duelFrame, tremor } from '../domain/cinematic.js';
import { collapsePose, figureTransition } from '../domain/defeat.js';
import { attackReaction, celebrationPhase, continueWalk, damageWeight, defensePose, reactionWeight, strikePhase, walkPose } from '../domain/tokenMotion.js';

const home = { x: 2, z: 5, zoom: 60 };
const end = { x: 20, z: 5 };
const view = { azimuth: 0, tilt: 0.4 };
const size = { width: 390, height: 844 };

test('el duelo encaja en el móvil al rotar y el crítico acerca si hay espacio', () => {
  const frame = (b, angle = 0, crit = false) => duelFrame(home, b, 60, size, { ...view, azimuth: angle }, 1, 1, crit);
  assert.ok(frame(end).zoom * 18 < size.width);
  assert.ok(frame(end, Math.PI / 2).zoom * 18 * Math.cos(view.tilt) < size.height - 430);
  assert.ok(frame(home, 0, true).zoom > frame(home).zoom);
  assert.equal(frame(end).x, 11);
});

test('la segunda toma sale de la primera, sin perder la vista original', () => {
  const from = { x: 12, z: 6, zoom: 74 };
  const goal = { ...end, zoom: 35 };
  const shot = { start: 100, contact: 800, from, goal, home };
  assert.deepEqual(cinematicPose(shot, 100), from);
  assert.deepEqual(cinematicPose(shot, 800), goal);
  assert.ok(Math.abs(cinematicPose(shot, 1569).zoom - home.zoom) < 0.01);
  assert.equal(cinematicPose(shot, 1570), null);
  assert.equal(tremor(-1, 1, 60), null);
  assert.equal(tremor(290, 1, 60), null);
  assert.equal(tremor(31, 1, 60).x, 2 * tremor(31, 0.5, 60).x);
});

test('la cámara sigue la curva de la marcha, con intensidad graduable', () => {
  const walk = { start: 0, duration: 600, points: [[0,0],[0,2],[2,2]].map(([x,z]) => ({x,z,y:0})) };
  const shot = { start: 0, from: home, home, walk, intensity: 0.5 };
  assert.deepEqual(cinematicPose(shot, 300), { ...home, z: 6 });
  assert.deepEqual(cinematicPose(shot, 600), { ...home, x: 3, z: 6 });
  assert.equal(cinematicPose(shot, 1190), null);
});

test('el roce frena de frente, el crítico retiene la pose y el daño escala con límite', () => {
  const react = (v) => attackReaction({ createdAt: 0, ...v }, home, end, 1);
  assert.ok(react({ type: 'miss', deflected: true }).dx > 0);
  const crit = react({ type: 'hit', critical: true });
  assert.equal(reactionWeight(crit, crit.start + 130), reactionWeight(crit, crit.start + 190));
  assert.ok(damageWeight({ value: 14 }) > damageWeight({ value: 14, absorbed: 12 }));
  assert.equal(damageWeight({ value: 9999 }), 1.32);
});

test('un fallo esquiva sin impacto, un desvío cubre y el daño absorbido no empuja el cuerpo',()=>{
  const pose={};
  const react=v=>attackReaction({createdAt:100,...v},home,end,1);
  defensePose(pose,react({type:'miss'}),null,300);
  assert.ok(pose.dodge>.9);
  assert.equal(pose.recoil,0);
  defensePose(pose,react({type:'miss',deflected:true}),null,300);
  assert.ok(pose.block>.9);
  assert.equal(pose.dodge+pose.recoil,0);
  defensePose(pose,react({type:'hit'}),null,300);
  assert.ok(pose.recoil>.9);
  defensePose(pose,react({type:'hit'}),{createdAt:160},300);
  assert.equal(pose.recoil,0);
  defensePose(pose,null,null,300);
  assert.deepEqual(pose,{recoil:0,dodge:0,block:0});
});

test('interrumpir el camino enlaza la posición actual y la recuperación puede invertir una caída',()=>{
  const first={start:5,duration:600,points:[{x:0,y:.12,z:0},{x:2,y:.12,z:0}]};
  const next={start:305,duration:320,points:[first.points[1],{x:2,y:.12,z:1}]};
  const current={}, resumed={};
  walkPose(first,305,current);
  walkPose(continueWalk(next,first,305),305,resumed);
  assert.deepEqual(resumed,current);
  assert.deepEqual(first.points[1],{x:2,y:.12,z:0});
  assert.equal(continueWalk(null,first,305),null);
  const drop=figureTransition(null,true,305,false);
  const back=figureTransition(drop,false,555,false);
  assert.equal(collapsePose(back,555),.5);
  assert.equal(collapsePose(back,1500),0);
  assert.equal(collapsePose(drop,1500),1);
  assert.equal(collapsePose(figureTransition(null,false,1900,false),1900),1);
});

test('los relojes de combate expiran sin volver a iniciar golpes ni victorias',()=>{
  const strike={start:1000,kind:'melee',critical:true};
  assert.equal(strikePhase(strike,1160),strikePhase(strike,1210));
  assert.equal(strikePhase(strike,1500),0);
  assert.equal(celebrationPhase(null,500),0);
  assert.ok(celebrationPhase(1000,1700)>.3);
  assert.equal(celebrationPhase(1000,2600),0);
});
