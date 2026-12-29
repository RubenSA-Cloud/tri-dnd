import { breastplate, pauldron, tassets } from './heavyArmor.js';
import { starterShirts } from '../../../../shared/miniatureLooks.mjs';
import { armPose, sculptArm, sculptHand, sculptTail } from './anatomy.js';
import { torso } from './starterClothing.js';
import { mantleDetail, chestMotif, classMemento } from './insignia.js';
import { cloth, hide, mail, steel as metal, shade } from './finishes.js';
import { beltExtras, necklace, backpack } from './adornments.js';
import { carriedGear, isStowed } from './armory.js';
import { paints } from './palette.js';

const sides = [-1,1];
const leather = hide('#593525'), dark = hide('#30212a'), steel = metal('#738598'), edge = metal('#c2d0d5');

function dress(m) {
  const { armor,armorStyle,outfit } = m;
  const base = !armor || armorStyle==='quilted'
    ? cloth
    : armor==='Light' || armorStyle==='pelt'
      ? hide
      : ['mesh','mailShirt','ringed'].includes(armorStyle)
        ? mail
        : metal;
  const materials = {
    chest:base, collar:cloth, cloak:cloth,
    shoulders:['round','layered','spire'].includes(outfit.shoulders.cut) ? base : cloth,
    skirt:outfit.skirt.cut==='strips' ? hide : cloth,
    cuffs:['bell','wraps'].includes(outfit.cuffs.cut) ? cloth : armor ? base : hide,
    belt:outfit.belt.cut==='sash' ? cloth : hide,
    boots:outfit.boots.cut==='wrapped' ? cloth : armor && outfit.boots.cut==='ridge' ? base : hide,
  };
  const dressed = {};
  for (const [part,piece] of Object.entries(outfit)) {
    dressed[part] = { ...piece, color:materials[part](piece.color) };
  }
  const baseLayer = !armor && Object.hasOwn(starterShirts,m.paint?.chest);
  return { ...m, baseLayer, dye:cloth(m.dye), outfit:dressed };
}
const mix = (a,b,t) => a.map((v,i)=>v+(b[i]-v)*t);

// Cada sección describe altura, semianchos y desplazamiento del centro.
// El ancho y la estatura se aplican por separado a las prendas.
function drapery({ loft,small,joint },m) {
  const { w,h,robe,outfit } = m;
  const trim = metal(paints[m.trim]);
  const { cloak, skirt } = outfit;
  const cloth = (rows,color,segments,shape) => loft(rows.map(([y,x,z,d=0])=>[y*h,x*w,z*w,0,d*w]),color,segments,shape);
  if (cloak.cut!=='none') {
    joint('cape','base',[0,1.56*h,-.44*w]);
    const side = cloak.cut==='side';
    const hem = { long:.19, short:.97, side:.48, torn:.59 }[cloak.cut];
    const cape = (p,u) => {
      const fall = Math.max(0,1-p[1]/(2.36*h));
      const wave = Math.sin(u*19+.65*fall);
      p[2]+=w*(u*u*.265*(.6+fall)-fall*.14+.049*wave*(fall+.2));
      if (side) {
        p[0]=p[0]*.62+w*(.23+fall*.36);
        p[1]+=h*fall*.36*(1-u);
      } else p[0]+=w*.115*fall*fall;
      const fray = cloak.cut==='torn' ? .26*Math.abs(Math.sin(u*15+.3))+.12*u : 0;
      p[1]+=h*fall*(.157*u*u+.035*wave+fray);
    };
    const n = small ? 10 : 52;
    cloth([[hem,.834,.053,-.549],[hem+.2,.771,.055,-.538],[1.41,.551,.071,-.435],
      [2.12,.495,.101,-.313],[2.358,.392,.084,-.23]],shade(cloak.color,.8),n,cape);
    if (cloak.cut!=='torn') {
      cloth([[hem-.009,.836,.059,-.55],[hem+.044,.832,.059,-.551]],trim,n,cape);
    }
    joint('torso');
  }

  const cut = skirt.cut, dye = skirt.color;
  const bottom = { robe:.27, tails:.53, petals:.61, tabard:.86, short:1.13, strips:1.04 }[cut];
  const pleats = (p,u,v,j,a) => {
    const flare = Math.max(0,(1.5-p[1]/h)/(1.5-bottom));
    const fold = Math.cos(10*a+.34*flare)*(.014+.035*flare)*w;
    p[0]+=u*fold;
    p[2]+=v*fold;
    // La levita se abre por delante. El borde de los pétalos sigue el pliegue.
    const rise = cut==='tails' ? .64*Math.max(0,(v+.3)/1.3) :
      cut==='petals' ? .31*Math.abs(Math.sin(5*a)) : .031*Math.cos(a*6);
    p[1]+=h*flare*(rise+.041*u);
  };
  const spread = robe ? .632 : cut==='tails' || cut==='petals' ? .552 : .448;
  const depth = robe ? .515 : spread*.79;
  const steps = small ? (cut==='petals' ? 20 : 12) : 48;
  cloth([[bottom,spread,depth],[bottom+.105,spread-.012,depth-.009],[1.29,.403,.322],
    [1.525,.311,.252]],cut==='strips' ? dark : dye,steps,pleats);
  if (cut==='strips') {
    // Tiras solapadas remachadas sobre la falda corta.
    const count=small ? 5 : 11;
    for (let i=0;i<count;i++) {
      const a=i/(count-1)*Math.PI*1.1-Math.PI*.55;
      const u=Math.sin(a), v=Math.cos(a), end=.843-.079*Math.cos(4*a);
      const r=small ? .158 : .081;
      loft([[end*h,r*.63*w,.033*w,.474*u*w,.417*v*w],
        [(end+.054)*h,r*w,.054*w,.468*u*w,.415*v*w],
        [1.45*h,r*.82*w,.048*w,.336*u*w,.308*v*w]],shade(dye,i%2 ? .77 : 1),small ? 4 : 8);
      if (!small) loft([[(end+.055)*h,.012,.008,.47*u*w,.462*v*w],
        [(end+.097)*h,.034,.018,.47*u*w,.462*v*w],[(end+.14)*h,.008,.006,.47*u*w,.447*v*w]],trim,6);
    }
    return;
  }
  cloth([[bottom-.01,spread+.005,depth+.005],[bottom+.04,spread+.003,depth+.004]],trim,steps,pleats);
  if (!robe && cut!=='tabard') return;
  const tip = (bottom-.064)*h;
  const front = (depth+.051)*w;
  const tabard = (width,z,color) => loft([
    [tip+z*2,.018,.012,0,front+z],[tip+.123*h+z,width*w,.019,0,front+z],
    [1.237*h,width*.9*w,.022,0,.382*w+z],[1.48*h,width*.74*w,.023,0,.317*w+z],
  ],color,small ? 5 : 12);
  tabard(.173,0,trim);
  tabard(.144,.014,m.dye);
  if (!small) {
    const emblem = (x,y,rx,ry,z,c) => loft([
      [y-ry*h,.002,.003,x*w,z+.005],[y,rx*w,.013,x*w,z],[y+ry*h,.002,.003,x*w,z-.007],
    ],c,6);
    const embroidery = (x,offset,rx,ry,c,lift=0) => {
      const y=tip+offset*h;
      const t=(y-tip-.123*h-.014)/(1.237*h-tip-.123*h-.014);
      const z=front+(.382*w-front)*t+.031+lift;
      emblem(x,y,rx,ry,z,c);
    };
    embroidery(0,.207,.071,.121,trim);
    embroidery(0,.207,.041,.067,shade(m.dye,.65),.012);
    if (robe) {
      cloth([[bottom+.089,spread-.003,depth-.001],[bottom+.106,spread-.004,depth-.002]],trim,steps,pleats);
      for (let i=0;i<5;i++) {
        for (const s of sides) embroidery(.088*s,.352+i*.138,.017,.041,trim);
      }
    }
  }
}

function legs({ joint, loft, rod, orb, small, blend },m) {
  const { h,w,pose,robe,armor } = m;
  const plated=m.armorStyle==='fullSuit' || m.armorStyle==='splinted';
  const trim = metal(paints[m.trim]), plate = armor && armor!=='Light';
  const stride = robe ? .081 : pose==='advance' ? .277 : pose==='rest' ? .052 : .153;
  for (const s of sides) {
    const relaxed=pose==='rest' || pose==='guard';
    const ankle = [s*(relaxed ? .297+s*.029 : .295)*w,.154*h,s*stride];
    const knee = [s*(relaxed ? .248+s*.021 : .26)*w,.766*h,s*stride*.74+.068+(s>0 ? .045 : 0)];
    const hip = [s*.182*w,1.48*h,0];
    joint('hip'+s,'base',hip);
    if (!robe) {
      // Bajo el faldón corto, recoger el volumen que ya queda tapado.
      // Evita que el muslo atraviese un pliegue al estrechar la cintura.
      const thigh = m.outfit.skirt.cut==='short'
        ? [[1.054,.165,.49],[1.183,.134,.84],[1.369,.086,1]]
        : [[1.201,.196,.62],[1.448,.183,1]];
      joint('knee'+s,'hip'+s,knee);
      joint('hip'+s);
      blend('knee'+s,(x,y)=>(.91-y/h)/.28,()=>loft([[.69,.105,0],[.815,.14,.08],[.955,.162,.26],...thigh]
        .map(([y,r,t])=>{
          const [x,,z]=mix(knee,hip,t);
          return [y*h,r*w,r*1.04*w,x,z];
        }),dark,small ? 6 : 16));
    }
    joint('knee'+s,'hip'+s,knee);
    const shin = (rows,color) => loft(rows.map(([t,r])=>{
      const [x,y,z] = mix(ankle,knee,t);
      return [y,r*w,r*1.08*w,x,z];
    }),color,small ? 5 : 12);
    const { cut,color }=m.outfit.boots;
    shin([[-.05,.108],[.195,.106],[.535,.158],[.74,.147],[1.016,.126]],color);
    if (!robe) {
      const [x,y,z] = knee;
      blend('hip'+s,(x,y)=>(y/h-.63)/.28,()=>orb(knee,[.142*w,.143*h,.14*w],dark,undefined,10));
      if (cut==='ridge' || (plated && cut==='fitted')) {
        if (plated && !small) {
          const shell=metal(color.tint);
          shin([[.111,.128],[.309,.149],[.61,.173],[.749,.166]],shell);
          shin([[.203,.142],[.243,.146]],trim);
          shin([[.552,.173],[.596,.179]],shade(shell,.48));
        }
        shin([[.68,.161],[.81,.177],[.843,.163]],shade(color,.62));
        shin([[.779,.176],[.824,.178]],trim);
        loft([[y-.18*h,.048*w,.04*w,x,z+.126*w],[y-.024*h,.151*w,.093*w,x,z+.107*w],
          [y+.121*h,.137*w,.068*w,x,z+.076*w],[y+.157*h,.08*w,.04*w,x,z+.079*w]],plate ? edge : color,7);
        if (!small) {
          rod([x,y,z+.184*w],[x,y,z+.209*w],.06*w,.04*w,trim,5);
          rod([x,y-.134*h,z+.144*w],[ankle[0],.246*h,ankle[2]+.129*w],.016,.009,trim,5);
        }
      } else if (cut==='folded') {
        shin([[.657,.212],[.72,.208],[.941,.16]],shade(color,1.35));
        shin([[.65,.216],[.69,.211]],trim);
      } else if (cut==='wrapped') {
        for (let i=0;i<5;i+=small ? 2 : 1) {
          const t=.23+i*.126, r=.177-.012*Math.abs(i-2);
          shin([[t,r],[t+.079,r+.003]],shade(color,.55+.13*i));
        }
      } else shin([[.74,.158],[.841,.156]],shade(color,.66));
    }
    shin([[.102,.128],[.187,.129]],plate ? trim : dark);
    joint('foot'+s,'knee'+s,ankle);
    const foot = (rows,color) => loft(rows.map(([y,rx,rz,z])=>[y*h,rx*w,rz*w,ankle[0]+s*z*.22*w,ankle[2]+z*w]),color,small ? 5 : 12);
    foot([[.013,.148,.269,.092],[.069,.158,.275,.093]],'#211a1b');
    foot([[.062,.156,.27,.092],[.124,.152,.246,.089],[.178,.128,.16,.026],[.245,.108,.122,0]],shade(color,.56));
    if (!small || robe) {
      foot([[.062,.156,.151,.22],[.111,.154,.146,.214],[.149,.124,.109,.191],[.166,.106,.066,.148]],color);
      const band = { ridge:.18, fitted:.14, wrapped:.151, folded:.166 }[cut];
      foot([[.132,.138,.086,.173],[band,.12,.064,.159]],cut==='ridge' ? trim : dark);
    }
  }
}

function doublet(tools,m) {
  const { loft,rod,orb,block,small } = tools;
  const { armor,w,h,dye,outfit,baseLayer } = m;
  const { chest,collar,belt } = outfit;
  const plate = armor==='Medium' || armor==='Heavy', trim = metal(paints[m.trim]);
  const skin = paints[m.skin];
  const gorget=m.armorStyle==='fullSuit' && chest.cut==='fluted';
  const fabric = chest.color;
  const body = (rows,color) => loft(rows.map(([y,x,z,d=0])=>[y*h,x*w,z*w,0,d*w]),color,small ? 6 : 20);
  const point = (x,y,z) => [x*w,y*h,z*w];
  const stud = (x,y,z,r,color) => rod(point(x,y,z),point(x,y,z+.031),r*w,r*.76*w,color,small ? 5 : 8);
  if (baseLayer) torso(tools,m,skin);
  else body([[1.414,.341,.27],[1.631,.315,.23],[1.887,.39,.273],
    [2.086,.468,.321,.016],[2.207,.486,.282],[2.302,.399,.221],[2.363,.211,.183]],fabric);
  if (m.armorStyle==='mesh' || m.armorStyle==='mailShirt' || m.armorStyle==='ringed') {
    // Malla flexible; la cota de mallas completa añade faldón festoneado y la de anillas refuerzos horizontales.
    body([[1.46,.372,.304],[1.68,.352,.281],[1.93,.446,.338],[2.116,.49,.356],[2.247,.461,.288]],
      m.armorStyle==='ringed' ? shade(fabric,.85) : fabric);
    if (m.armorStyle==='mesh' && outfit.skirt.cut==='short') loft([[1.018*h,.481*w,.398*w],[1.411*h,.411*w,.351*w],[1.51*h,.361*w,.312*w]],
      shade(fabric,.83),small ? 10 : 40,(p,u,v,j,a)=>{ if (!j) p[1]+=.043*h*Math.cos(a*10); });
    if (!small) for (const y of (m.armorStyle==='ringed' ? [1.58,1.72,1.86,2.0,2.14] : [1.617,1.731,1.845])) {
      const r=.352+(y-1.6)*.33;
      body([[y,r,.815*r],[y+.021,r+.002,.816*r]],m.armorStyle==='ringed' ? edge : shade(fabric,.61));
    }
  } else if (m.armorStyle==='halfSuit' || m.armorStyle==='cuirass') {
    // El peto (coraza o semiplacas) deja el abdomen de cuero a la vista.
    body([[1.561,.369,.295],[1.825,.413,.303],[2.059,.458,.349]],leather);
    body([[1.778,.352,.326],[1.864,.435,.346],[2.033,.49,.388],[2.17,.493,.344],[2.29,.421,.238]],fabric);
    body([[1.778,.378,.335],[1.809,.399,.345]],trim);
    if (m.armorStyle==='halfSuit') for (const s of sides) {
      const joint = point(.248*s,2.033,.343);
      rod(point(.159*s,1.838,.321),joint,.028,.043,leather,5);
      rod(joint,point(.326*s,2.218,.239),.043,.051,leather,5);
      if (!small) stud(.248*s,2.033,.379,.043,trim);
    } else if (!small) {
      rod(point(0,1.82,.345),point(0,2.18,.385),.016,.022,edge,5);
    }
  } else if (m.armorStyle==='pelt') {
    // Armadura de pieles toscas con solapas de cuero grueso.
    body([[1.54,.362,.284],[1.82,.425,.316],[2.05,.485,.358],[2.22,.488,.312]],shade(fabric,.72));
    if (!small) for (const s of sides) {
      rod(point(s*.22,1.56,.29),point(s*.31,2.18,.26),.036,.042,dark,6);
    }
  } else if (m.armorStyle==='splinted') {
    // Armadura de bandas metálicas verticales remachadas sobre cuero.
    body([[1.54,.364,.288],[1.84,.422,.312],[2.08,.482,.348],[2.24,.472,.292]],leather);
    const strips = small ? 3 : 7;
    for (let i=0;i<strips;i++) {
      const a=(i/(strips-1)-.5)*2.0;
      const u=Math.sin(a), v=Math.cos(a);
      rod(point(.36*u,1.58,.30*v),point(.46*u,2.18,.34*v),.026,.028,i%2 ? fabric : shade(fabric,.82),5);
    }
    for (const [y,r,d] of [[1.612,.406,.337],[1.876,.456,.366],[2.127,.496,.377]]) {
      body([[y,r,d],[y+.044,r+.006,d+.004]],trim);
      if (!small) for (let i=-2;i<=2;i++) {
        const a=i/3;
        stud(r*Math.sin(a),y+.021,d*Math.cos(a),.019,dark);
      }
    }
  } else if (plate) {
    for (let i=0;i<3;i++) {
      const y=1.573+.103*i, r=.346+.023*i;
      body([[y,r,.26+i*.014],[y+.031,r+.01,.269+i*.014],[y+.123,r+.009,.267+i*.014]],shade(fabric,.55+.13*i));
      if (!small) body([[y,r+.006,.265+i*.014],[y+.016,r+.013,.272+i*.014]],edge);
    }
    if (armor==='Heavy') {
      body([[1.846,.379,.297],[2.015,.459,.351,.012],[2.182,.497,.315],[2.286,.423,.244]],fabric);
      if (m.armorStyle==='fullSuit' && !gorget) {
        body([[2.176,.502,.329],[2.27,.464,.281],[2.35,.351,.268]],edge);
        body([[2.311,.439,.28],[2.379,.315,.244],[2.452,.275,.232]],fabric);
      }
      if (gorget) {
        breastplate(tools,m);
        if (outfit.skirt.cut==='short') tassets(tools,m);
      } else for (const s of sides) {
        const chevron = (offset,r,c) => {
          const a=point(0,1.884+offset,.337+offset*.44);
          const b=point(s*.18,1.978+offset,.339);
          const end=point(s*.358,2.142+offset,.251);
          rod(a,b,r,r,c,6);
          rod(b,end,r,r*.44,c,6);
        };
        chevron(0,.019,trim);
        if (!small) chevron(.056,.013,edge);
      }
      rod(point(0,1.864,.306),point(0,2.018,.372),.019,.025,edge,5);
    } else {
      // Las láminas siguen la curva del pecho y se solapan de arriba abajo.
      for (let i=0;i<3;i++) {
        const y=1.84+i*.119, r=.439+i*.032, d=.344+.03*Math.sin(i*2);
        loft([[y*h,r*w,d*w],[(y+.142)*h,(r-.016)*w,(d-.017)*w]],shade(fabric,.75+i*.17),
          small ? 7 : 32,(p,u,v,j,a)=>{ if (!j) p[1]-=.052*h*Math.cos(a*8); });
      }
    }
  } else if (armor==='Light') {
    body([[1.58,.346,.262],[1.83,.41,.303],[2.024,.475,.351],[2.2,.48,.305]],
      m.armorStyle==='quilted' ? shade(fabric,.94) : shade(fabric,.8));
    if (m.armorStyle==='quilted') {
      // Gambesón acolchado con bandas horizontales de costura.
      const rows = small ? 2 : 5;
      for (let i=0;i<rows;i++) {
        const y=1.62+i*.11, r=.36+i*.028;
        body([[y,r,.76*r],[y+.022,r+.008,.77*r]],shade(fabric,.68));
      }
    } else if (m.armorStyle==='riveted') {
      const rows=small ? 2 : 4;
      for (let i=0;i<rows;i++) {
        const t=i/(rows-1), y=1.675+.442*t, r=.37+.106*t;
        if (!small) body([[y-.053,r,.747*r],[y-.025,r+.004,.747*r]],shade(fabric,.62));
        const count=small ? 3 : 7;
        for (let k=0;k<count;k++) {
          const a=(k/(count-1)-.5)*2.1+(i%2 ? .11 : -.05);
          stud(r*Math.sin(a),y,(.737*r+.006)*Math.cos(a),small ? .038 : .025,trim);
        }
      }
    } else if (!small) for (const s of sides) {
      for (let i=0;i<5;i++) stud(s*(.161+.034*i),1.649+i*.116,.244+.03*Math.sin(i*.84),.023,trim);
    }
  } else if (!small && !baseLayer) {
    for (let i=0;i<4;i++) {
      const y=1.59+.081*i, r=.322+i*.023;
      loft([[y*h,r*w,r*.73*w],[(y+.033)*h,(r+.015)*w,(r*.73+.018)*w],
        [(y+.071)*h,(r+.014)*w,(r*.73+.009)*w]],shade(fabric,.79+.041*i),18,
        (p,u,v)=>{p[1]+=(u*.051+v*.035)*h;});
    }
  }

  // Los cortes se superponen a la pieza equipada, también si cambia de categoría.
  const cut = chest.cut;
  if (cut==='plain' && !baseLayer && !plate) {
    // Capa ligera de camisa básica sobre el torso (distinta de «Sin camisa»).
    body([[1.505,.349,.277],[1.72,.34,.252],[1.96,.418,.294],[2.14,.482,.332,.014],[2.245,.468,.274]],shade(fabric,.94));
    if (!small) body([[2.23,.452,.272],[2.285,.405,.246]],trim);
  } else if (cut==='strap' || cut==='cross' || cut==='tunic') {
    const wrap = cut==='tunic';
    for (const s of cut==='strap' ? [1] : sides) {
      const strap=[[-.266,1.529,.177],[-.131,1.745,.26],[.062,1.971,.353],
        [.208,2.118,.313],[.325,2.275,.153],[.298,2.322,.021]]
        .map(([x,y,z])=>point(s*x,y,z+(armor ? .027 : 0)+(s<0 ? .022 : 0)));
      if (wrap) {
        // Una solapa larga atraviesa todo el jubón. La interior termina bajo ella.
        const lapel = s>0 ? strap : strap.slice(2);
        const fold = (radius,z,c) => loft(lapel.map(([x,y,d],i)=>
          [y,radius*w,.026*w,x,d+z*w+(i===0 ? .022*w : 0)]),c,small ? 5 : 12);
        fold(.117,.022,trim);
        fold(.099,.037,shade(fabric,s>0 ? .68 : 1.33));
        continue;
      }
      const r=cut==='cross' ? .045 : .062;
      for (let i=1;i<strap.length;i++) {
        const a=strap[i-1], b=strap[i];
        rod(a,b,r*w,r*w,leather,small ? 4 : 8);
        if (!small) {
          const p=mix(a,b,.48);
          orb([p[0],p[1],p[2]+r*w],[.018,.018,.013],trim,undefined,6);
        }
      }
    }
  } else if (cut==='scales') {
    // Escamas solapadas según la curvatura de la coraza.
    const rows = small ? 2 : 4;
    for (let j=0;j<rows;j++) {
      const t=j/(rows-1), count=small ? 3 : 6+j%2;
      const height=small ? .22 : .117;
      for (let i=0;i<count;i++) {
        const a=(i/(count-1)-.5)*1.76;
        const y=1.76+.354*t, x=(.386+.095*t)*Math.sin(a), z=(.304+.068*t)*Math.cos(a);
        const r=(small ? .185 : .086)*(1-.32*Math.abs(x));
        loft([[(y-height)*h,.012*w,.018*w,x*w,(z+.043)*w],
          [y*h,r*w,.054*w,x*w,z*w],[(y+height*.56)*h,r*.86*w,.041*w,x*w,(z-.018)*w]],
        shade(fabric,.78+.19*(j%2)+.18*Math.cos(3*i)),small ? 4 : 6);
        if (!small) stud(x,y-.012,z+.046,.016,trim);
      }
    }
  } else if (cut==='fluted') {
    const count=small || m.armorStyle==='fullSuit' ? 1 : 3;
    for (let i=-count;i<=count;i++) {
      const t=i/count, arc=t*t;
      const color=i===0 || Math.abs(i)===count ? trim : shade(fabric,1.58);
      const start=point(t*.099,1.632,.272-.017*arc);
      const mid=point(t*.242,2.025,.365-.056*arc);
      const end=point(t*.373,2.245,.284-.108*arc);
      rod(start,mid,.012,.024,color,small ? 4 : 6);
      rod(mid,end,.024,.009,color,small ? 4 : 6);
    }
  } else if (cut==='vest') {
    for (let i=0;i<(small ? 3 : 5);i++) {
      const t=i/(small ? 2 : 4), y=1.635+.373*t, r=.118+.098*t, z=.267+.088*t+(armor ? .04 : 0);
      rod(point(-r,y,z-.03),point(0,y-.031,z),.015,.019,trim,5);
      rod(point(0,y-.031,z),point(r,y,z-.03),.019,.015,trim,5);
      if (!small) for (const s of sides) stud(s*r,y,z-.035,.027,trim);
    }
  } else if (cut==='herald') {
    const panel = (r,z,c)=>loft([[1.5,r*.8,.023,0,.285+z],[1.805,r,.025,0,.326+z],
      [2.016,r*1.1,.035,0,.383+z],[2.263,r*1.23,.038,0,.307+z]]
      .map(([y,x,d,,offset])=>[y*h,x*w,d*w,0,offset*w]),c,small ? 5 : 12);
    panel(.191,0,trim);
    panel(.16,.017,dye);
    if (m.motif==='none' && !m.paint?.motif) {
      rod(point(0,1.623,.347),point(0,1.972,.44),.006,.032,trim,5);
      rod(point(-.097,1.879,.393),point(.097,1.879,.393),.019,.019,trim,5);
    }
  }

  body([[1.421,.378,.324],[1.479,.366,.305],[1.577,.35,.287]],dark);
  if (belt.cut==='sash') {
    for (let i=0;i<3;i++) {
      const y=1.391+i*.072;
      loft([[y*h,.394*w,.335*w],[(y+.091)*h,.381*w,.327*w]],shade(belt.color,.76+i*.24),
        small ? 7 : 20,(p,u)=>{p[1]+=u*(i%2 ? -.07 : .063)*h;});
    }
    for (const s of sides) loft([[.79+.134*s,.035,.01,.29+.119*s,.421],
      [1.01,.087,.033,.31+.088*s,.397],[1.49,.062,.032,.241,.294]]
      .map(([y,r,d,x,z])=>[y*h,r*w,d*w,x*w,z*w]),belt.color,small ? 4 : 8);
    stud(.239,1.501,.279,.099,trim);
  } else {
    body([[1.45,.38,.323],[1.548,.363,.307]],belt.color);
    if (belt.cut==='jewel') {
      stud(0,1.497,.335,.127,trim);
      stud(0,1.497,.366,.083,dye);
      if (!small) for (const s of sides) for (let i=0;i<4;i++) {
        const a=.39+i*.26;
        stud(.38*s*Math.sin(a),1.5,.32*Math.cos(a),.045,trim);
      }
    } else {
      block(point(0,1.497,.324),[.187*w,.146*h,.051],trim);
      block(point(0,1.497,.351),[.126*w,.091*h,.017],dark);
      rod(point(-.031,1.497,.368),point(.092,1.497,.368),.014,.014,trim);
    }
    if (belt.cut==='bags' && m.pouches==='natural') for(const s of sides) {
      const x=s*.299*w,z=.213*w;
      const bag=(y,r,d,c)=>loft([[y*h,r*w,d*w,x,z],[(y+.062)*h,(r+.014)*w,(d+.012)*w,x,z],
        [(y+.161)*h,r*w,d*w,x,z]],c,small ? 5 : 8);
      bag(1.283,.104,.101,belt.color);
      if (!small) {
        bag(1.368,.112,.104,shade(belt.color,.66));
        orb([x,1.394*h,z+.119*w],[.026,.026,.014],trim,undefined,6);
      }
    }
  }

  if (collar.cut==='simple' && armor && !gorget) {
    // El forro se hunde en V sobre el esternón. La vuelta remata el
    // encuentro entre tela y metal sin ocultar el cuello ni la bandolera.
    const facing=(rows,color,open=false)=>loft(rows.map(([y,r,d])=>[y*h,r*w,d*w]),
      color,small ? 8 : 24,(p,u,v,i)=>{
        const drop=Math.max(0,v)**5;
        p[1]-=h*(.119*drop+.026*v)*(1-.23*i);
      },open);
    facing([[2.274,.467,.355],[2.358,.39,.286],[2.406,.24,.221],[2.42,.19,.176]],shade(collar.color,.74));
    facing([[2.267,.478,.363],[2.29,.474,.355]],plate ? trim : leather,true);
    if (!small) facing([[2.357,.397,.291],[2.379,.356,.274]],shade(collar.color,1.22),true);
  } else if (gorget && collar.cut==='chain') {
    body([[2.359,.24,.201],[2.421,.188,.169]],shade(collar.color,.75));
  } else if (collar.cut!=='simple' || (!baseLayer && !gorget)) {
    body([[2.203,.45,.297],[2.295,.448,.305],[2.368,.297,.229],[2.416,.226,.199]],shade(collar.color,.75));
  }
  if (collar.cut==='scarf') {
    for (let i=0;i<3;i++) {
      const y=2.222+i*.068;
      loft([[y*h,(.406-.051*i)*w,(.334-.025*i)*w],[(y+.092)*h,(.381-.055*i)*w,(.32-.021*i)*w]],
        shade(collar.color,.78+i*.16),small ? 7 : 18,(p,u)=>{p[1]+=u*(i%2 ? -.082 : .061)*h;});
    }
  } else if (collar.cut==='high') {
    // La pared interior vuelve al escote y deja libre la abertura del cuello.
    const n=small ? 10 : 24;
    const lip = (u,v)=>2.41+.196*Math.abs(u)-.174*v;
    loft([[2.26*h,.321*w,.262*w],[2.415*h,.475*w,.403*w,0,-.071*w],
      [2.414*h,.44*w,.375*w,0,-.071*w],[2.255*h,.294*w,.248*w]],
      collar.color,n,(p,u,v,j)=>{if(j===1 || j===2) p[1]=h*lip(u,v);});
    if (!small) {
      const rim = (a)=>point(.46*Math.sin(a),lip(Math.sin(a),Math.cos(a)),.39*Math.cos(a)-.071);
      for (let i=0;i<n;i++) rod(rim(i*2*Math.PI/n),rim((i+1)*2*Math.PI/n),.016,.016,trim,5);
    }
  } else if (collar.cut==='ruff') {
    loft([[2.26*h,.297*w,.277*w],[2.354*h,.445*w,.393*w],[2.423*h,.236*w,.225*w]],
      collar.color,small ? 14 : 56,(p,u,v,j,a)=>{if(j===1)p[1]+=.046*h*Math.cos(a*14);});
  }
  if (collar.cut==='chain' && m.necklace==='natural') {
    for(const s of sides) {
      rod(point(0,2.1,.439),point(s*.34,2.27,.232),.019,.016,trim,5);
      if (!small) {
        stud(s*.315,2.259,.233,.079,trim);
        stud(s*.315,2.259,.262,.047,collar.color);
      }
    }
    const rays=small ? 4 : 10;
    for (let i=0;i<rays;i++) {
      const a=i*2*Math.PI/rays;
      rod(point(0,2.106,.446),point(Math.sin(a)*.155,2.106+Math.cos(a)*.155,.432),.03,.004,trim,4);
    }
    stud(0,2.108,.434,.093,trim);
    stud(0,2.108,.463,.059,collar.color);
  }
}

function arms(tools,m,accessory) {
  const { rod, orb, loft, joint, small } = tools;
  const { w,h,armor } = m;
  const trim = metal(paints[m.trim]), skin = paints[m.skin];
  const plate = armor && armor!=='Light';
  for (const s of sides) {
    const equipped = s<0 ? m.primary : m.secondary;
    const item = isStowed(m,equipped) ? null : equipped;
    const pose=armPose(m,s,item);
    const {elbow,hand}=pose;
    const sleeve=sculptArm(tools,m,s,pose);
    joint('arm'+s);
    const { shoulders,cuffs }=m.outfit;
    const cap=shoulders.color, cut=shoulders.cut;
    const mantle = (rows,color) => loft(rows.map(([y,r,d])=>[y*h,r*w,d*w,s*.491*w,.009]),color,
      small ? 6 : 16,(p,u,v,j)=>{p[1]-=(j<2 ? .061 : .019)*s*u*h;});
    if (cut==='puff') {
      loft([[1.992,.141],[2.074,.243],[2.211,.251],[2.309,.221],[2.373,.101]]
        .map(([y,r])=>[y*h,r*w,r*w,s*.522*w,.007]),cap,small ? 10 : 32,(p,u,v,j,a)=>{
          const fold=.038*w*Math.cos(8*a);
          p[0]+=u*fold;
          p[2]+=v*fold;
        });
      mantle([[1.971,.158,.181],[2.017,.196,.206]],trim);
      if (!small) for (let i=0;i<5;i++) {
        const a=i*Math.PI/4;
        const path=[[2.006,.169],[2.086,.278],[2.19,.289],[2.31,.261],[2.376,.123]]
          .map(([y,r])=>[s*(.522+r*Math.cos(a))*w,y*h,.009+r*w*Math.sin(a)]);
        for (let k=1;k<path.length;k++) rod(path[k-1],path[k],.011,.012,trim,4);
      }
    } else if (cut==='layered' && ['splinted','fullSuit'].includes(m.armorStyle)) {
      pauldron(tools,m,s);
    } else if (cut==='layered') {
      for (let i=0;i<3;i++) {
        const y=1.945+i*.114, r=.212+i*.023;
        mantle([[y,r,r+.012],[y+.088,r-.013,r],[y+.164,r-.108,r-.08]],shade(cap,.69+.16*i));
        if (!small || i===2) mantle([[y-.007,r+.004,r+.021],[y+.027,r+.006,r+.019]],trim);
      }
    } else if (cut!=='none') {
      const fur=cut==='fur', leaf=cut==='leaf';
      mantle([[2.082,.219,.244],[2.158,.236,.261],[2.27,.207,.222],[2.335,.139,.149],[2.362,.063,.071]],fur ? shade(cap,.42) : cap);
      if (m.armorStyle==='halfSuit') mantle([[1.979,.204,.215],[2.067,.214,.232],[2.148,.201,.217]],leather);
      if (cut==='round' || cut==='spire') mantle([[2.067,.226,.253],[2.117,.236,.265]],trim);
      if (cut==='spire') for (const i of [-1,0,1]) {
        const x=(.627-.07*i*i)*s*w, z=i*.162*w;
        rod([x,2.25*h,z],[x+.196*s*w,(2.615-.144*i*i)*h,z-.066],.101*w,.003,cap,6);
        if (!small) rod([x+.033*s*w,2.31*h,z],[x+.053*s*w,2.34*h,z-.009],.094*w,.088*w,trim,6);
      }
      if (fur || leaf) {
        const count=small ? 1 : 4;
        for (let i=-count;i<=count;i++) {
          const a=i/count*1.58;
          const x=(.491+.212*Math.sin(a))*s*w, y=(2.119-.087*Math.sin(a))*h, z=.009+.231*Math.cos(a)*w;
          const r=small ? .141 : .078;
          for (let k=0;k<(small ? 1 : 2);k++) {
            const dx=(k*.035+.058*Math.sin(a))*s*w;
            const yy=y+k*.104*h;
            const length=leaf ? .241 : .132;
            loft([[yy-(i%2 ? length : length+.062)*h,.005,.004,x+dx,z+.062],
              [yy-.021*h,r*w,r*w,x+dx,z+.012],[yy+.081*h,r*w,r*w,x,z-.049],
              [yy+.171*h,.018*w,.027*w,x-.034*s*w,z-.09]],
            shade(cap,(leaf ? 1.08 : .54)+.33*k+.23*Math.cos(i*3)),small ? 4 : 6);
            if (!small && leaf) rod([x,yy+.063*h,z+.03],[x+dx,yy-.24*h,z+.074],.012,.003,trim,4);
          }
        }
      } else if (!small) for (let i=-3;i<=3;i++) {
        const a=i*.49;
        const x=(.491+.223*Math.sin(a))*s*w, y=(2.099-.061*Math.sin(a))*h,z=.009+.253*Math.cos(a)*w;
        orb([x,y,z],[.02,.022,.021],trim,undefined,5);
        if (plate) rod([x,y+.048*h,z],[s*.485*w,2.353*h,.034*w],.012,.004,edge,4);
      }
    }

    joint('elbow'+s,'arm'+s,elbow);
    const forearm = (a,b,r,t,color) => rod(mix(elbow,hand,a),mix(elbow,hand,b),r*w,t*w,color,small ? 5 : 12);
    if (cuffs.cut!=='none') forearm(.884,1,.095,.081,plate ? dark : skin);
    if (armor==='Heavy' && cuffs.cut==='guards') {
      forearm(-.116,.143,.126,.177,shade(cuffs.color,.65));
      forearm(.112,.177,.181,.177,trim);
      forearm(.148,.381,.155,.14,cuffs.color);
    }
    if (cuffs.cut==='bell') {
      forearm(.281,.771,.149,.233,cuffs.color);
      forearm(.743,.812,.233,.247,trim);
      forearm(.773,.923,.111,.091,sleeve);
      if (!small) forearm(.595,.625,.213,.217,trim);
    } else if (cuffs.cut!=='none') {
      forearm(.365,.92,.151,.093,cuffs.color);
      if (cuffs.cut==='wraps') {
        for (let i=0;i<5;i+=small ? 2 : 1) forearm(.334+i*.109,.439+i*.109,.16-.011*i,.155-.011*i,shade(cuffs.color,i%2 ? .69 : 1.09));
      } else if (cuffs.cut==='bands') {
        for (const k of [.31,.547,.793]) forearm(k,k+.091,.208-.1*k,.197-.1*k,trim);
      } else {
        forearm(.32,.425,.158,.158,trim);
        forearm(.747,.828,.125,.12,trim);
        if (!small) for (const k of [.48,.6]) forearm(k,k+.047,.206-.124*k,.202-.124*k,plate ? edge : dark);
      }
    }
    sculptHand(tools,m,s,pose);
    accessory(tools,item,hand,m,s);
  }
}

// Anchos relativos a la especie. El equipo conserva su tamaño en las manos.
const builds = {
  athletic: { hips:.96, waist:.89, chest:1.19, arms:1.16, legs:1.02 },
  broad: { hips:1.19, waist:1.37, chest:1.2, arms:1.18, legs:1.14 },
  curvy: { hips:1.26, waist:.85, chest:1.02, arms:1.02, legs:1.13 },
};

function silhouette({hips,waist,chest},h) {
  const blend = (from,to,t) => from+(to-from)*t*t*(3-2*t);
  return (height) => {
    const y = height/h;
    if (y<1.12) return hips;
    if (y<1.52) return blend(hips,waist,(y-1.12)/.4);
    if (y<2.1) return blend(waist,chest,(y-1.52)/.58);
    if (y<2.24) return chest;
    return y<2.46 ? blend(chest,1,(y-2.24)/.22) : 1;
  };
}

export function sculptOutfit(tools,model,accessory) {
  const m = dress(model);
  const { joint } = tools;
  const { h,headSize,headY,race } = m;
  const skin=paints[m.skin];
  const build = builds[m.physique];
  legs(tools,build ? { ...m, w:m.w*build.legs } : m);
  joint('torso','base',[0,1.48*h,0]);
  tools.loft([[2.284*h,.248*m.w,.19*m.w],[2.37*h,.192*headSize,.161*headSize],
    [2.431*h,.146*headSize,.139*headSize],[headY-.138*headSize,.144*headSize,.137*headSize,0,.019],
    [headY,.157*headSize,.139*headSize,0,.021]],skin,tools.small ? 7 : 20);
  const profile=build && silhouette(build,h);
  tools.tailor(profile,()=>{
    tools.drape(h,m.w,()=>drapery(tools,m));
    doublet(tools,m);
    necklace(tools,m);
    beltExtras(tools,m);
    chestMotif(tools,m);
    if (m.memento!=='lute') classMemento(tools,m);
  });
  mantleDetail(tools,m);
  backpack(tools,m);
  if (m.memento==='lute') classMemento(tools,m);
  // El mismo perfil que ensancha el jubón determina la profundidad de las correas.
  carriedGear(tools,m,y=>m.w*(profile ? 1+(profile(y*h)-1)*.65 : 1));
  arms(tools,build ? { ...m, w:m.w*build.arms } : m,accessory);
  if (race==='tiefling' || race==='dragonborn') sculptTail(tools,m);
}
