import { Color } from 'three';
import { faceUniforms, paintFunctions } from './facePaint.js';

// El acabado viaja con el pigmento, incluso al oscurecer pliegues.
// Dos piezas con el mismo tinte pueden reflejar la luz de forma distinta.
const swatch = surface => tint => ({ tint, surface });
export const cloth = swatch(1);
export const hide = swatch(2);
export const steel = swatch(3);
export const mail = swatch(4);
export const faceSkin = swatch(5);
export function shade(color,k) {
  const tint = new Color(color.tint ?? color).multiplyScalar(k);
  return color.surface ? { tint, surface:color.surface } : tint;
}

// Una sola pasada para toda la figura. Las coordenadas de reposo mantienen
// el tejido y los eslabones pegados al modelo al caminar y al atacar.
export function miniatureFinish(detailed, face=faceUniforms()) {
  return shader => {
    Object.assign(shader.uniforms,face);
    const varyings = 'varying vec3 modelPoint; varying float coating;\n';
    shader.vertexShader = 'attribute float surface;\n'+varyings+shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nmodelPoint = position; coating = surface;'
    );
    shader.fragmentShader = varyings + paintFunctions + shader.fragmentShader
      .replace('#include <color_fragment>', `
        #include <color_fragment>
        bool textile = coating > 0.5 && coating < 1.5;
        bool leather = coating > 1.5 && coating < 2.5;
        bool metal = coating > 2.5 && coating < 4.5;
        vec3 localFace = (modelPoint-vec3(0.0,portraitFrame.x,.019))/max(.1,portraitFrame.y);
        float aaFace = clamp(.55*fwidth(localFace.y),.001,.013);
        if (coating > 4.5 && localFace.z > .09) {
          diffuseColor.rgb = decorateFace(diffuseColor.rgb,localFace,aaFace);
        }
        float link = 0.0;
        #ifdef PAINTED_DETAIL
          vec3 grain = fract(floor(modelPoint * 132.0) * vec3(0.1031,0.1030,0.0973));
          grain += dot(grain,grain.yzx + 33.33);
          float speck = fract((grain.x + grain.y) * grain.z) - 0.5;
          float weave = sin(258.0 * (modelPoint.x + modelPoint.z)) * sin(305.0 * modelPoint.y);
          diffuseColor.rgb *= 1.0 + (metal ? 0.054 : leather ? 0.23 : 0.12) * speck;
          if (textile) diffuseColor.rgb *= 1.0 + 0.045 * weave;
          if (metal && coating > 3.5) {
            vec2 uv = vec2(atan(modelPoint.x,modelPoint.z) * 7.0, modelPoint.y * 22.0);
            uv.x += 0.5 * mod(floor(uv.y),2.0);
            vec2 cell = fract(uv) - 0.5;
            float aa = clamp(fwidth(uv.y),0.03,0.23);
            link = 1.0 - smoothstep(0.05,0.09+aa,abs(length(cell)-0.345));
            diffuseColor.rgb *= 0.55 + link * (0.75+cell.y);
          }
        #endif
      `)
      .replace('#include <roughnessmap_fragment>', `
        #include <roughnessmap_fragment>
        if (metal) roughnessFactor = coating > 3.5 ? 0.49 - 0.18 * link : 0.33;
        else if (leather) roughnessFactor = 0.54;
        else if (textile) roughnessFactor = 0.94;
      `)
      .replace('#include <metalnessmap_fragment>', `
        #include <metalnessmap_fragment>
        if (metal) metalnessFactor = 0.43;
        else if (leather || textile) metalnessFactor = 0.0;
      `);
    if (detailed) shader.defines.PAINTED_DETAIL = 1;
  };
}
