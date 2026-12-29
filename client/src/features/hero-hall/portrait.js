import { Color } from 'three';
import { steel, cloth, faceSkin } from './finishes.js';
import { headOrnaments } from './adornments.js';
import { paints } from './palette.js';

const sides = [-1,1];
const ink = '#201921', bone = '#f2dcaf';
const earLength = { elf:.27, 'half-elf':.16, gnome:.2, 'half-orc':.15, tiefling:.16 };
const tone = (color,k) => new Color(color).multiplyScalar(k);

// Las proporciones se aplican en coordenadas del cráneo. La frente y las
// sienes conservan los puntos de apoyo de orejas, pelo y casco.
const faces = {
  // Barbilla, ancho del mentón, ángulo de la mandíbula, mejilla y pómulo.
  round:   [-.287,.092,.224,.271,.283],
  square:  [-.339,.137,.261,.265,.271],
  long:    [-.399,.068,.181,.207,.242],
  heart:   [-.328,.043,.157,.224,.287],
  angular: [-.37,.078,.199,.204,.285],
};
const eyes = {
  // Ancho, abertura, inclinación y altura interior de la ceja.
  round:      [ .94,1.49, .02,.09 ],
  almond:     [1.08, .93, .26,.074],
  narrow:     [1.04, .56, .09,.046],
  downturned: [ .98,1.13,-.19,.084],
};
const noses = {
  // Ancho de las aletas, altura y proyección de la punta, relieve del puente.
  fine:     [.036,-.104,.373,.319],
  broad:    [.092,-.088,.345,.33],
  snub:     [.051,-.047,.376,.303],
  aquiline: [.061,-.121,.408,.374],
  button:   [.068,-.068,.392,.306],
};

// Coordenadas locales al cráneo. La estatura del cuerpo no estira el rostro.
export function sculptHead(tools, m, y) {
  const { race, style, hair, beard } = m;
  const { small } = tools;
  const dragon = race === 'dragonborn', orc = race === 'half-orc';
  const strong = orc || race === 'dwarf', fine = race === 'elf' || race === 'half-elf';
  const scale = m.faceScale;
  const youth = m.age==='young', elder = m.age==='elder';
  const smile=m.expression==='smile', smirk=m.expression==='smirk';
  const stern=m.expression==='stern', worried=m.expression==='worried';
  const skin = paints[m.skin], locks = new Color(paints[m.hairColor]).lerp(new Color('#dad9d1'),elder ? .59 : m.age==='mature' ? .105 : 0), trim = paints[m.trim];
  const shade = tone(skin,.58), lip = new Color(skin).lerp(new Color('#823533'),.53);
  const p = (x,h,z) => [x*scale,y+h*scale,z*scale+.019];
  const ball = (x,h,z,rx,ry,rz,c,rot,n=8) => tools.orb(p(x,h,z), [rx*scale,ry*scale,rz*scale],c,rot,n);
  const line = (a,b,r,t,c,n=6) => tools.rod(p(...a),p(...b),scale*r,scale*t,c,n);
  const form = (rows,color,n=small ? 6 : 14,shape,open) => tools.loft(rows.map(([h,rx,rz,x=0,z=0]) =>
    [y+h*scale,rx*scale,rz*scale,x*scale,z*scale+.019]),color,n,shape,open);

  const curve = (rows,color,n=7,steps=2) => tools.sweep(rows.map(([x,h,z,r,d=r])=>
    [...p(x,h,z),r*scale,d*scale]),color,small ? 4 : n,small ? 1 : steps);

  const automatic = m.head==='auto' && m.armor==='Heavy' && !dragon;
  const visor = m.head==='visor' || (automatic && m.armorStyle==='fullSuit');
  const helm = automatic || visor || m.head==='helmet' || m.head==='plume';
  const mask = m.head==='mask' || m.head==='cowl' || (m.head==='auto' && style==='rogue' && !helm && !m.creature);
  const hood = m.head==='cowl' || m.head === 'hood' || (m.head === 'auto' && !helm && ['rogue','ranger','warlock'].includes(style));
  const hat = m.head === 'auto' && !helm && style === 'wizard' && !dragon;
  const jaw = strong ? .249 : fine ? .17 : .201;
  const chin = orc ? .217 : fine ? .163 : .18;
  const [chinY,tipWidth,jawWidth,cheeks,boneWidth] = faces[m.face] ?? [-.334,.06,jaw,.246,.271];

  const bottom=chinY*.95+(youth ? .022 : elder ? -.019 : 0);
  const mandible=jawWidth*(youth ? .91 : elder ? 1.046 : 1);
  const cheekWidth=cheeks*(youth ? 1.055 : elder ? .902 : 1);
  const paintable=faceSkin(skin);
  const corner=s=>smile ? .044 : smirk ? (s>0 ? .049 : -.004) : worried ? -.032 : stern ? -.016 : .009;

  const headRows=[
    [bottom,tipWidth,.064,0,chin-.022],[bottom+.021,mandible*.58,.114,0,.128],
    [bottom+.049,mandible*.79,.158,0,.102],
    [-.209,mandible,.208,0,.071],[-.146,(mandible+cheekWidth)*.5,.246,0,.04],[-.101,cheekWidth,.263,0,.024],
    [-.046,boneWidth,.284,0,.008],[-.008,.271,.278],[.031,.269,.283],[.077,.278,.301],
    [.186,.28,.291],[.285,.228,.226],[.337,.148,.152],[.36,.065,.067],
  ];
  const relief=[0,.006,.014,.018,.019,.023,.024,.002,-.006,.017];
  const rings=small ? [0,2,3,5,6,7,9,10,11,12,13] : headRows.map((_,i)=>i);
  form(rings.map(i=>headRows[i]),paintable,small ? 9 : 32,(point,u,v,j) => {
    const row=rings[j];
    if (v<=0 || row>=relief.length) return;
    const cheek=Math.sin(Math.PI*Math.abs(u))*v;
    point[2]+=scale*cheek*relief[row];
    if (row===6) point[1]-=.016*scale*(1-cheek);
    if (row===3 || row===4) point[2]+=.012*scale*v**6;
  });

  if (dragon) {
    // El hocico cambia como una pieza, incluidos los colmillos y las narinas.
    const [width,depth,slope] = {
      fine:[.76,1.12,0], broad:[1.24,.88,0], snub:[.96,.79,.069],
      aquiline:[.92,1.24,-.05], button:[1.06,.7,.021],
    }[m.nose] ?? [1,1,0];
    const muzzle = (x,h,z) => [x*width,h+slope*(z-.2)/.34,.2+(z-.2)*depth];
    form([[-.238,.124,.119,0,.318],[-.206,.151,.185,0,.323],
      [-.17,.145,.2,0,.322],[-.148,.163,.207,0,.335],[-.086,.16,.209,0,.332],
      [-.04,.123,.179,0,.299],[.067,.056,.075,0,.23]],paintable,small ? 8 : 20,point=>{
        const z=point[2]-.019-.2*scale;
        point[0]*=width;
        point[1]+=slope*z/.34;
        point[2]+=z*(depth-1);
      });
    for (const s of sides) {
      ball(...muzzle(.076*s,-.072,.508),.031,.016,.018,ink,[0,s*.45,0]);
      curve([[...muzzle(.157*s,-.169+corner(s),.343),.005],[...muzzle(.138*s,-.166,.45),.009],
        [...muzzle(.086*s,-.164,.513),.008],[...muzzle(0,-.165,.54),.005]],ink);
      if (!small) for (let i=0;i<3;i++) {
        const x=s*(.092+.048*i);
        form([[.097,.01,.014,x,.282-i*.022],[.145,.044,.027,x,.266-i*.023],
          [.215-i*.019,.009,.012,x,.243-i*.021]],tone(skin,1.08+i*.12),7);
      }
      line(muzzle(.137*s,-.141,.435),muzzle(.127*s,-.227,.428),.028,.002,bone);
      for (let i=0;i<3;i++) line([.203*s,.043-i*.082,.116],[s*(.46-i*.048),.17-i*.147,-.151],.083,0,i===0 ? shade : skin,5);
    }
    for (let i=0;i<4;i++) line([0,.269-i*.017,.14-.113*i],[0,.439-i*.019,.066-.12*i],.075,0,shade,5);
  } else {
    const natural = strong || race === 'gnome' ? .077 : fine ? .045 : .055;
    const [nose,tip,depth,bridge] = noses[m.nose] ?? [natural,-.081,.363,.322];
    const wing = (depth-.363)*.44;
    const base = Math.max(-.145,tip-.036);
    form([[base,nose*.49,.02,0,.302+wing],[tip-.011,nose,.033,0,.309+wing],
      [tip,nose*.82,.044,0,depth-.044],[tip+.019,nose*.61,.046,0,depth-.046],
      [.024,.035,.038,0,bridge-.038],[.076,.054,.03,0,.268]],paintable,small ? 5 : 14);
    // El labio sigue las comisuras de la expresión, sobre el plano de la mandíbula.
    const lipWidth=smile ? .116 : orc ? .108 : .094;
    const arc=[-1,-.65,-.28,0,.28,.65,1];
    const mouth=(offset,radius,depth,color,bow=0)=>{
      const rows=arc.map(t=>{
        const taper=1-t*t;
        return [t*lipWidth,-.178+corner(Math.sign(t))*t*t+offset*taper+bow*Math.sin(Math.abs(t)*Math.PI*1.5)*taper,
          .302-.031*t*t+depth*taper,.001+radius*taper,.003+.009*taper];
      });
      curve(rows,color,7,1);
    };
    if (!small) {
      mouth(smile ? -.024 : -.01,.012,.001,lip);
      mouth(smile ? .019 : .008,.009,.001,tone(lip,.77),.006);
      if(smile) mouth(.005,.012,.004,bone);
      for (const s of sides) {
        ball(.68*nose*s,tip-.006,.309+wing,nose*.49,.017,.021,skin,undefined,8);
        ball(.68*nose*s,tip-.02,.329+wing,.011,.005,.007,tone(skin,.32),undefined,6);
      }
    }
    mouth(smile ? -.01 : 0,small ? .009 : .004,.008,tone(lip,.29));
  }

  for (const s of sides) {
    const ear = earLength[race];
    if (ear && !helm) {
      const tip = .28+ear;
      form([[-.124,.043,.039,s*.271],[-.043,.088,.061,.31*s],
        [.057,ear*.39,.045,(.29+ear*.48)*s],[.188,.005,.006,tip*s,-.057]],skin,7);
      if (!small) {
        line([.31*s,-.034,.046],[(tip-.045)*s,.139,-.018],.037,.003,lip);
        if (m.earrings==='natural') ball(.303*s,-.107,.046,.026,.031,.022,trim,undefined,6);
      }
    } else if (!dragon && !helm) {
      ball(.269*s,-.034,.006,.054,.093,.052,skin,[0,0,-s*.2]);
      if (!small) ball(.294*s,-.032,.044,.019,.046,.012,shade);
    }

    const eye = dragon ? .059 : .006;
    const [width,gap,tilt,arch] = eyes[m.eyes] ?? [1,1,fine || dragon ? .17 : .055,strong || dragon ? .051 : .066];
    const opening=gap*(youth ? 1.13 : elder ? .79 : 1)*(stern ? .73 : smile ? .83 : worried ? 1.14 : 1);
    const angle = [0,.46*s,s*tilt];
    const natural = dragon ? '#ffb22e' : orc || race==='tiefling' ? '#e08b29' : fine ? '#246461' : '#553728';
    const iris = paints[m.eyeColor] ?? natural;
    if (m.patch!==(s===1 ? 'left' : 'right')) {
      // El párpado y el iris comparten un pivote local. El parche no se deforma.
      tools.joint('eye'+s,'head',p(.119*s,eye,.26));
      if (small) {
        ball(.122*s,eye,.26,.081*width,.037*opening,.021,ink,angle);
        ball(.12*s,eye,.277,.042*width,.016*opening,.012,dragon || m.eyeColor!=='natural' ? iris : shade,angle);
      } else {
        const eyeArc=(t,offset,r)=> {
          const x=.119+.071*width*t;
          const y=eye+tilt*.071*t+opening*offset;
          const z=.292-.16*x-1.11*x*x+(dragon ? .014 : 0);
          return [s*x,y,z,r,.004+.011*(1-t*t)];
        };
        // La esclerótica se estrecha en ambas comisuras, bajo el párpado.
        const rim=[-1,-.56,0,.57,1];
        curve(rim.map(t=>eyeArc(t,-.002,(.002+.025*(1-t*t))*opening)),dragon ? iris : '#e5cdb1',10);
        const z=dragon ? .271 : .257;
        ball(.121*s,eye,z+.016,.031,.028*opening,.011,iris,angle,10);
        ball(.121*s,eye,z+.025,dragon ? .008 : .016,.02*opening,.005,ink,angle,8);
        ball(.119*s-.007,eye+.01*opening,z+.032,.007,.007*opening,.004,'#fff7dd',undefined,6);
        for (const upper of [true,false]) {
          curve(rim.map(t=>{
            const [x,y,z]=eyeArc(t,(upper ? .03 : -.026)*(1-t*t)+.002*t,0);
            return [x,y,z+.012,(upper ? .009 : .005)*(1-.74*t*t)];
          }),upper ? ink : tone(skin,.56),6);
        }
      }
      tools.joint('head');
    }
    const brow = dragon ? shade : tone(locks,.32);
    const lift=stern ? -.044 : worried ? .054 : smile ? .015 : smirk && s>0 ? .032 : 0;
    const peak=eye+.082+.025*(opening-1)+(smirk && s>0 ? .039 : smile ? .011 : 0);
    const archDepth=strong || dragon || stern ? .022 : .014;
    curve([[.046*s,eye+arch+lift,.296,archDepth*.52],[.081*s,eye+arch+lift*.79+.006,.301,archDepth],
      [.153*s,peak,.268,archDepth*.89],[.205*s,peak-.008,.224,archDepth*.57],
      [.236*s,eye+(stern ? .086 : worried ? .018 : .051),.17,.002]],brow);
    if (orc) line([.118*s,-.223,.235],[.103*s,-.105,.319],.041,0,bone);
    if (dragon || race === 'tiefling') {
      const horn = dragon ? bone : '#433138';
      form([[.14,.095,.1,s*.221],[.265,.102,.107,s*.297,-.04],
        [.38,.073,.072,s*.342,-.14],[.486,.046,.048,s*.335,-.259],
        [.595,.004,.004,s*.256,-.318]],horn,small ? 6 : 11);
      if (!small) for (const k of [0,1,2]) {
        line([s*(.285+.018*k),.25+.045*k,-.034-.04*k],[s*(.291+.018*k),.265+.045*k,-.045-.04*k],
          .11-.009*k,.11-.009*k,k===0 ? trim : tone(horn,.64));
      }
    }
  }

  if (beard !== 'none' && !dragon && !mask && !visor) {
    const length = beard === 'long' ? .619 : .236;
    const count = small ? 1 : 3;
    for (let i=-count;i<=count;i++) {
      const t = i/count, end = -.18-length*(1-.41*t*t);
      const long=beard==='long';
      const tuft=(long ? .43 : .325)-.096*t*t;
      curve([[t*.238,-.144+.135*t*t,.208-.117*t*t,.031],
        [t*.206,-.194+.069*t*t,.259-.114*t*t,.068],
        [t*.181,-.248,.296-.093*t*t,.079],
        [t*.163,end+.068,tuft-.032,.058],[t*.127,end+.019*Math.cos(4*i),tuft,.008]],
        tone(locks,.88+.17*Math.sin(i*4)),6,1);
    }
    for (const s of sides) {
      curve([[.008*s,-.133,.312,.014],[.056*s,-.138,.334,.036],
        [.128*s,-.157,.316,.032],[.174*s,-.198,.309,.021],[.205*s,-.203,.292,.004]],tone(locks,1.05),6);
      if (!small) for (let k=0;k<3;k++) {
        const t=k/3, end=-.18-length*(1-.41*t*t);
        const tuft=(beard==='long' ? .43 : .325)-.096*t*t;
        curve([[s*t*.181,-.243,.372-.09*t*t,.004],[s*t*.163,end+.068,tuft+.027,.005],
          [s*t*.127,end,tuft,.001]],tone(locks,1.49),4);
      }
    }
    if (beard === 'long') line([0,-.632,.403],[0,-.7,.415],.15,.123,trim,10);
  }

  if (!helm && !hat && !hood && hair !== 'bald' && !dragon) {
    // Los dos anillos de la raíz siguen la frente hasta la nuca.
    form([[-.04,.253,.269],[-.027,.294,.321],[.191,.305,.33,0,-.012],
      [.286,.275,.298,0,-.018],[.373,.202,.215,0,-.027],[.42,.082,.084,0,-.054],[.428,.0001,.0001,0,-.054]],
    locks,small ? 8 : 24,(point,u,v,j)=>{
      if (j>1) return;
      point[1]+=scale*(.208*v+.032*Math.sin(5*Math.abs(u))*Math.max(0,v));
      point[0]*=1-.28*Math.max(0,-v);
      point[2]+=scale*.056*Math.max(0,-v);
    },true);
    const locksShape=()=>styleHair({ hair, locks, trim, small, form, ball, line, curve, crowned:m.crown!=='natural',
      earrings:['stud','ring','drop'].includes(m.earrings) });
    if (['mane','waves','locs','pony','bob','braid'].includes(hair)) {
      tools.joint('hair','head',p(0,.05,-.08));
      tools.joint('head');
      tools.blend('hair',(_,height)=>(y+.04*scale-height)/(.52*scale),locksShape);
    } else locksShape();
  }

  headOrnaments(tools,m,{ ball,line,form,p,scale,covered:helm || hood || hat,dragon });

  if (helm || hood) {
    const fabric = helm ? steel('#8296a7') : cloth(m.dye);
    const edge = helm ? steel(trim) : cloth(tone(m.dye,1.58));
    // La abertura sube en la frente y cae hacia la nuca.
    form([[-.24,.375,.385,0,-.029],[-.194,.385,.402,0,-.027],
      [.216,.373,.395,0,-.046],[.378,.285,.32,0,-.079],[.485,.145,.16,0,-.096],
      [.513,.042,.062,0,-.097]],fabric,small ? 10 : 24,(point,u,v,j) => {
        if (j<3) point[1] += scale*Math.max(0,v)*(j<2 ? .4 : .097);
      });
    for (const s of sides) {
      form([[-.335,.046,.048,.329*s,.129],[-.224,.111,.134,.332*s,.056],
        [.016,.104,.167,.323*s,.061],[.211,.092,.161,.267*s,.08],[.322,.046,.1,.239*s,.048]],fabric,8);
      const rim = [[.333*s,-.308,.179],[.257*s,-.052,.215],[.233*s,.074,.264],[.138*s,.139,.337],[0,.166,.36]];
      for (let i=1;i<rim.length;i++) line(rim[i-1],rim[i],.023,.024,edge);
    }
    if (!small) for (const s of sides) {
      // Refuerzos laterales del casco o costuras del borde de la capucha.
      for (let i=0;i<4;i++) {
        ball(s*(.313-.021*i),-.198+.088*i,.193+.019*i,.015,.017,.013,helm ? trim : tone(m.dye,1.96));
      }
      if (helm) {
        line([s*.427,-.204,.102],[s*.404,.104,.102],.019,.026,trim);
        line([s*.404,.104,.102],[s*.33,.207,.012],.026,.011,trim);
      }
    }
    if (helm) {
      if (!dragon) line([0,.034,.343],[0,.192,.367],.026,.041,trim);
      line([0,.183,.367],[0,.304,.35],.043,.027,trim);
      line([0,.302,.35],[0,.46,.199],.027,.023,trim);
      line([0,.46,.199],[0,.519,-.07],.024,.012,trim);
    }
  }
  if (m.head==='plume') {
    // Penacho arqueado sobre la cresta del casco.
    form([[.462,.061,.083,0,-.076],[.58,.073,.079,0,-.076]],steel(trim),8);
    const count=small ? 1 : 3;
    for (let i=-count;i<=count;i++) {
      const t=i/count;
      form([[.52,.036,.053,0,-.071],[.674,.041,.12,t*.042,-.13],
        [.731,.047,.142,t*.054,-.24],[.753,.031,.083,t*.043,-.427]],
      cloth(tone(m.dye,1.4+.39*Math.cos(i*3))),small ? 4 : 7);
      form([[.212+.073*t*t,.003,.004,t*.069,-.537],[.459,.056,.076,t*.057,-.526],
        [.676,.055,.107,t*.049,-.465],[.751,.038,.061,t*.043,-.38]],cloth(m.dye),small ? 4 : 7);
    }
  }
  if (visor || mask) {
    // La pieza se adelanta en el dracónido para no atravesar el hocico.
    const tip = dragon ? .647 : .439;
    const fill = visor ? steel('#586b7d') : cloth(tone(m.dye,.69));
    const rim = visor ? steel(trim) : cloth(tone(m.dye,1.27));
    const top=dragon ? .012 : -.028;
    const width=visor ? .356 : .287;
    form([[-.34,.173,.124,0,tip-.284],[-.256,width*.92,(tip-.05)/2,0,(tip-.05)/2],
      [top-.07,width,tip/2,0,tip/2],[top,width,.5*tip,0,.5*tip]],fill,small ? 8 : 20,
      (point,u,v,j)=>{if(j<2)point[1]+=.094*scale*Math.abs(u);});
    if (mask && !small) for (let i=0;i<2;i++) {
      const z=tip-.006-i*.016;
      form([[top-.145-i*.063,width*.87,z*.49,0,z*.505],
        [top-.094-i*.063,width*.98,z*.505,0,z*.505]],cloth(tone(m.dye,.91-i*.13)),16,
        (point,u)=>{point[1]+=scale*u*(i ? -.068 : .068);});
    }
    for (const s of sides) {
      line([0,top,tip],[s*width*.69,top,.861*tip],.016,.015,rim);
      line([s*width*.69,top,.861*tip],[s*width,top,tip*.48],.015,.009,rim);
      if (visor) {
        line([s*.307,top,.2],[s*.288,.128,.26],.052,.065,steel(trim));
        for (let i=1;i<=(small ? 1 : 3);i++) {
          const x=s*i*.055, z=tip*(.5+.5*Math.sqrt(1-(x/width)**2));
          line([x,top-.05,z+.003],[x*.95,-.217,z-.035],.013,.009,ink,4);
        }
      }
    }
    if (visor) line([0,.086,tip],[0,-.25,tip-.035],.029,.016,steel(trim));
  }
  if (hat) {
    form([[.125,.547,.518],[.148,.56,.535],[.194,.411,.39]],m.dye);
    form([[.125,.552,.522],[.142,.569,.541]],trim);
    form([[.176,.383,.369],[.271,.351,.344],[.49,.214,.215,-.036,-.02],
      [.68,.116,.112,.027,-.06],[.777,.064,.067,.154,-.103],[.79,.003,.004,.312,-.188]],m.dye);
    form([[.19,.388,.371],[.27,.361,.351]],'#51312a');
    ball(0,.229,.374,.062,.062,.029,trim);
    ball(0,.229,.399,.039,.041,.018,'#168e9b');
  }
}

// Se comparte la base del cuero cabelludo. Cada corte tiene un perfil
// simplificado para el tablero y mechones adicionales en el taller.
function styleHair({ hair, locks, trim, small, form, ball, line, curve, crowned, earrings }) {
  if (hair==='waves' || hair==='locs') {
    // Mechones barridos desde la raya hasta la nuca, sin cerrar la frente.
    const twists=hair==='locs';
    const n=small ? 3 : twists ? 8 : 6;
    for (const s of sides) {
      for (let i=0;i<n;i++) {
        const a=i/(n-1)*1.51;
        const u=Math.cos(a), v=Math.sin(a);
        const r=small ? .124 : twists ? .052 : .093;
        const end=(twists ? -.647 : -.469)-.14*v-.068*Math.cos(3*i+s);
        const x=s*(.332*u+.022);
        const z=.127-.537*v;
        const lock=tone(locks,.81+.21*Math.cos(i*4+s));
        const curl=twists ? .023 : .058;
        const side=earrings && i===0 ? s*.055 : 0;
        const flow=[
          [x+side-s*curl*.36,end,z+.144*u,.006],
          [x+side+s*curl,end+.105,z+.11*u,r*.86],
          [x+side-s*curl*.38,end+.232,z+.079*u,r],
          [x+side,-.118,z+.056*u,r],
          [x*.91,.073,z+.055,r],
          [x*.82,.219,z*.82+.049,r*1.17],
          [x*.58,.346,z*.54+.071,r],
          [x*.24,.419,z*.28+.032,.029],
        ];
        curve(flow,lock,6,i>2 ? 1 : 2);
        if (!small && u>.54) curve(flow.slice(0,7).map(([x,y,z,w],j)=>
          [x+s*w*.5,y,z+w*.85,j && j<6 ? .006 : .001]),tone(lock,1.37),4,1);
        if (!small && twists && i%3===0) {
          const rise=i===0 ? .232 : .105;
          const cx=x+side+s*curl*(i===0 ? -.38 : 1);
          const cz=z+(i===0 ? .074 : .11)*u;
          line([cx,end+rise-.022,cz],[cx,end+rise+.022,cz],r*1.19,r*1.19,steel(trim),10);
        }
      }
      for (let i=0;i<(small ? 1 : 3);i++) {
        const k=i*.035;
        curve([[.29*s,.003+k,.14+k,.008],[.253*s,.117+k,.216+k,.047],
          [.164*s,.204+k,.287,.067],[.067*s,.284+k,.275-k,.064],
          [.026*s,.35+k*.47,.209-k,.061],[.011*s,.409,.068,.025]],
          tone(locks,1.18-i*.16),7);
      }
    }
    return;
  }
  if (hair === 'curls') {
    form([[-.073,.32,.231,0,-.116],[.14,.381,.36,0,-.051],
      [.314,.348,.331,0,-.055],[.468,.237,.221,0,-.057],[.513,.075,.117,0,-.06]],locks);
    for (const [radius,height,count] of [[.29,.163,small ? 7 : 13],[.263,.323,small ? 5 : 11],[.128,.444,small ? 2 : 6]]) {
      for (let i=0;i<count;i++) {
        const a=i*Math.PI*2/count+height*4;
        const x=Math.sin(a)*radius, z=Math.cos(a)*radius;
        const y=height-Math.max(0,-z)*.59+.029*Math.sin(5*a);
        const r=(small ? .155 : .098)+.021*Math.cos(3*a);
        const lock=tone(locks,.94+.22*Math.sin(7*a));
        if (small) ball(x,y,z-.044,r,r*1.04,r,lock);
        else curve([[x-r*.36,y+.007,z-.083,.058],[x-r*.68,y+r*.48,z-.027,r*.72],
          [x,y+r*.54,z+.014,r*.76],[x+r*.48,y,z+.044,r*.52],
          [x+r*.24,y-r*.65,z+.014,r*.38],[x-r*.21,y-r*.72,z+.035,.008]],lock,6);
      }
    }
    return;
  }
  if (hair==='bun' || hair==='pony') {
    const bun = hair==='bun';
    // El pelo sube hacia la atadura. Las sienes quedan despejadas.
    line([0,.375,-.122],[0,bun ? .484 : .419,bun ? -.132 : -.271],.148,.126,trim,10);
    if (bun) {
      ball(0,.526,-.144,.215,.173,.207,locks);
      if (!small) for (let i=0;i<8;i++) {
        const a=i*Math.PI/4;
        ball(.136*Math.sin(a),.519,-.144+.132*Math.cos(a),.084,.166,.081,
          tone(locks,.97+.13*Math.cos(i*3)),[0,a,.46],8);
      }
    } else {
      const n = small ? 1 : 3;
      for (let i=-n;i<=n;i++) {
        const k=i/n;
        form([[-.694+.14*k*k,.009,.009,.118*k+.15,-.558],
          [-.427,.084,.085,.136*k+.107,-.513],[-.021,.096,.102,.127*k,-.486],
          [.331,.096,.108,.116*k,-.414],[.486,.071,.091,.073*k,-.344],
          [.515,.026,.067,.042*k,-.29]],tone(locks,1+.2*Math.sin(i*2)),small ? 5 : 9);
      }
    }
    for (const s of sides) {
      form([[-.184,.006,.008,.28*s,.131],[.023,.031,.033,.257*s,.131],
        [.187,.072,.089,.226*s,.131],[.307,.072,.069,.168*s,.088]],locks,6);
      if (!small) for (let i=0;i<4;i++) {
        const x=(.033+.061*i)*s;
        const color=tone(locks,i%2 ? 1.28 : .84);
        const path=[[x,.189-.006*i*i,.31-.017*i*i],[x,.284-.005*i*i,.281-.017*i*i],
          [x*.92,.368-.008*i*i,.188-.011*i*i],[x*.69,.417-.004*i*i,.051],[x*.47,.427,-.116]];
        curve(path.map(([x,y,z],i)=>[x,y,z,i===0 ? .004 : .016]),color,5,1);
      }
    }
    return;
  }
  if (hair==='bob' || hair==='swept') {
    const bob = hair==='bob';
    if (bob) {
      for (const s of sides) {
        const n = small ? 2 : 7;
        for (let i=0;i<n;i++) {
          const a=earrings ? i/(n-1)*1.33+.25 : i/(n-1)*2.19-.61;
          const x=s*.293*Math.cos(a), z=-.292*Math.sin(a);
          const r=small ? .152 : .087;
          const end=-.323+.064*Math.sin(a)+.022*Math.cos(i*4);
          form([[end,r*.56,r*.56,x*1.06,z+.034],[end+.065,r,r,x*1.157,z-.008],
            [-.054,r,r,x*1.057,z],[.196,r,r,x*.91,z*.91],[.336,r*.64,r*.62,x*.6,z*.59]],
          tone(locks,1+.16*Math.sin(i*2)),small ? 4 : 9);
        }
      }
    }
    const n=small ? 3 : 8;
    for (let i=0;i<n;i++) {
      const t=i/(n-1), x=-.303+.445*t;
      const end=(bob ? -.06 : .018)+.209*t+.027*Math.sin(t*5);
      const r=small ? .117 : .071;
      const z=.18+.127*Math.sin(t*2.7);
      curve([[x-.026,end,z-.014,.006],[x-.014,end+.06,z+.02,r*.61],
        [x+.037,.234+.056*t,z+.014,r],[x*.86+.069,.326+.063*t,.161+.066*Math.sin(t*3),r],
        [x*.68+.07,.384+.063*t,.056,r*.92],[x*.44+.059,.404+.053*t,-.049,r*.49]],
        tone(locks,.98+.17*Math.sin(i*2)),6);
    }
    return;
  }
  fringeAndBraids({ hair, locks, trim, small, form, line, curve, crowned });
}

function fringeAndBraids({ hair, locks, trim, small, form, line, curve, crowned }) {
  const long = hair === 'mane' || hair === 'braid';
  const count = small ? 1 : 4;
  for (let i=-count;i<=count;i++) {
    const t=i/count, x=(crowned ? .214 : .241)*t, z=(crowned ? .234 : .252)-.132*t*t;
    const sweep = crowned ? -.026*t : long ? t*.086 : .065;
    form([[.143-.077*t*t+.049*Math.sin(4*t),.005,.009,x+sweep,z+.022],
      [.191-.05*t*t+.021*Math.sin(4*t),.049,.06,x+sweep*.7,z+.019],
      [.263-.062*t*t,.071,.076,x+sweep*.28,z],[.361-.066*t*t,.073,.104,x*.88-.033,z-.084],
      [.429-.068*t*t,.019,.041,x*.59-.063,z-.22]],tone(locks,1+.17*Math.cos(4*i)),small ? 4 : 7);
  }
  if (hair === 'crest') {
    for (let i=0;i<7;i+=small ? 2 : 1) {
      const z=.193-.079*i;
      form([[.21,.09,.11,0,z],[.411-.017*i,.108,.099,0,z-.01],
        [.571-.02*i,.064,.071,0,z-.076],[.703-.034*i,.004,.008,0,z-.191]],tone(locks,1-.061*i),small ? 4 : 7);
    }
  }
  if (long) for (const s of sides) {
    for (let i=0;i<(small ? 2 : 4);i++) {
      const x=s*(.298-.066*i), z=-.091-.052*i;
      form([[-.72+.043*i,.019,.021,x*1.16,z-.181],[-.42,.116,.106,x,z-.127],
        [-.1,.084,.107,x*.94,z],[.204,.081,.099,x*.82,z+.074],[.317,.031,.03,x*.61,z+.142]],
      tone(locks,1-.115*i),small ? 4 : 7);
    }
    if (hair==='mane') {
      for (const k of (small ? [0] : [0,1])) form([[-.87+k*.19,.01,.014,s*(.29+k*.089),.403],
        [-.58,.073,.076,s*(.351+k*.077),.317],[-.307,.073,.076,s*(.297+k*.064),.202],
        [-.07,.06,.062,s*.259,.144],[.183,.074,.08,s*.233,.124],[.306,.044,.046,s*.189,.092]],
      tone(locks,1.14-k*.37),small ? 5 : 9);
      if (!small) for (const i of [0,1,2]) {
        const x=(.245+i*.017)*s;
        const glint=tone(locks,i===1 ? 1.49 : .67);
        const path=[[x,.181,.186],[x+.01*s,-.067,.203],[x+.041*s,-.307,.275],
          [x+.093*s,-.58,.389],[.29*s,-.87,.403]];
        for (let k=1;k<path.length;k++) line(path[k-1],path[k],.007,.004,glint,5);
      }
    } else {
      // Tres cabos entrelazados, con la trenza simplificada a distancia.
      const pieces=small ? 1 : 3;
      for (let i=0;i<pieces;i++) {
        const count=small ? 5 : 18;
        const path=Array.from({length:count},(_,j)=>{
          const t=j/(count-1), phase=t*9*Math.PI+2*i*Math.PI/3;
          const x=.267+.081*Math.sin(t*2.35);
          return [s*(x+.035*Math.sin(phase)),.129-.806*t,.142+.293*t+.023*Math.sin(2*phase),
            small ? .069 : .038-.011*t];
        });
        curve(path,tone(locks,1.15-i*.21),5,1);
      }
      line([s*.334,-.625,.417],[s*.322,-.687,.443],.069,.058,steel(trim),9);
      curve([[s*.322,-.68,.443,.045],[s*.313,-.735,.452,.053],[s*.277,-.846,.437,.006]],locks,7);
    }
  }
}
