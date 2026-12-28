import {
  DirectionalLight, HemisphereLight, Mesh, MeshStandardMaterial, OrthographicCamera, Scene, SRGBColorSpace, WebGLRenderer, WebGLRenderTarget,
} from 'three';
import { faceUniforms, updateFace } from './facePaint.js';
import { miniatureFinish } from './finishes.js';
import { figureFrame, paintModel } from './palette.js';
import { sculpt, sculptBase } from './sculpt.js';

const EPIC_THEMES = {
  monk:      { top: '#1c1828', mid: '#2f2433', low: '#0c0d14', aura: 'rgba(244, 186, 98, 0.34)', ray: 'rgba(255, 214, 140, 0.14)', ember: '#f7c979' },
  wizard:    { top: '#0e132b', mid: '#1d2754', low: '#090b16', aura: 'rgba(116, 178, 255, 0.34)', ray: 'rgba(155, 210, 255, 0.15)', ember: '#8fd3ff' },
  sorcerer:  { top: '#240f26', mid: '#44193a', low: '#0d0912', aura: 'rgba(235, 118, 198, 0.32)', ray: 'rgba(255, 170, 120, 0.14)', ember: '#ff9fe0' },
  warlock:   { top: '#130d24', mid: '#261844', low: '#080710', aura: 'rgba(148, 98, 255, 0.34)', ray: 'rgba(122, 232, 196, 0.11)', ember: '#b58cff' },
  fighter:   { top: '#1a1f2a', mid: '#322b2c', low: '#0c0e13', aura: 'rgba(235, 162, 86, 0.30)', ray: 'rgba(255, 210, 150, 0.13)', ember: '#f2a861' },
  paladin:   { top: '#162033', mid: '#2f3548', low: '#0c1019', aura: 'rgba(255, 222, 132, 0.38)', ray: 'rgba(255, 238, 176, 0.18)', ember: '#ffe294' },
  barbarian: { top: '#261314', mid: '#481f1b', low: '#0e090a', aura: 'rgba(245, 118, 66, 0.36)', ray: 'rgba(255, 158, 92, 0.15)', ember: '#ff8a4c' },
  ranger:    { top: '#10211c', mid: '#1d3a2f', low: '#08110e', aura: 'rgba(136, 214, 148, 0.30)', ray: 'rgba(218, 240, 176, 0.14)', ember: '#b5e8a4' },
  druid:     { top: '#112419', mid: '#24452b', low: '#08120c', aura: 'rgba(154, 224, 126, 0.34)', ray: 'rgba(236, 234, 154, 0.15)', ember: '#c8f09c' },
  rogue:     { top: '#101420', mid: '#1f2336', low: '#07090f', aura: 'rgba(152, 168, 214, 0.28)', ray: 'rgba(196, 212, 255, 0.12)', ember: '#b7c8f5' },
  cleric:    { top: '#171d30', mid: '#30344c', low: '#0b0e17', aura: 'rgba(250, 218, 138, 0.36)', ray: 'rgba(255, 235, 178, 0.17)', ember: '#fae09e' },
  bard:      { top: '#211329', mid: '#3d2240', low: '#0d0914', aura: 'rgba(245, 178, 108, 0.34)', ray: 'rgba(255, 206, 152, 0.15)', ember: '#ffc685' },
};

function drawEpicBackdrop(ctx, w, h, visual) {
  const theme = EPIC_THEMES[visual?.style] ?? EPIC_THEMES.fighter;

  // 1. Cielo atmosférico profundo
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, theme.top);
  sky.addColorStop(0.56, theme.mid);
  sky.addColorStop(1, theme.low);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // 2. Halo épico detrás del personaje
  const aura = ctx.createRadialGradient(w * 0.5, h * 0.42, w * 0.04, w * 0.5, h * 0.44, w * 0.62);
  aura.addColorStop(0, theme.aura);
  aura.addColorStop(0.55, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = aura;
  ctx.fillRect(0, 0, w, h);

  // 3. Haces de luz diagonales
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < 4; i++) {
    const startX = w * (0.12 + i * 0.24);
    const spread = w * (0.11 + (i % 2) * 0.05);
    const ray = ctx.createLinearGradient(startX, 0, startX + w * 0.18, h * 0.82);
    ray.addColorStop(0, theme.ray);
    ray.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = ray;
    ctx.beginPath();
    ctx.moveTo(startX, 0);
    ctx.lineTo(startX + spread, 0);
    ctx.lineTo(startX + spread * 1.9, h * 0.85);
    ctx.lineTo(startX - spread * 0.2, h * 0.85);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // 4. Silueta de arcos / ruinas lejanas muy sutiles
  ctx.save();
  ctx.fillStyle = 'rgba(7, 9, 14, 0.34)';
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h * 0.72);
  ctx.quadraticCurveTo(w * 0.16, h * 0.58, w * 0.28, h * 0.74);
  ctx.lineTo(w * 0.72, h * 0.74);
  ctx.quadraticCurveTo(w * 0.84, h * 0.58, w, h * 0.72);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 5. Bruma baja + partículas / brasas deterministas
  const mist = ctx.createLinearGradient(0, h * 0.68, 0, h);
  mist.addColorStop(0, 'rgba(10, 12, 18, 0)');
  mist.addColorStop(0.65, 'rgba(10, 12, 18, 0.55)');
  mist.addColorStop(1, 'rgba(6, 8, 12, 0.92)');
  ctx.fillStyle = mist;
  ctx.fillRect(0, h * 0.68, w, h * 0.32);

  let seed = (visual?.style || 'hero').split('').reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 17);
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < 28; i++) {
    const px = rand() * w;
    const py = h * (0.14 + rand() * 0.74);
    const r = 1 + rand() * 2.6;
    const alpha = 0.2 + rand() * 0.55;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = theme.ember;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 6. Viñeta cinematográfica en los bordes
  const vignette = ctx.createRadialGradient(w * 0.5, h * 0.45, w * 0.28, w * 0.5, h * 0.5, h * 0.74);
  vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vignette.addColorStop(1, 'rgba(4, 6, 10, 0.72)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, w, h);
}

function renderCanvas(gl, stage, visual, part, { width, height, backdrop = false, angle } = {}) {
  const base = part === 'base';
  const w = width ?? (base ? 256 : part ? 192 : 336);
  const h = height ?? (base ? 168 : part ? 160 : 440);
  const frame = figureFrame(visual,{width:w,height:h},part);
  const scene = new Scene();
  stage.children.filter(child => child.isLight).forEach(light => scene.add(light.clone()));
  const camera = new OrthographicCamera(-w/2,w/2,h/2,-h/2,.01,20);
  camera.position.z = 8;
  camera.zoom = base ? w/2.5 : frame.zoom;
  camera.position.y = base ? -.04 : frame.center;
  camera.updateProjectionMatrix();
  const face = faceUniforms();
  updateFace(face,paintModel(visual));
  const material = new MeshStandardMaterial({vertexColors:true, roughness:.74, metalness:.08});
  material.onBeforeCompile = miniatureFinish(true,face);
  material.customProgramCacheKey = () => 'miniatura-true';
  const geometry = base ? sculptBase(visual) : sculpt(visual);
  const figure = new Mesh(geometry,material);
  figure.rotation.set(base ? .54 : frame.tilt, angle ?? (part==='cloak' ? Math.PI-.32 : -.25),0);
  scene.add(figure);
  const target = new WebGLRenderTarget(w,h,{colorSpace:SRGBColorSpace, samples:2});
  const previous = gl.getRenderTarget();
  const bytes = new Uint8Array(w*h*4);
  try {
    gl.setRenderTarget(target);
    gl.render(scene,camera);
    gl.readRenderTargetPixels(target,0,0,w,h,bytes);
  } finally {
    gl.setRenderTarget(previous);
    target.dispose();
    geometry.dispose();
    material.dispose();
  }
  // WebGL empieza abajo a la izquierda.
  const sprite = document.createElement('canvas');
  sprite.width = w;
  sprite.height = h;
  const spriteCtx = sprite.getContext('2d');
  const pixels = spriteCtx.createImageData(w,h);
  const stride = 4*w;
  for (let i=0;i<h;i++) {
    pixels.data.set(bytes.subarray(i*stride,(i+1)*stride),(h-1-i)*stride);
  }
  spriteCtx.putImageData(pixels,0,0);
  if (!backdrop) return sprite;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  drawEpicBackdrop(ctx, w, h, visual);
  ctx.drawImage(sprite, 0, 0);
  return canvas;
}

// Captura independiente para pasos donde el lienzo 3D no está montado (p. ej. al finalizar el asistente).
export async function captureStandalonePortrait(visual, { framing = 'full', angle = -.25 } = {}) {
  const renderer = new WebGLRenderer({ alpha: true, antialias: true });
  try {
    const stage = new Scene();
    const hemi = new HemisphereLight('#fff6df', '#a4878f', 1.45);
    const key = new DirectionalLight('#ffdfae', 3.2); key.position.set(-4, 6, 4);
    const rim = new DirectionalLight('#89ceff', 5); rim.position.set(4, 3, -3);
    const fill = new DirectionalLight('#ffac46', 3); fill.position.set(-2, 1, -3);
    stage.add(hemi, key, rim, fill);
    const part = framing === 'bust' ? true : false;
    const canvas = renderCanvas(renderer, stage, visual, part, { width: 640, height: 800, backdrop: true, angle });
    return await new Promise((resolve, reject) => {
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('No se pudo generar la imagen PNG.'))), 'image/png');
    });
  } finally {
    renderer.forceContextLoss();
    renderer.dispose();
  }
}

// Se reutilizan el contexto y las luces del visor. Las tarjetas solo conservan
// una imagen estática. Nunca se cambia el tamaño ni la cámara del lienzo visible.
function snapshot(gl, stage, visual, part) {
  return renderCanvas(gl, stage, visual, part).toDataURL();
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
    capturePortrait(visual, { framing = 'full', angle = -.25 } = {}) {
      const part = framing === 'bust' ? true : false;
      const canvas = renderCanvas(gl, scene, visual, part, { width: 640, height: 800, backdrop: true, angle });
      return {
        dataUrl: canvas.toDataURL('image/png'),
        toBlob: () => new Promise((resolve, reject) => {
          canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('No se pudo generar la imagen PNG.'))), 'image/png');
        }),
      };
    },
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
