import { Color, Vector4 } from 'three';
import { paints } from './palette.js';

// Las marcas se pintan sobre la piel en coordenadas del cráneo, sin añadir
// calcomanías flotantes ni una textura o programa por combinación de rasgos.
export function faceUniforms() {
  return {
    portraitFrame:{ value:new Vector4() }, markings:{ value:new Vector4() },
    pigment:{ value:new Color() },
  };
}

export function updateFace(uniforms,m) {
  const freckles = m.freckles==='natural' ?
    (['elf','half-elf','halfling'].includes(m.race) ? 1 : 0) : ['off','light','dense'].indexOf(m.freckles);
  uniforms.portraitFrame.value.set(m.headY,m.faceScale,m.race==='dragonborn' ? .054 : 0,
    m.age==='elder' ? 2 : m.age==='mature' ? 1 : 0);
  uniforms.markings.value.set(['natural','stripe','claws','eyes','sun'].indexOf(m.warpaint),
    ['natural','brow','cheek','claw'].indexOf(m.scar),['natural','rune','moon','stars'].indexOf(m.tattoo),freckles);
  uniforms.pigment.value.set(paints[m.ink]);
}

export const paintFunctions = `
  uniform vec4 portraitFrame;
  uniform vec4 markings;
  uniform vec3 pigment;

  float stroke(vec2 p, vec2 a, vec2 b, float r, float aa) {
    vec2 d=b-a;
    vec2 q=p-a-d*clamp(dot(p-a,d)/dot(d,d),0.0,1.0);
    return 1.0-smoothstep(r-aa,r+aa,length(q));
  }
  float disc(vec2 p, float r,float aa) {
    return 1.0-smoothstep(r-aa,r+aa,length(p));
  }

  vec3 decorateFace(vec3 base, vec3 point, float aa) {
    vec2 p=point.xy;
    p.y-=portraitFrame.z;
    vec2 side=vec2(abs(p.x),p.y);
    // Veladuras sobre los pómulos y las cuencas, en coordenadas del cráneo.
    float blush=disc((side-vec2(.158,-.085))*vec2(.65,1.0),.053,.052);
    float socket=disc((side-vec2(.123,.025))*vec2(.58,1.0),.045,.044);
    base*=mix(vec3(1.),vec3(1.09,.83,.8),blush)*(1.-.26*socket);
    float band=0.0;
    if (markings.x==1.0) {
      band=stroke(p,vec2(-.21,.246),vec2(.218,-.244),.047,aa);
      band+=stroke(p,vec2(-.246,.181),vec2(.155,-.266),.010,aa);
    } else if (markings.x==2.0) {
      for (int i=0;i<3;i++) {
        float x=.091+.047*float(i);
        band+=stroke(side,vec2(x,-.049),vec2(x+.048,-.155+.025*float(i)),.013,aa);
      }
    } else if (markings.x==3.0) {
      band=1.0-smoothstep(.058-aa,.058+aa,abs(p.y-.047*side.x));
      band+=stroke(side,vec2(.147,-.046),vec2(.216,-.151),.021,aa);
    } else if (markings.x==4.0) {
      vec2 q=p-vec2(0,.134);
      band=disc(q,.038,aa)+stroke(p,vec2(0,.19),vec2(0,.292),.013,aa);
      band+=stroke(side,vec2(.054,.127),vec2(.106,.152),.011,aa);
      band+=stroke(side,vec2(.037,.177),vec2(.077,.229),.01,aa);
      band+=stroke(p,vec2(0,-.222),vec2(0,-.31),.019,aa);
    }
    base=mix(base,pigment,.92*min(1.0,band));
    #ifdef PAINTED_DETAIL
      if (markings.w>0.0 && side.y<-.028 && side.y>-.125 && side.x<.212) {
        vec2 g=p*vec2(33.0,40.0);
        vec2 seed=fract(sin(mat2(84.1,13.7,43.6,72.0)*floor(g))*1728.6);
        float dotSize=disc((fract(g)-.23-.54*seed)*.028,.004+.003*seed.y,aa);
        base*=1.0-.54*dotSize*step(seed.x,.32*markings.w);
      }
      if (portraitFrame.w>0.0) {
        float crease=stroke(side,vec2(.08,-.043),vec2(.174,-.052),.004,aa);
        crease+=stroke(side,vec2(.187,-.019),vec2(.223,-.043),.004,aa);
        crease+=stroke(side,vec2(.009,.139),vec2(.129,.155),.003,aa);
        if (portraitFrame.w>1.0) {
          crease+=stroke(side,vec2(.078,-.103),vec2(.119,-.196),.006,aa);
          crease+=stroke(side,vec2(.017,.168),vec2(.11,.18),.004,aa);
        }
        base*=1.0-.21*portraitFrame.w*min(crease,1.0);
      }
    #endif
    float scar=0.0;
    if (markings.y==1.0) {
      scar=stroke(p,vec2(-.177,.179),vec2(-.081,-.139),.011,aa);
      scar+=stroke(p,vec2(-.178,.097),vec2(-.128,.117),.006,aa);
    } else if (markings.y==2.0) {
      scar=stroke(p,vec2(-.228,-.052),vec2(-.115,-.178),.013,aa);
      scar+=stroke(p,vec2(-.196,-.125),vec2(-.157,-.089),.006,aa);
    } else if (markings.y==3.0) {
      for(int i=0;i<3;i++){
        float x=-.219+.042*float(i);
        scar+=stroke(p,vec2(x,.115),vec2(x+.055,-.119),.008,aa);
      }
    }
    base=mix(base,vec3(.69,.236,.152)+base*.26,min(1.0,scar)*.84);
    vec2 q=p-vec2(.155,-.099);
    float tattoo=0.0;
    if(markings.z==1.0) {
      tattoo=stroke(q,vec2(-.012,-.074),vec2(.016,.052),.008,aa);
      tattoo+=stroke(q,vec2(.016,.052),vec2(.046,.016),.008,aa);
      tattoo+=stroke(q,vec2(-.039,.021),vec2(.018,-.015),.008,aa);
    } else if(markings.z==2.0) {
      tattoo=disc(q,.046,aa)*(1.0-disc(q-vec2(-.019,.015),.037,aa));
    } else if(markings.z==3.0) {
      vec2 a=vec2(-.047,.031), b=vec2(.046,.015), c=vec2(.012,-.055);
      tattoo=disc(q-a,.014,aa)+disc(q-b,.014,aa)+disc(q-c,.012,aa);
      tattoo+=stroke(q,a,b,.005,aa)+stroke(q,b,c,.005,aa);
    }
    vec3 dye=dot(base,vec3(.3,.55,.15))<.082 ? vec3(.96,.64,.27) : vec3(.012,.023,.043);
    return mix(base,dye,min(1.0,tattoo)*.93);
  }
`;
