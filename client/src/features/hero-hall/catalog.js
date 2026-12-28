import {
  Mesh, MeshStandardMaterial, OrthographicCamera, Scene, SRGBColorSpace, WebGLRenderTarget,
} from 'three';
import { faceUniforms, updateFace } from './facePaint.js';
import { miniatureFinish } from './finishes.js';
import { figureFrame, paintModel } from './palette.js';
import { sculpt, sculptBase } from './sculpt.js';

// Se reutilizan el contexto y las luces del visor. Las tarjetas solo conservan
// una imagen estática. Nunca se cambia el tamaño ni la cámara del lienzo visible.
function snapshot(gl, stage, visual, part) {
  const base = part === 'base';
  const width = base ? 256 : part ? 192 : 336;
  const height = base ? 168 : part ? 160 : 440;
  const frame = figureFrame(visual,{width,height},part);
  const scene = new Scene();
  stage.children.filter(child => child.isLight).forEach(light => scene.add(light.clone()));
  const camera = new OrthographicCamera(-width/2,width/2,height/2,-height/2,.01,20);
  camera.position.z = 8;
  camera.zoom = base ? width/2.5 : frame.zoom;
  camera.position.y = base ? -.04 : frame.center;
  camera.updateProjectionMatrix();
  const face = faceUniforms();
  updateFace(face,paintModel(visual));
  const material = new MeshStandardMaterial({vertexColors:true, roughness:.74, metalness:.08});
  material.onBeforeCompile = miniatureFinish(true,face);
  material.customProgramCacheKey = () => 'miniatura-true';
  const geometry = base ? sculptBase(visual) : sculpt(visual);
  const figure = new Mesh(geometry,material);
  figure.rotation.set(base ? .54 : frame.tilt, part==='cloak' ? Math.PI-.32 : -.25,0);
  scene.add(figure);
  const target = new WebGLRenderTarget(width,height,{colorSpace:SRGBColorSpace, samples:2});
  const previous = gl.getRenderTarget();
  const bytes = new Uint8Array(width*height*4);
  try {
    gl.setRenderTarget(target);
    gl.render(scene,camera);
    gl.readRenderTargetPixels(target,0,0,width,height,bytes);
  } finally {
    gl.setRenderTarget(previous);
    target.dispose();
    geometry.dispose();
    material.dispose();
  }
  // WebGL empieza abajo a la izquierda.
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const pixels = ctx.createImageData(width,height);
  const stride = 4*width;
  for (let i=0;i<height;i++) {
    pixels.data.set(bytes.subarray(i*stride,(i+1)*stride),(height-1-i)*stride);
  }
  ctx.putImageData(pixels,0,0);
  return canvas.toDataURL();
}

export function createCatalog({ gl, scene }) {
  const cache = new Map();
  const pending = new Set();
  let frame;
  function next() {
    const job = pending.values().next().value;
    pending.delete(job);
    try {
      if (!cache.has(job.key)) {
        const [visual,part] = JSON.parse(job.key);
        cache.set(job.key,snapshot(gl,scene,visual,part));
        if (cache.size>48) cache.delete(cache.keys().next().value);
      }
      job.ready(cache.get(job.key));
    } catch (error) {
      console.warn('No se pudo dibujar la muestra de la miniatura',error);
    }
    if (pending.size) frame=requestAnimationFrame(next);
  }
  return {
    request(key,ready) {
      if (cache.has(key)) {
        ready(cache.get(key));
        return;
      }
      const job = {key,ready};
      if (!pending.size) frame=requestAnimationFrame(next);
      pending.add(job);
      return () => {
        pending.delete(job);
        if (!pending.size) cancelAnimationFrame(frame);
      };
    },
  };
}
