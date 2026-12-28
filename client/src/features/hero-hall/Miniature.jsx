import { useMemo, useEffect, useLayoutEffect, useRef } from 'react';
import { createPortal, useFrame, useThree } from '@react-three/fiber';
import { DoubleSide } from 'three';
import { poseFigure, previewMotion, rigFigure } from './motion.js';
import { miniatureFinish } from './finishes.js';
import { faceUniforms, updateFace } from './facePaint.js';
import { paintModel } from './palette.js';
import { sculpt } from './sculpt.js';
import { magmaShader } from './magma.js';
import Cinders from './Cinders.jsx';

// Las alas son decorativas. Las casillas bajo ellas conservan sus propios clics.
const ignoreWings = () => null;

// Los paquetes de sala recrean objetos aunque la apariencia no haya cambiado.
export default function Miniature({
  visual,
  anatomy, onBone,
  board = false,
  invisible = false,
  motion,
  preview = 0,
  reduced = false,
  compact = board,
  titan = false,
}) {
  const dragon = visual.creature === 'primordial';
  const disabled = useMemo(() => new Set(anatomy?.parts.filter(p => p.state === 'inutilizada').map(p => p.id)), [anatomy]);
  const glow = useRef({ value: 1 });
  const detailed = titan || (!board && !compact);
  const face = useMemo(faceUniforms, []);
  const finish = useMemo(() => miniatureFinish(detailed,face), [detailed,face]);
  const magma = useMemo(() => magmaShader(glow.current, detailed), [detailed]);
  const key = JSON.stringify(visual);
  const model = useMemo(() => JSON.parse(key), [key]);
  const geometry = useMemo(() => sculpt(model, compact), [model, compact]);
  useLayoutEffect(() => { if (!dragon) updateFace(face,paintModel(model)); },[face,model,dragon]);
  const rig = useMemo(() => rigFigure(geometry), [geometry]);
  const moving = useRef(false);
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    if (!board) invalidate();
  }, [preview, board, invalidate]);
  const mountedGeometry = useRef(null);
  useEffect(() => {
    mountedGeometry.current = geometry;
    return () => {
      mountedGeometry.current = null;
      rig.skeleton.dispose();
      geometry.dispose();
      // dispose libera la GPU, pero una escena desmontada puede seguir
      // reteniendo los arrays de la escultura. Cada instancia tiene los suyos.
      // Esperar al remontaje inmediato de StrictMode antes de soltarlos.
      queueMicrotask(() => {
        if (mountedGeometry.current === geometry) return;
        for (const attr of Object.values(geometry.attributes)) attr.array = null;
        if (geometry.index) geometry.index.array = null;
      });
    };
  }, [geometry, rig]);
  useFrame(() => {
    const elapsed = (performance.now() - preview) / 1000;
    const demo = preview > 0 && elapsed >= 0 && elapsed < 2.6;
    const action = demo ? previewMotion(elapsed, visual) : motion?.current;
    const active = Boolean((dragon && !reduced) || demo || action?.walk || action?.attack || action?.recoil);
    if (dragon || active || moving.current) {
      const time = reduced ? 0 : performance.now() / 1000;
      poseFigure(rig, visual, action ?? {}, time, disabled);
      if (dragon)
        glow.current.value =
          // La lava arde más en cada fase. Es solo aspecto.
          1.65 + 0.9 * ((anatomy?.phase?.id ?? 1) - 1) + 0.46 * Math.sin(time * 1.65) + 3 * Math.max(0, Math.sin((action?.attack || 0) * Math.PI));
    }
    moving.current = active;
    if (demo || (dragon && !board && !reduced)) invalidate();
  });
  return (
    <skinnedMesh
      geometry={geometry}
      skeleton={rig.skeleton}
      castShadow={!invisible}
      receiveShadow
      {...(dragon && board && !onBone ? { raycast: ignoreWings } : {})}
      onPointerDown={onBone ? event => {
        if (!event.face || event.button !== 0) return;
        event.stopPropagation();
        const index = geometry.attributes.skinIndex.getX(event.face.a);
        onBone(rig.skeleton.bones[index].name);
      } : undefined}
    >
      <primitive object={rig.root} />
      {!board && detailed && dragon && !reduced && createPortal(<Cinders />, rig.byName.get('head').bone)}
      <meshStandardMaterial
        key={dragon ? 'magma-' + detailed : 'paint'}
        vertexColors
        roughness={0.74}
        metalness={0.08}
        {...(dragon
          ? {
              onBeforeCompile: magma,
              customProgramCacheKey: () => 'magma-' + detailed,
              side: DoubleSide,
              roughness: 0.57,
              metalness: 0.19,
              forceSinglePass: true,
            }
          : {
              onBeforeCompile: finish,
              customProgramCacheKey: () => 'miniatura-' + detailed,
              emissive: board ? '#191411' : '#000000',
            })}
        transparent={invisible}
        opacity={invisible ? 0.34 : 1}
        depthWrite={!invisible}
      />
    </skinnedMesh>
  );
}
