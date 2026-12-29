import { paints } from './palette.js';
import { hide, steel } from './finishes.js';

const leather = hide('#533427'), metal = steel('#8092a1'), ivory = '#ecd6ac';
const sides = [-1,1];

const blades = {
  dagger:[.52,.083,0], shortBlade:[.78,.105,0], sword:[1.14,.105,0],
  greatBlade:[1.4,.136,0], duelist:[1.13,.052,0], curved:[1.03,.099,.265],
};

function blade({ rod,loft,small },kind,p,trim) {
  const [length,r,curve]=blades[kind];
  const base=p(.04,.18);
  const bladePoint=t => p(.04+.153*t+curve*t*t,.18+length*t);
  const section=(t,width,depth)=>{
    const [x,y,z]=bladePoint(t);
    return [y,r*width,depth,x,z];
  };
  // Filo de sección romboidal y nervio central oscuro.
  loft([section(0,.84,.025),section(.12,1,.038),section(.52,.87,.032),
    section(.84,curve ? .96 : .63,.022),section(1,.012,.002)],steel('#d7e3ed'),4);
  if (!small) {
    for (const dir of sides) {
      const path=[.043,.121,.52,.84];
      const groove = t=>{
        const [x,y,z]=bladePoint(t);
        return [x,y,z+dir*(.039-.016*t)];
      };
      for (let i=1;i<path.length;i++) rod(groove(path[i-1]),groove(path[i]),.011,.006,steel('#476584'),4);
    }
  }
  for (const dir of sides) {
    const reach=kind==='dagger' ? .14 : .231;
    const end=p(.04+reach*dir,.18-.035*dir);
    rod(base,end,.045,.026,trim,6);
    rod(end,p(.056+(reach+.04)*dir,.242-.036*dir),.033,.013,trim,5);
  }
  if (kind==='duelist' || kind==='curved') {
    rod(p(.258,.149),p(.228,-.113),.018,.021,trim,6);
    rod(p(.228,-.113),p(-.031,-.251),.021,.014,trim,6);
  }
  rod(p(-.032,-.285),p(-.029,-.215),.05,.072,trim,6);
  if (!small) rod(p(.04,.18,.022),p(.04,.18,.076),.059,.028,'#198992',6);
}

function shield({ rod,loft,small },style,p,trim,dye) {
  const kite=style==='kite';
  const face=(size,z,color)=>{
    const outline=kite ? [[-.616,.012],[-.378,.268],[.043,.433],[.448,.471],[.605,.081]]
      : [[-.603,.324],[-.51,.419],[.512,.42],[.603,.337]];
    loft(outline.map(([dy,r])=>{
      const [x,y,d]=p(0,.047+dy*size,z);
      return [y,r*size,.081,x,d];
    }),color,small ? 6 : 12);
  };
  face(1,.12,trim);
  face(.91,.149,dye);
  for(const dir of sides) {
    rod(p(0,-.339,.229),p(dir*.27,.365,.216),.016,.031,trim,5);
    if (!small) {
      for(let i=0;i<5;i++) {
        const y=.44-i*.165;
        const x=(kite ? .384-.126*Math.max(0,i-2) : .358)*dir;
        rod(p(x,y,.147),p(x,y,.209),.026,.018,trim,6);
      }
    }
  }
  rod(p(0,.121,.227),p(0,.121,.301),.144,.069,trim,6);
  rod(p(0,.121,.299),p(0,.121,.335),.066,.027,steel('#87cfdf'),6);
}

export function accessory(tools, kind, [x,y,z], m, s) {
  const { rod,orb,block,ring,loft,small } = tools;
  if (!kind) return;
  const trim = steel(paints[m.trim]);
  const p = (a,b,c=0) => [x+s*a,y+b,z+c];
  if (kind === 'shield') {
    const dye = hide(paints[m.shieldDye] ?? m.dye.tint ?? m.dye);
    if (m.shieldStyle) return shield(tools,m.shieldStyle,p,trim,dye);
    const center = p(0,.06,.142);
    rod(p(0,.06,.06),center,.52,.52,trim,small ? 10 : 24);
    rod(center,p(0,.06,.184),.484,.46,dye,small ? 10 : 24);
    if (!small) ring(p(0,.06,.193),.371,.016,trim);
    for (let i=0;i<8;i+=small ? 2 : 1) {
      const t = i*Math.PI/4;
      rod(p(0,.06,.204),p(.39*Math.sin(t),.06+.39*Math.cos(t),.204),.032,.006,trim);
    }
    orb(p(0,.06,.202),[.132,.132,.093],trim);
    if (!small) {
      ring(p(0,.06,.212),.147,.014,bronzeColor(m),undefined,16);
      for (let i=0;i<8;i++) {
        const a=i*Math.PI/4;
        const tip = p(.358*Math.sin(a),.06+.358*Math.cos(a),.214);
        for (const dir of sides) {
          const t=a+dir*.329;
          const mid=p(.228*Math.sin(t),.06+.228*Math.cos(t),.21);
          rod(mid,tip,.01,.004,trim,5);
          rod(p(.14*Math.sin(a),.06+.14*Math.cos(a),.216),mid,.012,.007,bronzeColor(m),5);
        }
      }
      for (let i=0;i<12;i++) {
        const a=i*Math.PI/6, dx=.433*Math.sin(a),dy=.06+.433*Math.cos(a);
        rod(p(dx,dy,.177),p(dx,dy,.21),.022,.013,trim,6);
      }
      rod(p(0,.06,.27),p(0,.06,.328),.067,.035,'#1c7d7e',6);
    }
    return;
  }
  if (kind === 'bow' || kind === 'crossbow') {
    if (kind==='bow') {
      const draw=s<0 && !m.creature && !m.secondary && !isStowed(m,kind);
      const nock=p(-.254,0,-.12);
      if (draw) {
        tools.joint('string','hand-1',nock);
        tools.joint('hand-1');
      }
      for (const dir of sides) {
        const points=[[0,0],[.082,.33],[.066,.576],[-.108,.826],[-.086,.929]];
        const limb=i=>p(points[i][0],points[i][1]*dir,points[i][0]*.63);
        for (let i=1;i<points.length;i++) {
          rod(limb(i-1),limb(i),.059-.008*i,.054-.009*i,i%2 ? leather : trim,6);
        }
        const string=()=>rod(limb(4),nock,.009,.008,ivory,4);
        // Solo se desplaza el punto de tiro. Los extremos de la cuerda
        // siguen unidos a las palas durante toda la suelta.
        if (draw) tools.blend('string',(_,height)=>1-Math.abs(height-y)/.929,string);
        else string();
      }
    } else {
      block(p(0,.05,.024),[.134,.148,1.055],leather);
      rod(p(0,.139,-.394),p(0,.139,.653),.025,.018,metal,5);
      for (const dir of sides) {
        const tip=p(dir*.485,.09,.221);
        rod(p(0,.088,.481),p(dir*.289,.088,.379),.061,.043,metal,6);
        rod(p(dir*.289,.088,.379),tip,.043,.018,trim,5);
        rod(tip,p(0,.118,-.209),.01,.01,ivory,4);
      }
      rod(p(0,.14,.578),p(0,.14,.733),.069,0,metal,4);
    }
    return;
  }
  const long = kind === 'staff' || kind === 'spear';
  const shortGrip = Object.hasOwn(blades,kind);
  const reach = long ? 1.38 : shortGrip ? .21 : .68;
  rod(p(-.032,long ? -y+.04 : -.258),p(shortGrip ? .04 : .123,reach),.046,.043,leather);
  if (!small) {
    for (const k of [-.166,.149]) rod(p(.15*k,k),p(.15*k,k+.032),.054,.054,trim,8);
    if (!shortGrip) for (let i=0;i<3;i++) {
      const t=.22+i*.056;
      const dx=long ? .06 : .044;
      rod(p(dx,t),p(dx+.003,t+.022),.05,.05,bronzeColor(m),7);
    }
  }
  if (long) {
    rod(p(.113,1.229),p(.136,1.42),.059,.064,trim);
    if (kind === 'spear') rod(p(.136,1.42),p(.18,1.83),.105,0,metal,4);
    else {
      ring(p(.149,1.571),.153,.026,trim,undefined,16);
      rod(p(.149,1.428),p(.149,1.577),.008,.09,'#187e94',6);
      rod(p(.149,1.577),p(.149,1.716),.09,0,'#83ecf9',6);
      for (const dir of sides) rod(p(.149+dir*.14,1.58),p(.149+dir*.217,1.804),.041,0,trim);
    }
  } else if (kind === 'hammer') {
    const axis = [0,0,-s*.164];
    block(p(.126,.66),[.508,.234,.233],metal,axis);
    for (const dir of sides) {
      block(p(.126+dir*.254,.66-dir*.042),[.092,.296,.278],steel('#b3c2c9'),axis);
      if (!small) block(p(.126+dir*.182,.66-dir*.03),[.032,.256,.249],trim,axis);
    }
    block(p(.126,.66),[.145,.32,.256],bronzeColor(m),axis);
    rod(p(.126,.66,.127),p(.126,.66,.161),.089,.046,trim,6);
  } else if (kind === 'axe') {
    const blade = (rows,color) => loft(rows.map(([a,b,r,d])=>[y+b,r,d,x+s*a,z]),color,small ? 6 : 12);
    blade([[.382,.322,.004,.004],[.353,.441,.088,.034],[.233,.579,.215,.071],
      [.237,.703,.23,.063],[.286,.771,.162,.042],[.386,.858,.004,.003]],metal);
    if (!small) blade([[.386,.319,.005,.005],[.407,.441,.046,.023],[.445,.59,.049,.039],
      [.445,.706,.042,.03],[.387,.857,.004,.004]],steel('#ccdfeb'));
    rod(p(.081,.467),p(.134,.786),.082,.071,bronzeColor(m),8);
    rod(p(.108,.636,.066),p(.108,.636,.091),.058,.036,trim,6);
  } else if (shortGrip) blade(tools,kind,p,trim);
}

function bronzeColor(m) { return m.trim === 'silver' ? metal : steel('#a66f37'); }

// El arma pertenece a un único hueso. Al guardarla pasa de la mano al torso.
export function isStowed(m,kind) {
  return kind && kind!=='shield' && (m.carry==='stowed' || (!m.carry && m.pose==='rest'));
}

export function carriedGear(tools,m,backWidth) {
  const { rod,block,small } = tools;
  const { w,h } = m;
  const trim = steel(paints[m.trim]);
  const packed=m.pack!=='natural', cape=m.outfit.cloak.cut!=='none';
  const compact=m.pack==='satchel';
  const armorDepth=m.armor==='Heavy' || m.armor==='Medium' ? .036 : 0;
  // Los puentes de cuero empiezan dentro del jubón o de la mochila.
  const support=(p,r)=>{
    const [x,y,z]=p;
    const depth=packed ? (compact ? .454 : .535)*w : .157*backWidth(y/h);
    rod([x*.57,y,-depth],p,r*1.14,r,leather,5);
    if (!small) rod(p,[x,y,z-r*.93],r*1.08,r*.78,trim,6);
  };
  const hasBow = [m.primary,m.secondary].includes('bow');
  if (hasBow && m.quiver!=='hide') {
    // El carcaj forma parte de la silueta del arco. No representa munición.
    const shaft = t=>{
      const y=1.285+1.168*t;
      const x=packed ? .393+.125*t : .12+.396*t;
      const z=packed ? w*((cape ? .706 : .556)-.191*t) :
        cape ? w*(.645-.28*t) : (.436+armorDepth-.186*t)*backWidth(y);
      return [w*x,h*y,-z];
    };
    if (!cape) for (const t of [.18,.67]) support(shaft(t),.073*w);
    rod(shaft(0),shaft(1),.115,.151,leather,small ? 6 : 12);
    for(const t of [.014,.924]) rod(shaft(t),shaft(t+.059),.128+t*.036,.13+t*.036,trim,6);
    for(const k of (small ? [-1,1] : [-1,0,1])) {
      const end=1.36+.044*k;
      const arrow=t=>{
        const [x,y,z]=shaft(t);
        return [x+k*(.08+(t-1)*.071),y,z+k*.044];
      };
      rod(arrow(.916),arrow(end),.014,.011,ivory,4);
      rod(arrow(end-.13),arrow(end),.022,.052,k===0 ? trim : m.dye,4);
    }
  }
  if (m.book==='show' && m.canShowBook!==false) {
    // El lomo mira hacia fuera. Dos cubiertas y el cierre enmarcan las hojas.
    const x=(m.secondary==='shield' ? -.338 : .376)*w,y=1.215*h,z=.356*w;
    const p=(a,b,c)=>[x+a*w,y+b*h,z+c*w];
    block(p(0,0,0),[.265*w,.36*h,.087*w],ivory);
    for(const s of sides) block(p(0,0,.056*s),[.309*w,.404*h,.029*w],hide('#753d2d'));
    block(p(.029,0,.079),[.252*w,.311*h,.021*w],m.dye);
    rod(p(-.137,-.202,0),p(-.137,.202,0),.067*w,.067*w,leather,6);
    rod(p(0,.177,0),p(-.098,.298,-.046),.032,.04,leather,5);
    rod(p(.016,0,.082),p(.016,0,.119),.077*w,.039*w,trim,4);
    if (!small) for(const s of sides) {
      block(p(0,.16*s,.078),[.298*w,.023*h,.023*w],trim);
      block(p(.129*s,0,.078),[.022*w,.337*h,.026*w],trim);
    }
  }
  for(const s of sides) {
    const kind = s<0 ? m.primary : m.secondary;
    if (!isStowed(m,kind)) continue;
    if (Object.hasOwn(blades,kind)) {
      const [length,r,curve]=blades[kind];
      const reach=Math.min(1.13,length)*h;
      const point = t=>[s*(.427*backWidth(1.472)+t*.327),1.472*h-t*reach,-.119*w-t*(.51+curve)];
      if (!cape) rod([s*.292*backWidth(1.47),1.47*h,-.099*w],point(.038),.074*w,.058*w,leather,5);
      const size=r*.87+.022;
      rod(point(0),point(1),size,size*.58,leather,small ? 5 : 8);
      rod(point(.914),point(1.056),size*.69,.019,trim,5);
      rod(point(-.031),point(.083),size*1.14,size,trim,5);
      const [x,y,z]=point(0);
      rod([x-.135,y,z-.088],[x+.135,y,z+.088],.028,.028,trim,5);
      rod([x,y,z],[x,y+.286,z+.149],.039,.036,leather,5);
      rod([x,y+.275,z+.14],[x,y+.319,z+.16],.059,.028,trim,5);
    } else {
      const long=kind==='staff' || kind==='spear';
      // La ballesta descansa plana. El asta larga cruza la espalda por
      // encima de la raíz de la cola y se apoya en el hombro opuesto.
      const flat=kind==='crossbow';
      const y=long ? (cape ? 1.415 : 1.596) : 1.934;
      const depth=packed ? (cape ? .951 : compact ? .67 : .776)*w :
        cape ? .691*w : (.344+armorDepth)*backWidth(y);
      const x=long && !cape ? -.149 : .105;
      const center=[s*x*w,y*h,-depth];
      const tilt=cape ? .214 : packed ? .025 : long ? .046 : .018;
      const angle=s*(long && !cape ? .51 : .569);
      const scale=Math.min(1,h+.094);
      tools.sling(center,angle,scale,{tilt,flat},()=>{
        accessory(tools,kind,center,m,s);
        if (!small) {
          const strap=t=>flat ? [center[0],center[1]+.053,center[2]+t] :
            [center[0]+s*(long ? .054+.061*t : .011+.136*t),center[1]+t,center[2]];
          const radius=flat ? .122 : .072;
          rod(strap(-.056),strap(.056),radius,radius,leather,8);
        }
      });
      support(center,.067*w);
    }
  }
}
