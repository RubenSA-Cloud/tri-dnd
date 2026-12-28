import { paints } from './palette.js';
import { steel, hide, cloth, shade } from './finishes.js';

const sides=[-1,1];
const bone='#f6dca3', wood=hide('#743822'), dark=hide('#291826');
const silver=steel('#c8dce2');

// Coordenadas relativas al torso. Los adornos comparten el tinte del metal
// y de las gemas elegidos en el taller, incluso si se intercambian entre clases.
function carving({ loft,rod,small,facet },m) {
  const { w,h }=m;
  const point=([x,y,z])=>[x*w,y*h,z*w];
  const shell=(rows,color,n=8)=>loft(rows.map(([x,y,z,r,d])=>
    [y*h,r*w,d*w,x*w,z*w]),color,small ? 4 : n);
  const bar=(a,b,r,t,color,n=6)=>rod(point(a),point(b),r*w,t*w,color,n);
  // Trazos en relieve. En el tablero basta una cinta del mismo ancho.
  function stroke(a,b,r,color) {
    if (!small) return bar(a,b,r,r,color,5);
    const dx=b[0]-a[0], dy=b[1]-a[1], k=r/Math.hypot(dx,dy);
    const edge=([x,y,z],s)=>point([x+dy*k*s,y-dx*k*s,z]);
    facet(edge(a,-1),edge(a,1),edge(b,1),color);
    facet(edge(a,-1),edge(b,1),edge(b,-1),color);
  }
  return { point, shell, bar, stroke, small, metal:steel(paints[m.trim]), gem:steel(paints[m.gem]) };
}

export function mantleDetail(tools,m) {
  const kind=m.mantle;
  if (kind==='none') return;
  const { shell,bar,stroke,small,metal,gem }=carving(tools,m);
  const dye=m.outfit.shoulders.color;
  for (const s of sides) {
    const plume=(x,y,z,dx,dy,r,color)=>{
      shell([[s*x,y,z,.026,.037],[s*(x+dx*.42),y+dy*.46,z-.05,r,r*.49],
        [s*(x+dx),y+dy,z-.116,.003,.004]],color,6);
      if (!small) stroke([s*x,y,z+.016],[s*(x+dx*.77),y+dy*.76,z-.056],.009,metal);
    };
    if (kind==='tusks' || kind==='horns') {
      const tusk=kind==='tusks';
      shell([[s*.424,2.211,-.025,.138,.143],[s*.557,2.383,-.046,.117,.123],
        [s*.714,2.484,-.073,.092,.084],[s*.795,2.65,-.119,.053,.061],
        [s*(tusk ? .83 : .694),tusk ? 2.757 : 2.951,-.179,.004,.004]],tusk ? bone : steel('#30203f'));
      bar([s*.47,2.287,-.045],[s*.542,2.373,-.054],.145,.136,metal);
      if (!small) {
        bar([s*.662,2.454,-.065],[s*.691,2.484,-.075],.106,.102,tusk ? wood : gem);
        if (!tusk) plume(.59,2.34,-.16,.43,.27,.078,gem);
      }
    } else if (kind==='plumes' && s>0) {
      plume(.448,2.248,.012,.303,.833,.124,bone);
      plume(.489,2.242,.047,.502,.59,.117,shade(dye,1.56));
      plume(.511,2.241,.08,.473,.353,.091,metal);
      if (!small) bar([.49,2.298,.15],[.526,2.347,.182],.086,.072,metal);
    } else if (kind==='branches') {
      const branch=(a,b,r,t)=>bar([s*a[0],a[1],-.151],[s*b[0],b[1],-.154],r,t,wood);
      branch([.354,2.185],[.678,2.58],.09,.051);
      branch([.678,2.58],[.621,2.932],.057,.017);
      branch([.678,2.58],[.956,2.766],.054,.015);
      plume(.932,2.747,-.144,.052,.203,.066,dye);
      if (!small) {
        branch([.796,2.655],[.82,2.863],.033,.007);
        plume(.628,2.886,-.14,-.121,.164,.062,shade(dye,1.44));
        plume(.647,2.626,-.129,-.134,.127,.067,metal);
        bar([s*.68,2.563,-.157],[s*.68,2.563,-.098],.068,.022,gem);
      }
    } else if (kind==='leaves') {
      plume(.382,2.2,-.051,.275,.461,.127,shade(dye,.79));
      plume(.447,2.211,.006,.392,.306,.118,shade(dye,1.27));
      if (!small) plume(.493,2.18,.114,.334,.168,.083,dye);
    } else if (kind==='wings') {
      for(let i=0;i<3;i++) plume(.405+i*.052,2.264-i*.046,.044+i*.018,
        .441+i*.024,.587-i*.129,.094,i===1 ? metal : silver);
    } else if (kind==='guards') {
      shell([[s*.379,2.191,-.012,.094,.22],[s*.465,2.367,-.023,.095,.206],
        [s*.512,2.492,-.06,.044,.183]],dye);
      shell([[s*.501,2.45,-.05,.068,.207],[s*.513,2.502,-.06,.057,.198]],metal);
      if (!small) bar([s*.462,2.361,.17],[s*.462,2.361,.211],.038,.029,metal);
    } else if (kind==='shards') {
      for (let i=0;i<(small ? 2 : 3);i++) {
        const x=.42+i*.092, y=2.279-.062*i;
        shell([[s*(x-.059),y-.113,-.143,.031,.053],[s*x,y+.092,-.132,.086,.092],
          [s*(x+.112+.092*i),y+.49-.064*i,-.12,.004,.004]],i===1 ? metal : gem,5);
      }
    } else if (kind==='stole') {
      const band=(r,d,c)=>shell([[s*.224,1.48,.271+d,.082,.021],[s*.244,1.818,.326+d,r,.03],
        [s*.289,2.091,.337+d,r,.037],[s*.322,2.302,.217+d,r,.037],[s*.318,2.36,-.092+d,r,.051]],c);
      if (!small) band(.101,0,metal);
      band(.081,.019,m.outfit.collar.color);
      if (!small) for (let i=0;i<3;i++) {
        const x=s*(.247+.019*i), y=1.695+i*.165;
        bar([x,y,.367],[x,y,.399],.039,.016,metal,4);
      }
    }
  }
}

export function chestMotif(tools,m) {
  const kind=m.motif;
  if (kind==='none') return;
  const { shell,bar,stroke,small,metal,gem }=carving(tools,m);
  // El broche queda por debajo de un collar o de la cadena del atuendo.
  const lowered=['amulet','beads'].includes(m.necklace) || m.outfit.collar.cut==='chain';
  const y=lowered ? 1.775 : 1.915;
  const scale=lowered ? .81 : 1;
  const cut=m.outfit.chest.cut;
  const front=({ plain:.298, strap:.369, cross:.389, tunic:.394, vest:.329, herald:.398,
    scales:.407, fluted:.354 })[cut];
  const depth=front+(m.armor ? (cut==='plain' ? .074 : .031) : 0);
  const at=(x,t,d=0)=>[x*scale,y+t*scale,depth+.26*(y+t*scale-1.915)-.64*x*x+d];
  // Respaldo del broche: se hunde en el jubón y recibe los trazos finos.
  // El borde acompaña la curvatura del pecho bajo las correas.
  if (!['skull','scrollwork'].includes(kind)) {
    const wide=['eye','blades','sword','arcane'].includes(kind);
    shell([[...at(0,-.183,-.058),.047,.077],
      [...at(0,0,-.072),scale*(wide ? .199 : .152),.09],
      [...at(0,.162,-.06),.063,.078]],shade(m.outfit.chest.color,.54),8);
  }
  const line=(x,a,u,b,r=.021,c=metal,d=.028)=>stroke(at(x,a,d),at(u,b,d),r,c);
  const jewel=(x,t,r,c=gem,d=.036)=>bar(at(x,t,d-.053),at(x,t,d+.046),r,r*.48,c,6);
  if (kind==='skull') {
    shell([[...at(0,-.157),.073,.086],[...at(0,-.015),.139,.091],
      [...at(0,.098),.162,.097],[...at(0,.163),.092,.047]],bone);
    for(const s of sides) {
      jewel(s*.067,.032,.048,dark,.061);
      if (!small) bar(at(s*.119,-.012,.024),at(s*.164,-.183,.061),.039,.003,bone);
    }
    if (!small) jewel(0,-.074,.023,dark,.062);
    return;
  }
  if (kind==='blossom' || kind==='rays') {
    const flower=kind==='blossom', n=small ? 6 : 10;
    for (let i=0;i<n;i++) {
      const a=i*Math.PI*2/n, r=flower ? .149 : i%2 ? .152 : .211;
      line(0,0,r*Math.sin(a),r*Math.cos(a),flower ? .044 : .018,flower ? bone : metal);
    }
    jewel(0,0,.088,flower ? metal : gem,.061);
    return;
  }
  if (kind==='prism' || kind==='leaf' || kind==='arcane') {
    const leaf=kind==='leaf', r=leaf ? .139 : .114;
    shell([[...at(0,-.201),.005,.014],[...at(leaf ? .036 : 0,.012),r,.083],
      [...at(leaf ? .114 : 0,.206),.004,.008]],leaf ? shade(m.outfit.shoulders.color,1.67) : gem,5);
    if (leaf) line(-.061,-.224,.1,.156,.016,metal,.078);
    for(const s of sides) {
      if (leaf) {
        line(.022,-.03,s*.089+.023,.05,.016,metal,.068);
      } else {
        line(0,-.204,s*.151,0);
        line(s*.151,0,0,.203);
        if (kind==='arcane') {
          line(0,.12,s*.292,.193,.018,metal,.017);
          line(s*.292,.193,s*.186,-.087,.018,metal,.017);
          if (!small) jewel(s*.187,-.089,.046);
        }
      }
    }
    return;
  }
  for(const s of sides) {
    if (kind==='eye') {
      line(0,.115,s*.196,0);
      line(s*.196,0,0,-.103);
      line(s*.112,.063,s*.151,.175);
    } else if (kind==='sword') {
      line(0,.061,s*.247,.137,.033);
      line(0,-.012,s*.188,.049);
      if (!small) line(0,-.088,s*.11,-.041,.014);
    } else if (kind==='blades') {
      line(s*.139,.161,-s*.145,-.169,.031,silver);
      line(s*.009,.161,s*.146,.028,.022,metal,.058);
      if (!small) jewel(s*.139,.161,.033,metal,.058);
    } else if (kind==='scrollwork') {
      line(0,0,s*.269,.175,.023);
      line(0,-.123,s*.238,.021,.017);
      if (!small) {
        line(s*.269,.175,s*.171,.188,.014);
        line(s*.171,.188,s*.146,.127,.013);
        line(s*.238,.021,s*.184,-.093,.015);
      }
    } else if (kind==='knot') {
      line(0,.115,s*.128,0,.027);
      line(s*.128,0,0,-.121,.027);
      line(s*.087,.05,-s*.092,-.049,.016);
    }
  }
  if (kind==='eye') {
    jewel(0,0,.098,gem,.047);
    line(0,-.06,0,.06,.021,dark,.108);
  } else if (kind==='sword') {
    line(0,-.192,0,.194,.028,silver,.068);
    jewel(0,.057,.042,gem,.079);
  } else if (kind==='scrollwork') jewel(0,0,.058,gem,.052);
}

// El mástil asoma por el lado opuesto al carcaj. La caja de resonancia se
// separa de la espalda cuando hay mochila o un arma larga a la espalda.
function lute(m,parts) {
  const { shell,bar,stroke,small,metal }=parts;
  const back=m.pack!=='natural' ? -.982 : m.outfit.cloak.cut==='none' ? -.483 : -.711;
  const axis=t=>[-.198-.612*t,1.52+1.559*t,back+.253*t];
  bar([-.244,2.008,-.199],axis(.28),.062,.081,wood);
  shell([[-.037,1.192,back-.032,.065,.037],[-.111,1.271,back-.029,.247,.111],
    [-.213,1.536,back,.308,.162],[-.322,1.819,back+.054,.217,.117],
    [-.419,2.054,back+.079,.076,.067]],wood,12);
  bar(axis(.29),axis(.91),.078,.058,wood);
  bar(axis(.86),axis(1.026),.089,.066,metal);
  for(const s of sides) {
    const [x,y,z]=axis(.96);
    bar([x,y,z],[x+s*.141,y+s*.044,z],.024,.039,wood,5);
  }
  if (small) return;
  shell([[-.077,1.216,back-.097,.037,.019],[-.102,1.316,back-.131,.213,.023],
    [-.211,1.539,back-.162,.282,.024],[-.319,1.804,back-.118,.196,.03],
    [-.409,2.015,back+.005,.066,.029]],cloth('#dd9349'),14);
  bar([-.258,1.679,back-.141],[-.258,1.679,back-.203],.108,.102,metal,12);
  bar([-.258,1.679,back-.199],[-.258,1.679,back-.209],.084,.082,dark,12);
  bar([-.223,1.347,back-.148],[-.058,1.424,back-.166],.024,.025,dark);
  for(let i=0;i<5;i++) {
    const [x,y,z]=axis(.484+.087*i);
    bar([x-.073,y-.029,z],[x+.073,y+.029,z],.011,.011,bone);
  }
  for(const dx of [-.032,0,.032]) {
    const mid=[-.255+dx,1.68,back-.214];
    stroke([-.144+dx,1.38,back-.183],mid,.005,bone);
    stroke(mid,[-.76+dx,2.992,back+.168],.005,bone);
  }
}

export function classMemento(tools,m) {
  const kind=m.memento;
  if (kind==='none') return;
  const parts=carving(tools,m);
  const { shell,bar,stroke,small,metal,gem }=parts;
  if (kind==='lute') return lute(m,parts);
  const origin=[0,1.466,.35], pin=[0,1.325,.451];
  bar(origin,pin,.039,.037,wood);
  if (kind==='scrolls' || kind==='pipes') {
    const pipes=kind==='pipes', n=pipes ? (small ? 4 : 7) : 2;
    for(let i=0;i<n;i++) {
      const t=i/(n-1), x=(t-.5)*(pipes ? .264 : .164);
      const point=y=>[x+(y-1.26)*.183,y,.476-(y-1.26)*.19];
      const r=pipes ? .022 : .074;
      const top=pipes ? 1.409 : 1.457-.061*t;
      bar(point(1.018+.104*t),point(top),r,r,pipes ? cloth('#d39246') : bone,8);
      if (!small) {
        bar(point(top),point(top+.005),r*.64,r*.62,dark);
        bar(point(1.286),point(1.341),r+.006,r+.006,metal,8);
      }
    }
    bar([-.159,1.216,.535],[.138,1.171,.535],.027,.027,wood);
  } else if (kind==='fangs') {
    for (const i of [-1,0,1]) {
      const x=i*.094;
      const y=1.316+.053*Math.abs(i);
      if (i) bar(pin,[x,y,.452],.02,.022,wood);
      shell([[x*1.41,y-.278,.534,.004,.004],[x*1.23,y-.129,.523,.05,.043],[x,y,.464,.052,.059]],bone,6);
      if (!small) bar([x,y,.464],[x,y-.048,.48],.059,.063,metal);
    }
  } else if (kind==='picks') {
    for(const i of [-1,0,1]) {
      const tip=[i*.116,1.036+.06*Math.abs(i),.524];
      bar(pin,tip,.021,.014,silver,4);
      bar(tip,[tip[0]+.043,tip[1]-.041,.526],.016,.009,metal,4);
      if (!small) bar(pin,[i*.059,1.218,.487],.032,.028,wood);
    }
    if (!small) tools.ring(parts.point([0,1.364,.468]),.067*m.w,.016*m.w,metal,undefined,10);
  } else if (kind==='ribbons' || kind==='seal') {
    const seal=kind==='seal';
    for (const s of sides) {
      const x=s*(seal ? .077 : .18), y=seal ? 1.032 : .719+s*.114;
      shell([[x,y,.531,.031,.009],[x*.86,y+.073,.523,.066,.019],[s*.036,1.405,.421,.058,.032]],
        seal ? cloth('#efd5a2') : m.outfit.belt.color);
      if (!small) stroke([x,y+.063,.548],[s*.041,1.338,.467],.011,metal);
    }
    bar(pin,[0,1.331,.537],.111,.083,seal ? cloth('#b5332c') : metal,8);
    if (!small) bar([0,1.331,.535],[0,1.331,.554],.051,.023,seal ? metal : gem,5);
  } else {
    shell([[0,1.016,.546,.003,.004],[0,1.224,.487,.117,.07],[0,1.369,.45,.049,.043]],
      kind==='rune' ? dark : gem,5);
    for(const s of sides) {
      stroke([0,1.021,.546],[s*.12,1.226,.491],.017,metal);
      if (kind==='rune') stroke([0,1.177,.558],[s*.065,1.267,.531],.017,gem);
    }
    if (kind==='rune') stroke([0,1.096,.558],[0,1.299,.555],.016,gem);
  }
}
