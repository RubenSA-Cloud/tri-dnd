import { cloth, hide, steel, shade } from './finishes.js';
import { paints } from './palette.js';

const linen=cloth('#e2cfab');
const glove=hide('#38262a');
const interpolate=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);

// La cadena conserva los pivotes de animación y del equipo. Las manos
// libres caen a distintas alturas y el codo se separa ligeramente del torso.
export function armPose(m,s,item) {
  const {w,h,pose,style}=m;
  const raised=pose==='advance' && s<0;
  const free=!item && !raised && style!=='monk';
  const rest=pose==='rest';
  const shift=free ? s*(rest ? .036 : .021) : 0;
  const shoulder=[.457*s*w,(2.211-shift)*h,0];
  const elbow=[(free ? .636 : .602)*s*w,(1.739-shift)*h,raised ? .159 : free ? -.075+s*.043 : -.021];
  const hand=free ?
    [(rest ? .58 : .606)*s*w,(1.307-shift*1.6)*h,(rest ? .189 : .253)-s*.074] :
    [(rest ? .592 : .666)*s*w,(rest ? 1.283 : raised ? 1.942 : 1.574)*h,rest ? .211 : raised ? .632 : .471];
  return {shoulder,elbow,hand,free};
}

export function sculptArm({sweep,blend,joint,small},m,s,{shoulder,elbow,hand}) {
  const {w,h,armor,style,outfit,baseLayer}=m;
  const skin=paints[m.skin], cut=outfit.chest.cut;
  const bare=baseLayer ? ['bare','wrap'].includes(cut) : !armor && ['barbarian','monk'].includes(style);
  const short=baseLayer && (cut==='lace' || cut==='jerkin');
  const top=bare ? skin : baseLayer ? (cut==='jerkin' || cut==='mantlelet' ? linen : outfit.chest.color) :
    ['mesh','mailShirt','ringed'].includes(m.armorStyle) ? outfit.chest.color : shade(m.dye,.79);
  const lower=short ? skin : top;
  const rolled=outfit.cuffs.cut==='none';
  const upper=(t,r,d=r)=>[...interpolate(shoulder,elbow,t),r*w,d*w];
  const fore=(t,r,d=r)=>[...interpolate(elbow,hand,t),r*w,d*w];
  joint('arm'+s,'torso',shoulder);
  joint('elbow'+s,'arm'+s,elbow);
  joint('arm'+s);

  // Un solo contorno atraviesa el codo. La bisectriz reparte la flexión
  // incluso cuando se adelanta el brazo o se empuña una espada.
  const axis=hand.map((v,i)=>v-shoulder[i]);
  const length=Math.hypot(...axis);
  const weight=(x,y,z)=>.5+((x-elbow[0])*axis[0]+(y-elbow[1])*axis[1]+(z-elbow[2])*axis[2])/(length*.31*h);
  // Redondear el interior del codo evita invertir anillos al doblar el brazo.
  const bend=(t,r)=>{
    const a=interpolate(shoulder,elbow,.66), b=interpolate(elbow,hand,.34);
    const center=interpolate(interpolate(a,elbow,t),interpolate(elbow,b,t),t);
    return [...center,r*w,(r+.005)*w];
  };
  const path=[
    [s*.291*w,2.248*h,0,.087*w,.122*w],
    [s*.44*w,shoulder[1]-.008*h,0,.141*w,.163*w],
    upper(.22,.172,.177),upper(.46,.144,.157),upper(.61,.143,.163),
    bend(.21,.125),bend(.5,.118),
    bend(.78,.127),fore(.37,.131,.127),fore(.69,.099),fore(.94,.078),fore(1,.071),
  ];
  blend('elbow'+s,weight,()=>sweep(small ? path.filter((_,i)=>![3,5,8,10].includes(i)) : path,
    lower,small ? 5 : 14,1));
  if (short) {
    const cuff=cut==='jerkin' ? shade(linen,.71) : linen;
    sweep([path[0],[s*.432*w,shoulder[1]-.015*h,0,.16*w,.174*w],upper(.2,.193,.206),upper(.42,.185,.199),upper(.62,.166,.168)],top,small ? 6 : 16);
    sweep([upper(.564,.176,.18),upper(.602,.184,.188),upper(.68,.166,.171),upper(.712,.149,.158)],cuff,small ? 6 : 16,1);
  } else if (!bare && !baseLayer && !small) {
    sweep([upper(.63,.158,.172),upper(.77,.15,.154)],shade(m.dye,.57),12,1);
    sweep([upper(.752,.155,.161),upper(.795,.148,.156)],steel(paints[m.trim]),12,1);
  }
  joint('elbow'+s);
  if (!bare && !short && rolled) {
    sweep([fore(.74,.101),fore(.82,.113),fore(.904,.106),fore(.935,.089)],shade(top,.68),small ? 5 : 12,1);
  }
  return lower;
}

export function sculptHand({sweep,blend,joint,small},m,s,{elbow,hand,free}) {
  const {w,h,armor}=m;
  const gauntlet=armor==='Heavy' || armor==='Medium';
  const skin=gauntlet ? glove : paints[m.skin];
  const back=gauntlet ? steel('#92a4b7') : skin;
  const length=Math.max(.78,Math.min(1.1,(w+h)*.5));
  const p=(x,y,z,r,d=r)=>[hand[0]+s*x*w,hand[1]+y*length,hand[2]+z*w,r*w,d*w];
  const wrist=interpolate(hand,elbow,.21);
  joint('hand'+s,'elbow'+s,hand);
  const axis=hand.map((v,i)=>v-elbow[i]);
  const distance=Math.hypot(...axis);
  const weight=(x,y,z)=>.24-((x-hand[0])*axis[0]+(y-hand[1])*axis[1]+(z-hand[2])*axis[2])/(distance*.193*w);
  blend('elbow'+s,weight,()=>sweep([[...wrist,.081*w,.078*w],
    p(.005,.028,-.028,.09,.081),p(.003,-.036,.019,.093,.092),
    p(free ? -.008 : 0,-.088,.038,.071,.083)],skin,small ? 4 : 10));
  if (small) {
    sweep(free ? [p(0,-.06,.049,.079),p(-.036,-.184,.084,.052),p(-.07,-.231,.077,.029)] :
      [p(.04,.053,.077,.068),p(.029,-.075,.083,.073)],back,4);
    return;
  }
  for(let i=0;i<4;i++) {
    const z=.101-i*.052, reach=[.143,.163,.147,.111][i];
    const y=.062-i*.047;
    const finger=free ? [
      p(.029,-.054,z,.033),p(.008,-.107,z+.023,.03),
      p(-.013,-.092-reach*.58,z+.033,.026),p(-.048,-.089-reach*.89,z+.026,.022),
      p(-.071,-.081-reach,z+.007,.012),
    ] : [
      p(.076,y-.026,.023,.032),p(.084,y,.081,.033),p(.045,y,.114,.03),
      p(-.017,y-.005,.104,.026),p(-.051,y-.011,.072,.018),
    ];
    sweep(finger,skin,6);
    if(gauntlet) sweep(finger.slice(0,3).map(([x,y,z,r])=>[x,y,z,r*1.1]),back,6,1);
  }
  sweep(free ? [p(-.042,.002,.061,.048),p(-.061,-.049,.119,.038),
    p(-.084,-.116,.143,.029),p(-.095,-.143,.134,.016)] :
    [p(-.074,.042,.007,.048),p(-.071,.087,.068,.042),
      p(-.049,.063,.113,.034),p(-.025,.032,.123,.02)],skin,8);
  if(gauntlet) {
    sweep([p(.058,.037,-.043,.061),p(.074,-.028,.013,.081),p(.071,-.082,.031,.042)],back,9);
  }
}

// La raíz nace dentro de la cintura, también en las complexiones estrechas.
// La curva sale por debajo del cinturón antes de rodear los talones.
export function sculptTail({joint,sweep,small},m) {
  const {w,h,race,outfit}=m;
  const dragon=race==='dragonborn', cape=outfit.cloak.cut!=='none';
  const skin=paints[m.skin], r=dragon ? .162 : .086;
  const root=[0,1.401*h,-.195*w];
  joint('tail','base',root);
  const reach=Math.min(w,1.09);
  const point=(x,y,z,t)=>[x*reach,y*h,z*w,t*r*w];
  const path=[
    [...root,r*w],point(-.015,1.362,-.332,1.08),
    point(-.054,1.233,cape ? -.593 : -.461,1),
    point(-.119,1.005,cape ? -.756 : -.561,.89),
    point(-.223,.75,cape ? -.85 : -.651,.77),
    point(-.43,.489,cape ? -.894 : -.723,.58),
    point(-.719,.318,cape ? -.802 : -.668,.43),
    point(-.931,.292,-.48,.29),point(-1.025,.381,-.243,.17),
    point(-1.026,.524,-.092,.014),
  ];
  sweep(small ? path.filter((_,i)=>i!==3 && i!==6) : path,skin,small ? 5 : 12,small ? 1 : 3);
  if (!dragon) {
    sweep([point(-.997,.332,-.342,.17),point(-1.025,.384,-.235,.66),
      point(-1.026,.532,-.087,.01)],shade(skin,.79),small ? 4 : 7);
  } else if (!small) {
    for (let i=3;i<8;i++) {
      const [x,y,z,radius]=path[i];
      const outward=(i-3)/4;
      sweep([[x,y,z,radius*.48],[x-radius*outward,y+radius*.28,z-radius*(1-outward),radius*.39],
        [x-radius*1.6*outward,y+radius*.62,z-radius*(1.54-outward),.002]],shade(skin,.59),6,1);
    }
  }
}
