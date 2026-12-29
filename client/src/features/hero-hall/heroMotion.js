import { Quaternion, Vector3 } from 'three';
import { isStowed } from './armory.js';

// Ritmo en radianes por segundo. El giro presenta un hombro, la guardia
// flexiona el brazo libre y la amplitud regula el arco de las acciones.
const styles = {
  barbarian: { pace:2.24, lean:.116, turn:.14, guard:.15, width:.19, arc:1.22, salute:'roar' },
  bard:      { pace:1.96, lean:-.04, turn:-.21, guard:.29, width:.14, arc:.89, salute:'bow' },
  cleric:    { pace:1.54, lean:.024, turn:.08, guard:.22, width:.06, arc:.85, salute:'bless' },
  druid:     { pace:1.44, lean:.055, turn:-.16, guard:.16, width:.11, arc:.94, salute:'bless' },
  fighter:   { pace:1.92, lean:.066, turn:.26, guard:.31, width:.09, arc:1, salute:'raise' },
  monk:      { pace:1.29, lean:.047, turn:.32, guard:.63, width:.16, arc:1.08, salute:'bow' },
  paladin:   { pace:1.49, lean:-.048, turn:.16, guard:.19, width:.09, arc:1.07, salute:'raise' },
  ranger:    { pace:1.78, lean:.074, turn:-.28, guard:.28, width:.08, arc:.86, salute:'nod' },
  rogue:     { pace:2.09, lean:.157, turn:-.34, guard:.42, width:.12, arc:.76, salute:'nod' },
  sorcerer:  { pace:2.04, lean:-.063, turn:-.14, guard:.39, width:.22, arc:1.15, salute:'roar' },
  warlock:   { pace:1.71, lean:.044, turn:.22, guard:.46, width:.18, arc:1.04, salute:'bless' },
  wizard:    { pace:1.38, lean:.073, turn:-.11, guard:.32, width:.075, arc:.88, salute:'nod' },
};
const casters=new Set(['sorcerer','wizard','warlock','cleric','druid']);
const sides=[-1,1];
const heightDelta=(bone,angle)=>bone.position.y*(Math.cos(angle)-1)-bone.position.z*Math.sin(angle);
const clamp=t=>Math.max(0,Math.min(1,t));
const ease=t=>t*t*(3-2*t);
const rise=(t,a,b)=>ease(clamp((t-a)/(b-a)));
const gesture=(t,a,b,c,d)=>rise(t,a,b)-rise(t,c,d);

// El reposo se evalúa por tiempo absoluto. No se acumulan desplazamientos
// al pausar, cambiar de equipo o interrumpir una acción.
export function idleMotion(style,seconds) {
  const profile=styles[style] ?? styles.fighter;
  const phase=seconds*profile.pace;
  const cycle=seconds%(4.1+profile.pace);
  const blink=gesture(cycle,.92,1,1.025,1.15)+gesture(cycle,3.8,3.87,3.89,4.03);
  const scan=gesture(cycle,1.04,1.62,2.4,3.23)-.66*gesture(cycle,3.88,4.34,4.65,5.25);
  return {breath:Math.sin(phase)+.16*Math.sin(phase*2), sway:Math.sin(phase*.5), scan, blink};
}

export const demoSeconds=5.45;
export function heroPreview(t,visual) {
  const kind=['bow','crossbow'].includes(visual.primary) ? 'ranged' :
    casters.has(visual.style) || visual.primary==='staff' ? 'cast' : 'melee';
  return {
    walk:gesture(t,0,.24,1.24,1.52),stride:t*Math.PI*4,kind,
    attack:clamp((t-1.6)/.98),
    block:gesture(t,2.78,3.05,3.22,3.65),
    victory:clamp((t-3.78)/(demoSeconds-3.78)),
  };
}

export function poseHero(rig,visual,action,seconds) {
  const {byName}=rig;
  const {style,primary,secondary,paint}=visual;
  const {lean,turn,guard,width,arc,salute}=styles[style] ?? styles.fighter;
  const {walk=0,stride=0,attack=0,kind='melee',recoil=0,block=0,dodge=0,victory=0,collapse=0}=action;
  const rotate=(name,x,y=0,z=0)=>byName.get(name)?.bone.rotation.set(x,y,z);
  const rest=seconds==null ? null : idleMotion(style,seconds);
  const standing=1-collapse;
  const saluteWeight=gesture(victory,0,.32,.61,1)*standing;
  const bow=salute==='bow' ? saluteWeight : 0;
  const roar=salute==='roar' ? saluteWeight : 0;
  const nod=salute==='nod' ? saluteWeight : 0;
  const bless=salute==='bless' ? saluteWeight : 0;
  const raise=salute==='raise' ? saluteWeight : 0;
  const winding=gesture(attack,0,.24,.25,.55)*standing;
  const release=gesture(attack,.22,.52,.56,1)*standing;
  const swing=winding+release;
  const cast=kind==='cast', ranged=kind==='ranged';
  const power=cast || ranged ? 0 : release*arc;
  const quiet=standing*(1-clamp(Math.max(walk,swing,block,dodge,recoil,saluteWeight)));
  const stance=rest ? quiet*(paint?.pose==='rest' ? .44 : paint?.pose==='advance' ? .66 : 1) : 0;
  const breath=(rest?.breath ?? 0)*standing*(1-.66*swing);
  const sway=(rest?.sway ?? 0)*quiet;
  const glance=(rest?.scan ?? 0)*quiet;
  const step=Math.sin(stride)*walk;
  const shift=Math.cos(stride)*walk;
  const twist=turn*stance+.127*step-(ranged ? .58 : .29)*winding+
    (cast ? .21 : ranged ? -.24 : .49*arc)*release+.31*block-.46*dodge+.14*roar;
  const pitch=lean*stance-.022*breath+.094*walk+.18*power-.22*recoil+.08*block+
    .103*dodge+.36*bow-.13*roar-.078*raise+.07*nod+.64*collapse;
  const h=byName.get('torso').rest.y/1.48;
  const torso=byName.get('torso').bone;
  let pelvis=0;
  torso.scale.y=1+.014*breath;
  rotate('torso',pitch,twist,.045*step+.021*sway-.15*dodge+.08*collapse);
  rotate('head',-.49*pitch+.015*breath+.23*nod+.15*bow-.15*roar+.55*collapse+.06*block,
    -.74*twist+glance*(style==='ranger' || style==='rogue' ? .28 : .13),.022*sway-.04*glance);
  // El retardo de la tela y las puntas del pelo sigue al impulso, no al
  // reloj de renderizado. Las raíces permanecen en la cabeza y los hombros.
  const trail=gesture(attack,.38,.69,.7,1)*standing;
  const flow=.17*walk+.093*shift+.14*trail+.07*recoil+.032*breath;
  rotate('cape',flow+.17*collapse,.085*step-.18*trail+.027*sway,.026*shift);
  rotate('hair',.47*flow+.21*pitch-.08*release,.1*shift-.16*trail,.065*step+.041*sway);
  rotate('tail',.48*flow,.39*step+.11*sway-.17*trail);
  for(const s of sides) {
    const eye=byName.get('eye'+s)?.bone;
    if (eye) eye.scale.y=1-.94*Math.max(rest?.blink ?? 0,collapse);
    const main=s<0;
    const side=s*step;
    const lift=Math.max(0,s*shift);
    const brace=.77*collapse+.28*block+.24*dodge;
    const hip=byName.get('hip'+s);
    // Compensar la altura perdida al flexionar. El pie de apoyo queda
    // plantado sobre la peana y solo el pie en vuelo se despega.
    const thigh=-.41*side-.31*lift-brace-.09*power;
    const knee=.78*lift+2*brace+.14*power;
    const ankle=thigh+knee;
    const sink=heightDelta(byName.get('knee'+s).bone,thigh)+heightDelta(byName.get('foot'+s).bone,ankle)-.097*h*lift;
    hip.bone.position.y=hip.rest.y-sink;
    pelvis+=sink*.5;
    rotate('hip'+s,thigh);
    rotate('knee'+s,knee);
    rotate('foot'+s,-ankle+.19*side*lift);
    const shield=!main && secondary==='shield';
    const long=main && (primary==='staff' || primary==='spear') && !isStowed(paint ?? {},primary);
    const guardArm=main ? (style==='monk' ? .52 : guard*.37) : guard;
    const swingArm=side*(long ? .18 : shield ? .24 : .46);
    const protect=block*(main ? .34 : shield ? .62 : .93);
    const triumph=main ? 1.14*raise+1.55*roar+.24*nod : 1.29*roar+1.24*bless+.18*raise;
    let reach, bend, wrist;
    if(cast) {
      const focus=main && long ? .43 : main ? .89 : 1.13;
      reach=focus*(.54*winding+release);
      bend=(main ? .46 : .68)*winding-.16*release;
      wrist=.39*release-.14*winding;
    } else if(ranged) {
      reach=main ? .69*swing : .78*winding+.36*release;
      bend=main ? -.39*swing : .56*winding+.06*release;
      wrist=main ? .31*swing : .24*release;
    } else {
      reach=main ? arc*(.86*winding+.69*release) : .24*swing;
      if (style==='monk' && main) reach+=.38*release;
      bend=main ? .53*winding-.39*release : .15*swing;
      wrist=main ? .17*winding+1.06*power : 0;
    }
    const load=long ? .53 : shield ? .69 : 1;
    const open=width*stance+(cast ? .41 : .14)*swing+.09*dodge+.46*roar+.28*bless;
    const slash=main && !ranged && !cast ? .65*release-.37*winding : 0;
    rotate('arm'+s,swingArm-.32*guardArm*stance-.022*breath+.21*recoil-
      reach-protect-triumph*load+.15*collapse,
      (main ? .12 : -.21)*swing-s*.29*block+slash,s*open);
    rotate('elbow'+s,-guardArm*stance-.021*breath-bend-(long ? .31 : .11)*walk-.37*protect-.24*recoil-.18*triumph);
    rotate('hand'+s,wrist+.35*guardArm*stance-.21*swingArm+.55*protect+.33*triumph,0,
      main ? -.39*winding+.28*power-.13*raise+(long ? 1.06*Math.sqrt(collapse) : 0) : -.24*bless);
  }
  torso.position.y=byName.get('torso').rest.y-pelvis;
  const string=byName.get('string')?.bone;
  if (string) {
    string.position.subVectors(byName.get('string').rest,byName.get('hand-1').rest);
    if (ranged && swing>0) aimBow(rig,attack,standing);
  }
}

// Cinemática inversa de dos segmentos en el espacio del torso. La ley de
// cosenos conserva la longitud de cada brazo aunque cambie la complexión.
function reachFor(rig,s,target,weight,pole,orientation) {
  const arm=rig.byName.get('arm'+s).bone, elbow=rig.byName.get('elbow'+s).bone;
  const hand=rig.byName.get('hand'+s).bone;
  const a=elbow.position.length(), b=hand.position.length();
  const axis=target.clone().sub(arm.position);
  const distance=Math.max(Math.abs(a-b)+.001,Math.min(axis.length(),a+b-.001));
  axis.normalize();
  const along=(a*a+distance*distance-b*b)/(2*distance);
  const up=pole.addScaledVector(axis,-pole.dot(axis)).normalize();
  const upper=up.multiplyScalar(Math.sqrt(Math.max(0,a*a-along*along))).addScaledVector(axis,along);
  const lower=axis.multiplyScalar(distance).sub(upper);
  const shoulder=new Quaternion().setFromUnitVectors(elbow.position.clone().normalize(),upper.normalize());
  const forearm=new Quaternion().setFromUnitVectors(hand.position.clone().normalize(),lower.normalize());
  const wrist=forearm.clone().invert().multiply(orientation);
  arm.quaternion.slerp(shoulder,weight);
  elbow.quaternion.slerp(shoulder.invert().multiply(forearm),weight);
  hand.quaternion.slerp(wrist,weight);
  return hand.position.clone().applyQuaternion(elbow.quaternion).add(elbow.position)
    .applyQuaternion(arm.quaternion).add(arm.position);
}

function aimBow(rig,t,standing) {
  const aim=gesture(t,0,.24,.63,1)*standing;
  const tension=gesture(t,.2,.44,.49,.59)*standing;
  const span=rig.byName.get('arm1').bone.position.x;
  const arm=rig.byName.get('arm-1').bone;
  const length=rig.byName.get('elbow-1').bone.position.length()+rig.byName.get('hand-1').bone.position.length();
  const grip=new Vector3(-span*.52,arm.position.y,length*.92);
  const yaw=new Quaternion().setFromAxisAngle(new Vector3(0,1,0),1.13);
  const bow=reachFor(rig,-1,grip,aim,new Vector3(-1,-1,0),yaw);
  const string=rig.byName.get('string').bone;
  const anchor=string.position.clone().applyQuaternion(yaw).add(bow);
  const draw=anchor.clone().lerp(new Vector3(span*.22,arm.position.y+.04,.41),tension);
  const fingers=reachFor(rig,1,draw,aim,new Vector3(1,.2,-.4),new Quaternion());
  const pull=gesture(t,.08,.24,.49,.61)*standing;
  string.position.lerp(fingers.sub(bow).applyQuaternion(yaw.invert()),pull);
}
