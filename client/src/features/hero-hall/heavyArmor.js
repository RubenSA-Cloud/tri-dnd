import { shade, steel } from './finishes.js';
import { paints } from './palette.js';

const sides=[-1,1];
const bevel=steel('#dde7ed');
const recess=steel('#263449');

// Las láminas inferiores se deslizan bajo la copa. El borde exterior de
// las placas sube hacia atrás, mientras que las bandas caen sobre el brazo.
export function pauldron({loft,rod,small},m,s) {
  const {w,h,outfit,armorStyle}=m;
  const full=armorStyle==='fullSuit';
  const base=outfit.shoulders.color, trim=steel(paints[m.trim]);
  const point=(x,y,z)=>[x*s*w,y*h,z*w];
  const n=small ? 7 : 20;
  const layer=(rows,color,rise,open=false)=>loft(
    rows.map(([y,x,r,d])=>[y*h,r*w,d*w,x*s*w,0]),color,n,(p,u,v)=>{
      const outer=Math.max(0,s*u);
      const flare=rise*outer**3*(1-.38*v);
      p[1]+=h*(flare-.092*s*u-.052*Math.max(0,v)**6);
      p[0]+=s*w*flare*.21;
    },open);
  for (let i=small ? 1 : 0;i<2;i++) {
    const y=1.902+i*.131, x=.59-i*.02, r=.212+.048*i;
    layer([[y,x,r,r+.018],[y+.062,x,r+.003,r+.026],[y+.214,x-.041,r-.075,r-.038]],
      shade(base,.35+.28*i),0);
    layer([[y-.008,x,r+.006,r+.025],[y+.026,x,r+.012,r+.034]],i ? trim : bevel,0,true);
  }
  const flare=full ? .267 : .074;
  const r=full ? .337 : .298;
  layer([[2.157,.531,r,.334],[2.242,.527,r-.018,.329],
    [2.364,.504,.223,.247],[2.434,.463,.086,.117]],base,flare);
  layer([[2.136,.531,r+.005,.341],[2.172,.531,r+.01,.348],
    [2.198,.531,r+.002,.339]],trim,flare,true);
  if (small) return;
  layer([[2.2,.531,r,.337],[2.225,.531,r-.003,.341]],recess,flare,true);
  for (let i=-2;i<=2;i++) {
    const a=i*.49, u=Math.sin(a), v=Math.cos(a);
    const y=2.158+flare*Math.max(0,u)**3*(1-.38*v)-.092*u-.052*v**6;
    const x=.531+(r+.013)*u;
    rod(point(x,y,.334*v),point(x+.021*u,y,.369*v),.022*w,.014*w,bevel,5);
  }
  if (!full) return;
  // Nervios en abanico con el filo de cada aleta visible desde atrás.
  for (let i=-1;i<=1;i++) {
    const z=.167*i-.024, tip=2.661-.136*i*i;
    const fin=(size,offset,color)=>loft([
      [2.329,.126,.066,.583,z],[2.437,.121,.055,.677,z-.012],
      [tip-.083,.064,.033,.792,z-.035],[tip,.004,.006,.871,z-.061],
    ].map(([y,r,d,x,t])=>[y*h,r*w*size,d*w*size,(x+offset)*s*w,t*w]),color,6);
    fin(1,0,trim);
    fin(.74,.04,shade(base,.51));
  }
}

// La gola baja delante del mentón. Las aristas del peto y del espaldar
// siguen la misma curva para que puedan verse al girar la miniatura.
export function breastplate({loft,sweep,small},m) {
  const {h,w,outfit}=m;
  const base=outfit.chest.color, trim=steel(paints[m.trim]);
  const arch=(rows,color,open=false)=>loft(rows.map(([y,r,d])=>[y*h,r*w,d*w]),
    color,small ? 8 : 24,(p,u,v)=>{p[1]-=h*(.122*Math.abs(v)**4+.041*v);},open);
  arch([[2.241,.504,.392],[2.31,.501,.369],[2.402,.366,.323],[2.457,.267,.266]],shade(base,.42));
  arch([[2.236,.51,.405],[2.274,.515,.402],[2.291,.512,.387]],trim,true);
  arch([[2.385,.399,.348],[2.44,.324,.317],[2.486,.241,.255]],base);
  if (!small) arch([[2.454,.302,.303],[2.475,.269,.28]],trim,true);
  const relief=(s,z,k,tint)=>sweep([
    [.018,1.825+k,.325,.01],[.15,1.914+k,.345,.033],
    [.284,2.025+k,.313,.039],[.421,2.186+k,.211,.009],
  ].map(([x,y,d,r])=>[x*s*w,y*h,d*z*w,r*w,r*.58*w]),tint,small ? 4 : 7,small ? 1 : 2);
  for (const s of sides) {
    relief(s,1,0,trim);
    if (!small) {
      relief(s,1,.062,bevel);
      if (outfit.cloak.cut==='none') relief(s,-1,.012,trim);
    }
  }
  if (m.motif!=='none' || m.necklace!=='natural' || outfit.collar.cut==='chain') return;
  const inset=(r,z,c)=>loft([
    [(2.093-r*1.68)*h,.003,.003,0,(z-.025)*w],[2.093*h,r*w,r*.39*w,0,z*w],
    [(2.093+r*1.53)*h,.004,.004,0,(z-.039)*w],
  ],c,4);
  inset(.133,.407,trim);
  inset(.097,.439,recess);
  inset(.068,.467,steel(paints[m.gem]));
}

export function tassets({loft,small,joint},m) {
  const {h,w,outfit}=m;
  const trim=steel(paints[m.trim]);
  for (const s of sides) {
    joint('hip'+s);
    for (let i=small ? 1 : 0;i<2;i++) {
      const y=1.014+.165*i, x=.296-.037*i;
      const panel=(rows,tint,open=false)=>loft(rows.map(([dy,r,d])=>[(y+dy)*h,r*w,.088*w,(x-dy*.27)*s*w,d*w]),
        tint,small ? 5 : 12,(p,u,v)=>{p[1]+=h*(.056*u*u+.029*s*u);p[2]-=.088*w*s*u;},open);
      panel([[0,.155,.331],[.11,.181,.315],[.267,.137,.242]],shade(outfit.chest.color,.56+.33*i));
      panel([[0,.16,.339],[.033,.17,.338]],trim,true);
    }
  }
  joint('torso');
}
