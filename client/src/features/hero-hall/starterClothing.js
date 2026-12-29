import { cloth, hide, shade } from './finishes.js';

const linen = cloth('#e2cfab');
const cord = hide('#583323');
const sides = [-1,1];

// Perfil continuo hasta el trapecio. Las filas usan las mismas coordenadas
// que el jubón para que la cintura y los accesorios conserven sus anclajes.
export function torso({loft,rod,orb,small},m,skin) {
  const {h,w,outfit:{chest}}=m;
  const {cut,color}=chest;
  const bare=cut==='bare', vest=cut==='jerkin', cloak=cut==='mantlelet';
  const base=bare ? skin : vest || cloak ? linen : color;
  const point=(x,y,z)=>[x*w,y*h,z*w];
  const form=(rows,tint,n,shape,open)=>loft(rows.map(([y,x,z,d=0])=>[y*h,x*w,z*w,0,d*w]),tint,small ? 8 : n,shape,open);
  const stitch=(a,b,r,tint)=>rod(point(...a),point(...b),r*w,r*w,tint,small ? 4 : 7);
  const button=(x,y,z,r,tint)=>orb(point(x,y,z),[r*w,r*h,r*.51*w],tint,undefined,8);

  const profile=[
    [1.451,.338,.258],[1.592,.32,.239],[1.703,.332,.244],[1.832,.365,.259],
    [1.943,.408,.285],[1.996,.437,.299],[2.074,.47,.309,.007],
    [2.169,.482,.291],[2.246,.464,.264],[2.295,.402,.221],
    [2.339,.297,.192],[2.385,.185,.16],[2.407,.132,.124],
  ];
  const relief=[0,0,.006,.008,.003,.022,.032,.024,.012,.008,0,0,0];
  form(small ? profile.filter((_,i)=>i%2===0) : profile,base,32,(p,u,v,i,a)=>{
    if (small) return;
    if (bare) {
      // Dos planos a ambos lados del esternón y un surco dorsal suave.
      const ridge=Math.sin(Math.abs(u)*Math.PI);
      p[2]+=w*v*relief[i]*(ridge*1.35-.34);
      if (i===5 || i===8) p[1]+=h*(.022*ridge-.009)*v;
    } else {
      const pleat=(i<5 ? .014 : .004)*Math.cos(10*a+i*.27);
      p[0]+=w*u*(.011+pleat);
      p[2]+=w*v*(.013+pleat);
    }
  });
  if (bare) return;
  if (!cloak) form([[2.363,.257,.197],[2.393,.216,.19],[2.41,.185,.175]],shade(base,.85),28);

  // Cada punto del ribete se ajusta al ancho del torso a la altura de ese punto.
  // Los bordes curvos se dejan abiertos para que las tapas no atraviesen la tela.
  function border(yAt,tint,thickness=.038) {
    const rows=[0,.18,.82,1].map(t=>[t,1,1]);
    form(rows,tint,40,(p,u,v,i)=>{
      const y=Math.min(profile.at(-1)[0],Math.max(profile[0][0],yAt(rows[i][0],u,v)));
      const hi=Math.max(1,profile.findIndex(row=>row[0]>=y));
      const left=profile[hi-1],right=profile[hi];
      const t=(y-left[0])/(right[0]-left[0]);
      const radius=k=>left[k]+(right[k]-left[k])*t;
      const d=(i===0 || i===3 ? .005 : .012)+thickness;
      p[0]=w*u*(radius(1)+d);
      p[1]=h*y;
      p[2]=w*(v*(radius(2)+d)+(left[3] ?? 0)*(1-t)+(right[3] ?? 0)*t);
    },true);
  }
  if (cut==='wrap') {
    for (let i=0;i<3;i++) {
      const top=(u,v)=>1.823+i*.163+.201*u+.023*v;
      border((t,u,v)=>Math.max(1.562,top(u,v)-.208)*(1-t)+top(u,v)*t,shade(color,.61+i*.17),.04+i*.008);
      border((t,u,v)=>top(u,v)-.036*(1-t),i===2 ? linen : shade(color,1.52),.057+i*.008);
    }
  } else if (cloak) {
    // Caída en pico por delante y por detrás, más larga en un hombro.
    const fall=(p,u,v,i,a)=>{
      p[1]+=h*(.122*u*u-.074*v*v+.024*u)*(1-i/4);
      const fold=.017*w*Math.cos(12*a);
      p[0]+=u*fold;
      p[2]+=v*fold;
    };
    form([[1.964,.737,.401],[2.074,.714,.408],[2.219,.657,.374],
      [2.326,.483,.299],[2.391,.268,.227]],color,48,fall,true);
    form([[1.956,.741,.41],[2.001,.737,.417]],linen,48,(p,u,v,i,a)=>fall(p,u,v,0,a),true);
    form([[2.195,.642,.414],[2.279,.598,.426],[2.39,.41,.328],[2.451,.218,.204]],
      shade(color,.68),32,(p,u,v)=>{p[1]+=(u*.051-v*.05)*h;},true);
    button(.167,2.214,.414,.052,cord);
    if (!small) button(.167,2.214,.442,.029,linen);
  } else if (vest) {
    // Cuello en V y trabillas sobre una camisa de lino.
    const top=(u,v)=>2.318-.304*Math.max(0,1-Math.abs(u)*1.61)*Math.max(0,v);
    for (let i=0;i<3;i++) {
      border((t,u,v)=>1.541+(top(u,v)-1.541)*(i+t)/3,color,.037);
    }
    border((t,u,v)=>top(u,v)-.036*(1-t),cord,.051);
    for (const s of sides) {
      const points=[[.017,1.55,.305],[.017,1.705,.303],[.022,1.894,.333],[.021,2.027,.362]];
      for (let i=1;i<points.length;i++) {
        const pos=([x,y,z])=>[s*x,y,z];
        stitch(pos(points[i-1]),pos(points[i]),.015,cord);
      }
    }
    if (!small) for (const [y,z] of [[1.674,.31],[1.81,.32],[1.946,.349]]) {
      stitch([-.081,y,z],[.084,y,z],.017,cord);
      button(.067,y,z+.013,.019,linen);
    }
  } else if (cut==='lace') {
    border((t,u,v)=>2.384-.056*(1-t)-.168*Math.max(0,v)**3,linen,.048);
    stitch([0,2.0,.324],[0,2.18,.332],.036,cord);
    for (const s of sides) {
      stitch([s*.043,1.978,.32],[s*.084,2.177,.327],.019,shade(color,.55));
      if (!small) for (let i=0;i<2;i++) {
        const y=2.017+i*.086;
        stitch([s*.057,y,.36],[-s*.073,y+.077,.36],.01,linen);
      }
    }
  } else {
    border((t,u,v)=>2.393-.047*(1-t)-.059*v,shade(color,.54));
  }
}

// La sisa sigue el eje hombro-codo incluso con el brazo adelantado.
// El puño y la mano siguen usando los huesos y anclajes del modelo equipado.
export function upperArm({loft,small},m,s,shoulder,elbow,skin) {
  const {h,w,outfit:{chest}}=m;
  const {cut,color}=chest;
  const bare=cut==='bare' || cut==='wrap', vest=cut==='jerkin', rolled=cut==='lace';
  const fabric=bare ? skin : vest || cut==='mantlelet' ? linen : color;
  const band=(rows,tint,fold=0)=>loft(rows.map(([t,r])=>{
    const [x,y,z]=shoulder.map((v,i)=>v+(elbow[i]-v)*t);
    return [y,r*w,r*1.04*w,x,z];
  }),tint,small ? 6 : 16,(p,u,v,j,a)=>{
    const wave=small ? 0 : fold*w*Math.cos(a*8+j*.15);
    p[0]+=u*wave;
    p[2]+=v*wave;
    p[1]-=s*u*.038*h*Math.min(1,Math.max(0,1-rows[j][0])*4);
  });
  const short=rolled || vest;
  band([[1.066,.114],[1,.121],[.87,.127],[.66,.146],[.45,.151],[.25,.17],
    [.09,.181],[-.086,.164],[-.235,.106],[-.272,.043]],short ? skin : fabric);
  if (short) {
    band([[.659,.152],[.545,.194],[.39,.207],[.14,.208],
      [-.09,.185],[-.238,.131],[-.301,.048]],fabric,.015);
    band([[.759,.155],[.697,.175],[.598,.192]],vest ? shade(linen,.71) : linen,0);
  }
  return short ? skin : fabric;
}

// Anillos perpendiculares al antebrazo para no dejar un corte en medio del músculo.
export function lowerArm({loft,small},w,elbow,hand,color) {
  const dx=elbow[0]-hand[0],dy=elbow[1]-hand[1],dz=elbow[2]-hand[2];
  const length=Math.hypot(dx,dy,dz);
  const rows=[[.982,.079],[.85,.093],[.55,.121],[.34,.141],[.19,.137],[0,.122]];
  loft(rows.map(([t,r])=>{
    const [x,y,z]=hand.map((v,i)=>elbow[i]+(v-elbow[i])*t);
    return [y,r*w,r*w,x,z];
  }),color,small ? 6 : 16,(p,u,v,i)=>{
    // Rotación desde la vertical. En el codo se conserva el anillo del brazo.
    const [t,r]=rows[i];
    const offset=(u*dx+v*dz)*r*w/length*Math.min(1,t/.34);
    p[0]-=offset*dx/(length+dy);
    p[1]-=offset;
    p[2]-=offset*dz/(length+dy);
  });
}
