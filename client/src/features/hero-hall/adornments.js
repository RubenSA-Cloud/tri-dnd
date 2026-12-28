import { paints } from './palette.js';
import { steel, hide, shade } from './finishes.js';

const sides=[-1,1];
const leather=hide('#673825');
const seam=hide('#38212a');

export function headOrnaments(tools,m,{ ball,line,form,p,scale,covered,dragon }) {
  const metal=steel(paints[m.trim]), stone=steel(paints[m.gem]);
  const { small }=tools;
  if (m.patch!=='natural') {
    // La izquierda del personaje se ve a la derecha del observador.
    const s=m.patch==='left' ? 1 : -1;
    const eye=dragon ? .062 : .008;
    const angle=[0,s*.38,s*.14];
    ball(s*.129,eye,.293,.105,.086,.041,seam,angle,small ? 5 : 10);
    line([s*.162,eye+.018,.29],[s*.282,eye+.049,.114],.017,.014,seam,5);
    line([s*.094,eye+.048,.311],[-.067*s,eye+.139,.304],.016,.014,seam,5);
    if (!small) {
      line([-.067*s,eye+.139,.304],[-.188*s,eye+.181,.225],.014,.011,seam);
      ball(s*.135,eye,.327,.072,.054,.013,leather,angle,8);
      ball(s*.178,eye+.019,.321,.016,.016,.01,metal,undefined,6);
      if (!covered) {
        line([s*.282,eye+.049,.114],[s*.281,.073,-.098],.014,.014,seam);
        line([s*.281,.073,-.098],[s*.165,.119,-.237],.014,.012,seam);
      }
    }
  }
  if (covered) return;

  if (m.earrings!=='natural' && m.earrings!=='off') for (const s of sides) {
    const x=(dragon ? .315 : .293)*s, y=dragon ? -.066 : -.09, z=dragon ? .016 : .035;
    if (small || m.earrings==='stud') {
      ball(x,y,z,.041,.046,.039,metal,undefined,6);
      if (!small) ball(x,y,z+.031,.027,.028,.022,stone,undefined,6);
    } else {
      ball(x,y,z,.028,.024,.024,metal,undefined,6);
      if (m.earrings==='ring') {
        tools.ring(p(x,y-.054,z),.058*scale,.012*scale,metal,[0,s*.49,0],12);
      } else {
        const end=x+s*.018;
        line([x,y,z],[end,y-.077,z+.013],.009,.008,metal,5);
        form([[y-.18,.004,.006,end,z+.021],[y-.14,.036,.034,end,z+.021],
          [y-.079,.011,.014,end,z+.011]],stone,6);
        ball(end,y-.074,z+.012,.018,.019,.016,metal,undefined,5);
      }
    }
  }
  if (m.crown==='natural') return;
  const royal=m.crown==='royal', leaves=m.crown==='laurel';
  const bare=dragon || m.hair==='bald';
  const full=!bare && ['curls','bob','swept'].includes(m.hair);
  const rx=bare ? .285 : full ? .388 : .337, rz=bare ? .298 : full ? .382 : .345;
  const y=dragon ? .213 : .174;
  const n=small ? 12 : 32;
  // El interior se repliega hacia la frente para dejar libre la coronilla.
  form([[y,rx,rz],[y+.061,rx+.012,rz+.009],[y+.061,rx-.017,rz-.019],
    [y-.001,rx-.019,rz-.022]],metal,n,(q,u,v,j,a)=>{
    const tip = royal && (j===1 || j===2) ? .142*Math.pow(.5+.5*Math.cos(a*6),3) : 0;
    q[1]+=scale*(tip-.056*Math.abs(u)+.015*v);
    q[0]+=scale*u*tip*.34;
    q[2]+=scale*v*tip*.34;
  });
  const zz=rz+.019, cy=y+(royal ? .083 : .037);
  ball(0,cy,zz,.061,.084,.028,metal,undefined,small ? 5 : 8);
  if (!small) {
    form([[cy-.063,.002,.003,0,zz+.027],[cy,.043,.027,0,zz+.027],[cy+.064,.002,.003,0,zz+.027]],stone,5);
    for(const s of sides) for(let j=1;j<=4;j++) {
      const t=j*.283, x=s*rx*Math.sin(t), z=rz*Math.cos(t);
      const h=y+.031-.044*Math.sin(t);
      if (leaves) {
        ball(x,h+.056,z,.043,.104,.029,metal,[0,s*t,-s*.67],6);
        line([x,h+.019,z+.024],[x+s*.051,h+.114,z],.007,.003,shade(metal,.56),4);
      } else ball(x,h,z,.024,.027,.026,j%2 ? metal : stone,undefined,5);
    }
  }
}

export function necklace({ rod,orb,small },m) {
  if (m.necklace==='natural') return;
  const { w,h }=m, metal=steel(paints[m.trim]), stone=steel(paints[m.gem]);
  const short=m.necklace==='torc', beads=m.necklace==='beads';
  const point=(x,y,z)=>[x*w,y*h,z*w];
  const front=short ? .388 : .46, center=short ? 2.238 : 2.019;
  for (const s of sides) {
    const link=t=>point(s*.329*t,center+(2.342-center)*Math.pow(t,1.42),front-.232*t*t);
    const count=small ? 2 : beads ? 7 : 5;
    for(let i=0;i<count;i++) {
      const a=link(i/count), b=link((i+1)/count);
      const r=short ? .027 : .013;
      rod(a,b,r*w,r*w,metal,small ? 3 : 5);
      if (beads && !small) orb(b,[.036*w,.041*h,.038*w],i%2 ? metal : stone,undefined,5);
    }
  }
  const r=short ? .051 : .109;
  rod(point(0,center,front-.019),point(0,center,front+.03),r*w,.88*r*w,metal,6);
  rod(point(0,center,front+.025),point(0,center,front+.083),r*.69*w,.02*w,stone,5);
}

// Los accesorios del cinturón se ajustan junto con la cintura, antes de
// aplicar el esqueleto. El libro ocupa una de las dos sujeciones.
export function beltExtras({ loft,rod,block,small },m) {
  if (m.pouches==='natural') return;
  const { w,h }=m, metal=steel(paints[m.trim]);
  const book=m.book==='show' && m.canShowBook!==false;
  const bookSide=m.secondary==='shield' ? -1 : 1;
  for (const s of sides) {
    if (book && s===bookSide) continue;
    const x=s*.291*w;
    const point=(dx,y,z)=>[x+dx*w,y*h,z*w];
    if (!small) {
      block(point(0,1.446,.269),[.112*w,.196*h,.117*w],leather);
      rod(point(0,1.491,.31),point(0,1.491,.342),.029*w,.025*w,metal,5);
    }
    const bag=m.pouches==='purse' || (m.pouches==='mixed' && s>0 && !book);
    if (bag) {
      loft([[1.098*h,.093*w,.069*w,x,.344*w],[1.167*h,.144*w,.112*w,x,.336*w],
        [1.341*h,.135*w,.113*w,x,.321*w],[1.432*h,.079*w,.091*w,x,.308*w]],leather,small ? 5 : 10);
      if (!small) {
        loft([[1.237*h,.039*w,.019*w,x,.447*w],[1.279*h,.135*w,.037*w,x,.426*w],
          [1.398*h,.147*w,.086*w,x,.373*w],[1.439*h,.105*w,.088*w,x,.317*w]],shade(leather,.58),9);
        rod(point(0,1.286,.445),point(0,1.286,.493),.045*w,.031*w,metal,6);
      }
    } else {
      for (const i of (small ? [0] : [-1,1])) {
        const dx=.074*i, z=(.393-.042*s*i)*w;
        const tint=steel(s*i<0 ? '#3ad5ca' : '#e52956');
        const size=small ? .1 : .071;
        loft([[1.136*h,.039*w,.043*w,x+dx*w,z],[1.218*h,size*w,size*w,x+dx*w,z],
          [1.319*h,.041*w,.041*w,x+dx*w,z],[1.416*h,.036*w,.036*w,x+dx*w,z]],tint,small ? 4 : 8);
        if (!small) {
          const axis=y=>[x+dx*w,y*h,z];
          rod(axis(1.348),axis(1.386),.052*w,.053*w,metal,7);
          rod(axis(1.386),axis(1.432),.039*w,.044*w,leather,6);
          rod([x+dx*w,1.359*h,z],point(0,1.418,.284),.024,.028,seam,5);
          rod([x+(dx-.024)*w,1.215*h,z+.069*w],[x+(dx-.022)*w,1.274*h,z+.054*w],.009,.004,'#dcfbff',4);
        }
      }
    }
  }
}

export function backpack({ loft,block,rod,small },m) {
  if (m.pack==='natural') return;
  const { w,h }=m, metal=steel(paints[m.trim]);
  const roll=m.pack==='expedition', compact=m.pack==='satchel';
  const width=compact ? .262 : .355;
  const back=m.outfit.cloak.cut==='none' ? -.459 : -.606;
  const y=compact ? 1.71 : 1.85;
  const depth=compact ? .147 : .202;
  const point=(a,b,c)=>[a*w,(y+b)*h,(back+c)*w];
  const shell=(rows,color)=>loft(rows.map(([b,r,d,c=0])=>
    [(y+b)*h,r*w,d*w,0,(back+c)*w]),color,small ? 5 : 12);
  const height=compact ? .249 : .354;
  shell([[-height,width*.82,depth*.69],[-height+.068,width,depth],
    [height-.066,width,depth],[height,width*.79,depth*.69]],leather);
  shell([[.013,width*.78,.031,-depth],[.114,width+.014,depth+.019],[height+.022,width*.846,depth*.89]],shade(leather,.68));
  if (!small && !compact) {
    shell([[-.308,.179,.064,-depth],[-.261,.235,.093,-depth],
      [-.096,.228,.088,-depth],[-.061,.181,.036,-depth]],shade(leather,1.33));
    block(point(0,-.139,-depth-.089),[.068*w,.087*h,.029*w],metal);
  }
  for(const s of sides) {
    const x=s*width*.61;
    if (!small) {
      const strap=[point(x,-.203,-depth*.88),point(x,.091,-depth*1.03),point(x,height+.043,-depth*.77),
        [s*.308*w,2.316*h,-.169*w],[s*.322*w,2.335*h,.142*w],[s*.375*w,2.175*h,.19*w]];
      for(let i=1;i<strap.length;i++) rod(strap[i-1],strap[i],.034*w,.034*w,seam,5);
      block(point(x,.035,-depth-.022),[.093*w,.099*h,.021*w],metal);
      block(point(x,.035,-depth-.034),[.055*w,.062*h,.012*w],leather);
      if (!compact) {
        const side=b=>point(.346*s,b,.018);
        rod(side(-.287),side(.032),.084*w,.103*w,leather,7);
        rod(side(.005),side(.049),.108*w,.093*w,metal,7);
      }
    }
  }
  if (roll) {
    const axis=a=>point(a,height+.132,-.023);
    rod(axis(-.471),axis(.471),.138*w,.138*w,m.dye,small ? 6 : 12);
    if (!small) for(const s of sides) {
      rod(axis(.173*s),axis(.251*s),.153*w,.153*w,seam,10);
      rod(axis(.47*s),axis(.483*s),.087*w,.088*w,shade(m.dye,.53),9);
      rod(axis(.48*s),axis(.492*s),.042*w,.041*w,m.dye,8);
    }
  }
}
