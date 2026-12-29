import {
  Uint16BufferAttribute, BoxGeometry, BufferGeometry, Color, CylinderGeometry, Euler, Float32BufferAttribute,
  Matrix4, Quaternion, SphereGeometry, TorusGeometry, Vector3,
} from 'three';
import { sculptBeast, sculptUndead, monsterCrest } from './creatures.js';
import { sculptHead } from './portrait.js';
import { accessory } from './armory.js';
import { sculptOutfit } from './outfit.js';
import { paintModel, paints } from './palette.js';
import { sculptPrimordial } from './primordial.js';

const metal = '#8092a1', black = '#221d24';
const up = new Vector3(0,1,0);


// Una sola malla por miniatura. Los colores por vértice simulan tinta en los
// pliegues y pincel seco en los relieves. La semilla fija evita parpadeos.
function workbench(small) {
  const pos = [], normals = [], colors = [], surfaces = [], indices = [];
  const skinIndices = [], weights = [];
  const joints = [{ name: 'base', parent: null, pivot: [0,0,0] }];
  let current = 0;
  // Los vértices nacen en la pose de reposo y las piezas rígidas siguen a su hueso.
  function joint(name, parent, pivot) {
    current = joints.findIndex((entry) => entry.name === name);
    if (current < 0) {
      current = joints.length;
      joints.push({ name, parent, pivot });
    }
  }
  let seed = 937;
  const rand = () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296);
  const point = new Vector3(), normal = new Vector3(), paint = new Color();
  let fit;
  // Ajusta la prenda y sus adornos juntos antes de calcular la luz y los pesos.
  function tailor(profile, make) {
    fit = profile;
    make();
    fit = null;
  }
  function add(geometry, center, size, color, rotation = [0,0,0]) {
    const index = pos.length / 3;
    if (center) {
      const q = rotation.isQuaternion ? rotation : new Quaternion().setFromEuler(new Euler(...rotation));
      const transform = new Matrix4().compose(new Vector3(...center), q, new Vector3(...size));
      geometry.applyMatrix4(transform);
    }
    if (fit) {
      const vertices = geometry.attributes.position;
      for (let i=0;i<vertices.count;i++) {
        const width = fit(vertices.getY(i));
        vertices.setX(i,vertices.getX(i)*width);
        vertices.setZ(i,vertices.getZ(i)*(1+(width-1)*.65));
      }
      geometry.computeVertexNormals();
    }
    paint.set(color?.tint ?? color);
    for (let i=0; i<geometry.attributes.position.count; i++) {
      point.fromBufferAttribute(geometry.attributes.position,i);
      normal.fromBufferAttribute(geometry.attributes.normal,i);
      if (!Number.isFinite(point.x + point.y + point.z)) throw new Error('Pieza no válida ' + center + ' / ' + size);
      skinIndices.push(current,0,0,0);
      weights.push(1,0,0,0);
      pos.push(point.x,point.y,point.z);
      normals.push(normal.x,normal.y,normal.z);
      const wash = (small ? 1.2 : .79) + normal.y*.28 + rand()*.12;
      const glint = Math.max(0,normal.y-.62)*.095;
      surfaces.push(color?.surface ?? 0);
      colors.push(paint.r*wash+glint,paint.g*wash+glint*.85,paint.b*wash+glint*.65);
    }
    if (geometry.index) for (const i of geometry.index.array) indices.push(index+i);
    else for (let i=index; i<pos.length/3; i++) indices.push(i);
    geometry.dispose();
  }
  // Secciones elípticas de abajo arriba. Compartir los vértices de cada
  // anillo suaviza las transiciones entre mandíbula, pómulos y sienes.
  // El modificador permite tallar pliegues sin añadir mallas al render.
  function loft(rows, color, segments = small ? 7 : 16, shape, open = false) {
    const vertices = [], faces = [];
    for (const [j,[y,rx,rz,x=0,z=0]] of rows.entries()) {
      for (let i=0; i<segments; i++) {
        const a = i * Math.PI * 2 / segments;
        const u = Math.sin(a), v = Math.cos(a);
        const p = [x+rx*u,y,z+rz*v];
        shape?.(p,u,v,j,a);
        vertices.push(...p);
        if (!j) continue;
        const k = (j-1)*segments+i, next=(j-1)*segments+(i+1)%segments;
        faces.push(k,next,k+segments, next,next+segments,k+segments);
      }
    }
    // La tapa tiene su propia normal. Se cose de un extremo al otro
    // para no cruzar los pliegues de los bajos con un abanico de triángulos.
    const bottom = vertices.length/3, top = bottom+segments;
    for (const start of open ? [] : [0,bottom-segments]) {
      for (let i=0;i<segments;i++) {
        const k=(start+(i+Math.floor(segments/4))%segments)*3;
        vertices.push(vertices[k],vertices[k+1],vertices[k+2]);
      }
    }
    let left=0, right=segments-1;
    while (!open && right-left>1) {
      const mid = (right-left)%2 ? left+1 : right-1;
      faces.push(bottom+left,bottom+right,bottom+mid,top+left,top+mid,top+right);
      if (mid===left+1) left++; else right--;
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position',new Float32BufferAttribute(vertices,3));
    geometry.setIndex(faces);
    geometry.computeVertexNormals();
    add(geometry,null,null,color);
  }
  // Anillos perpendiculares al recorrido. Se transporta el eje lateral para
  // que una curva muy cerrada no invierta las caras de dedos o mechones.
  function sweep(path,color,segments=small ? 4 : 8,steps=small ? 1 : 2) {
    const rows=[];
    for (let i=0;i<path.length-1;i++) {
      const a=path[Math.max(0,i-1)], b=path[i], c=path[i+1], d=path[Math.min(i+2,path.length-1)];
      for (let j=0;j<steps;j++) {
        const t=j/steps;
        rows.push(b.map((v,k)=> k>=3 ? v+(c[k]-v)*t :
          v+.5*t*((c[k]-a[k])+t*(2*a[k]-5*v+4*c[k]-d[k]+t*(3*(v-c[k])+d[k]-a[k])))));
      }
    }
    rows.push(path.at(-1));
    const tangent=new Vector3(), last=new Vector3(), side=new Vector3(), depth=new Vector3();
    const q=new Quaternion();
    loft(rows,color,segments,(p,u,v,i,angle)=>{
      const [x,y,z,rx,rz=rx]=rows[i];
      if (angle===0) {
        const a=rows[Math.max(0,i-1)], b=rows[Math.min(rows.length-1,i+1)];
        tangent.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();
        if (!i) side.set(0,Math.abs(tangent.z)>.94 ? 1 : 0,Math.abs(tangent.z)>.94 ? 0 : 1).cross(tangent).normalize();
        else side.applyQuaternion(q.setFromUnitVectors(last,tangent));
        depth.crossVectors(side,tangent);
        last.copy(tangent);
      }
      p[0]=x+side.x*rx*u+depth.x*rz*v;
      p[1]=y+side.y*rx*u+depth.y*rz*v;
      p[2]=z+side.z*rx*u+depth.z*rz*v;
    });
  }
  // Solo la anatomía y la tela flexible comparten pesos entre dos huesos.
  function blend(other,weight,make) {
    const first=pos.length/3;
    make();
    const index=joints.findIndex(j=>j.name===other);
    if (index<0) throw new Error('Articulación desconocida: '+other);
    for(let i=first;i<pos.length/3;i++) {
      const t=Math.max(0,Math.min(1,weight(pos[3*i],pos[3*i+1],pos[3*i+2])));
      const mix=t*t*(3-2*t);
      skinIndices[4*i+1]=index;
      weights[4*i+1]=mix;
      weights[4*i]=1-mix;
    }
  }
  function orb(p, size, color, rot, segments = small ? 5 : 12) {
    // Reservar la teselación fina para las siluetas y simplificar los remaches.
    if (Math.max(...size)<.037) segments=Math.min(segments,6);
    add(new SphereGeometry(1,small ? 4 : segments,small ? 3 : Math.max(3,Math.floor(segments*.67))),p,size,color,rot);
  }
  function block(p,size,color,rot) { add(new BoxGeometry(),p,size,color,rot); }
  function rod(a,b,r,s,color,n = small ? 5 : 9) {
    const start = new Vector3(...a), end = new Vector3(...b);
    const delta = end.clone().sub(start);
    const q = new Quaternion().setFromUnitVectors(up,delta.clone().normalize());
    if (small) n=Math.max(r,s)<.086 ? 3 : 4;
    else if (Math.max(r,s)<.027) n=Math.min(n,5);
    add(new CylinderGeometry(s,r,delta.length(),n),start.lerp(end,.5).toArray(),[1,1,1],color,q);
  }
  function band(y, r, s, height, depth, color) {
    add(new CylinderGeometry(s,r,height,small ? 10 : 36),[0,y,0],[1,1,depth],color);
  }
  function ring(p,r,t,color,rot,segments=24) {
    add(new TorusGeometry(r,t,small ? 3 : 5,small ? 7 : segments),p,[1,1,1],color,rot);
  }
  function facet(a,b,c,color) {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position',new Float32BufferAttribute([...a,...b,...c,...c,...b,...a],3));
    geometry.computeVertexNormals();
    add(geometry,null,null,color);
  }
  // Distribuye el peso de los bajos entre las caderas. La capa acompaña
  // el giro de los hombros arriba y amortigua el movimiento cerca del suelo.
  function drape(h,w,make) {
    const start=pos.length/3;
    make();
    const cape=joints.findIndex(j=>j.name==='cape');
    const left=joints.findIndex(j=>j.name==='hip-1');
    const right=joints.findIndex(j=>j.name==='hip1');
    const clamp=t=>Math.max(0,Math.min(1,t));
    for (let i=start;i<pos.length/3;i++) {
      const x=pos[3*i]/w, y=pos[3*i+1]/h, z=pos[3*i+2]/w;
      // La parte alta queda bajo las correas. El vuelo deja paso al talón
      // de la pierna retrasada, incluso con una capa larga y una zancada amplia.
      if (skinIndices[i*4]===cape) {
        const swing=clamp((1.92-y)/.92);
        skinIndices[i*4]=current;
        skinIndices[i*4+3]=cape;
        weights[i*4]=1-swing;
        weights[i*4+3]=swing;
        continue;
      }
      const hem=clamp((1.46-y)*1.6);
      const hips=hem*.65*clamp((z+.55)*2);
      const side=clamp(.5+x*1.6);
      const fixed=clamp((2.16-y)*.37)*(1-hips);
      skinIndices[i*4+1]=left;
      skinIndices[i*4+2]=right;
      weights[i*4]=1-hips-fixed;
      weights[i*4+1]=hips*(1-side);
      weights[i*4+2]=hips*side;
      weights[i*4+3]=fixed;
    }
  }
  // Orientación de las piezas rígidas que descansan en la espalda.
  function sling([x,y,z],angle,scale,{tilt,flat},make) {
    const start=pos.length;
    make();
    const turn=new Quaternion().setFromEuler(new Euler(tilt,0,-angle));
    if (flat) turn.multiply(new Quaternion().setFromEuler(new Euler(-Math.PI/2,0,0)));
    for (let i=start;i<pos.length;i+=3) {
      point.set(pos[i]-x,pos[i+1]-y,pos[i+2]-z).applyQuaternion(turn).multiplyScalar(scale);
      pos[i]=x+point.x;
      pos[i+1]=y+point.y;
      pos[i+2]=z+point.z;
      normal.fromArray(normals,i).applyQuaternion(turn).toArray(normals,i);
    }
  }
  function finish() {
    const g = new BufferGeometry();
    g.setAttribute('position',new Float32BufferAttribute(pos,3));
    g.setAttribute('normal',new Float32BufferAttribute(normals,3));
    g.setAttribute('color',new Float32BufferAttribute(colors,3));
    g.setAttribute('surface',new Float32BufferAttribute(surfaces,1));
    g.userData.joints = joints;
    g.setAttribute('skinIndex',new Uint16BufferAttribute(skinIndices,4));
    g.setAttribute('skinWeight',new Float32BufferAttribute(weights,4));
    g.setIndex(indices);
    g.computeBoundingSphere();
    return g;
  }
  return { sling, tailor, drape, loft, sweep, blend, joint, facet, orb, block, rod, ring, band, finish, rand, small };
}

export function sculptBase(visual) {
  const tools = workbench(false);
  terrain(tools,paintModel(visual));
  return tools.finish();
}

function terrain({ band, orb, rod, block, rand, small }, m) {
  const rim = paints[m.rim ?? m.trim];
  const stone = paints[m.base];
  if (!small) {
    band(-.115,1.12,1.065,.16,1,black);
    band(-.09,1.122,1.11,.03,1,rim);
    band(-.169,1.124,1.119,.022,1,m.rim ? rim : bronzeColor(m));
    for (let i=0;i<24;i++) {
      const t=i*Math.PI/12, x=Math.sin(t), z=Math.cos(t);
      rod([1.088*x,-.133,1.088*z],[1.119*x,-.133,1.119*z],.014,.011,rim,5);
    }
  }
  band(-.022,1.06,1.025,.075,1,stone);
  if (!small && m.base==='temple') {
    // Mosaico de ocho puntas con orla de teselas.
    band(.019,.968,.968,.014,1,rim);
    band(.029,.94,.94,.012,1,stone);
    for (let i=0;i<32;i++) {
      const t=i*Math.PI/16, x=Math.sin(t), z=Math.cos(t);
      block([.85*x,.036,.85*z],[.142,.012,.09],i%4 ? '#514854' : rim,[0,t,0]);
      if (i%4===0) for (const side of [-1,1]) {
        rod([.72*x,.039,.72*z],[.28*x+side*.12*z,.039,.28*z-side*.12*x],.014,.042,rim,4);
      }
    }
    return;
  }
  if (!small && m.base==='lava') {
    for (let i=0;i<7;i++) {
      let x=0,z=0;
      for (let k=1;k<=5;k++) {
        const t=(i+rand()*.45)*Math.PI*2/7;
        const u=.2*k*Math.sin(t), v=.2*k*Math.cos(t);
        rod([x,.014,z],[u,.014,v],.033,.018,k%2 ? '#ff9429' : '#f04315',4);
        x=u; z=v;
      }
    }
  }
  if (!small && m.base==='moss') {
    for (let i=0; i<10; i++) {
      const t=i*.628, x=.8*Math.sin(t), z=.8*Math.cos(t);
      orb([x,.022,z],[.18,.06,.12],i%2 ? '#68772d' : '#475e21',undefined,6);
      for (let k=-2;k<=2;k++) {
        const tip=[x+.061*k,.14+.13*rand(),z+.17*rand()];
        rod([x,.02,z],tip,.046,0,k%2 ? '#89a332' : '#385827',4);
        if (k===1 && i%2) orb(tip,[.04,.04,.04],'#dba3ee',undefined,5);
      }
    }
    return;
  }
  if (!small && m.base==='snow') {
    for (let i=0; i<6; i++) {
      const t=i*Math.PI/3, x=.81*Math.sin(t), z=.81*Math.cos(t);
      orb([x,.034,z],[.22,.075,.16],'#bed1df',undefined,7);
      for(let k=-1;k<=1;k++) {
        const tip=[x+k*.095,.14+.18*rand(),z+.05];
        rod([x,.02,z],tip,.055,.048,'#68aed6',5);
        rod(tip,[tip[0]+k*.034,tip[1]+.09,tip[2]],.048,0,'#b7eeff',5);
      }
    }
    return;
  }
  const count = small ? 3 : m.base==='lava' ? 23 : 38;
  for (let i=0; i<count; i++) {
    const angle = rand()*6.283, distance = .5+rand()*.45;
    const x = Math.cos(angle)*distance, z = Math.sin(angle)*distance;
    const r = .032+rand()*.075;
    if (!small && m.base==='slate') {
      block([x,.023,z],[r*2,.035+r*.4,r*1.35],i%3 ? stone : '#675f64',[.05,angle,.12]);
      continue;
    }
    const gravel = m.base==='lava' ? '#261c23' : '#82786b';
    orb([x,.014,z],[r,r*.55,r*.85],i%4 ? stone : gravel,undefined,5);
    if (!small && i%10 === 1 && m.base==='sand') {
      for (let k=-2; k<=2; k++) rod([x,.02,z],[x+k*.031,.13+rand()*.12,z+rand()*.07],.022,0,'#b99756',4);
    }
  }
}

export function sculpt(visual, small = false) {
  if (visual.creature === 'primordial') return sculptPrimordial(!small);
  const m = paintModel(visual);
  const tools = workbench(small);
  terrain(tools,m);
  const { joint } = tools;
  if (['wolf','spider','dragon'].includes(m.creature)) return sculptBeast(tools,m);
  if (m.creature === 'skeleton') return sculptUndead(tools,m,accessory);

  const { headY } = m;
  sculptOutfit(tools,m,accessory);
  joint('head','torso',[0,headY-.22*m.headSize,0]);
  sculptHead(tools,m,headY);
  monsterCrest(tools,m,headY);
  return tools.finish();
}

function bronzeColor(m) { return m.trim === 'silver' ? metal : '#a66f37'; }
