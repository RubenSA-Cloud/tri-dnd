import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { TACTICAL_CAMERA_DISTANCE } from '../domain/weather.js';
import { useBoardReducedMotion } from '../hooks/useBoardReducedMotion.js';
import {
  TILT_INITIAL,
  MIN_ZOOM,
  MAX_ZOOM,
  PAN_SPEED_PX,
  PAN_BOOST_MULTIPLIER,
  clampCameraTarget,
  combatFrame,
  combatZoom,
  fitBoardZoom,
  orbitBy as orbitView,
  panByDirection,
  rotateBy,
  screenDeltaToWorld,
  viewDegrees,
  withTilt,
  zoomTowardPoint,
} from '../domain/camera.js';
import { CAMERA_PAN_KEYS, isTypingTarget, pansCamera } from '../domain/shortcuts.js';
import { useRoom } from '../../../store/socket.js';

import { cinematicPose, duelFrame, tremor } from '../domain/cinematic.js';
import { attackReaction } from '../domain/tokenMotion.js';
import { inView } from '../domain/offTurn.js';
import { gridToWorld } from '../domain/grid.js';

// Orientación (inclinación y azimut) y sus topes viven en domain/camera.js:
// el comando 'tilt' trae el ángulo elegido en radianes (0 = cenital puro) y
// 'rotate' gira el tablero en pasos de 45°; la geometría de abajo generaliza
// el caso cenital (tilt 0 y azimut 0 reproducen la vista y el `up` originales).

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function titanZoom(map, size) {
  return Math.min(size.width / 37, size.height / 36) / map.gridSize;
}

function pointerDistance(a, b) {
  return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
}

function viewportOffset(element, clientX, clientY) {
  const rect = element.getBoundingClientRect();
  return {
    x: clientX - rect.left - rect.width / 2,
    y: clientY - rect.top - rect.height / 2,
  };
}

export default function TacticalCamera({ map, command, onViewChange, intensity, activeWalk, activeId, visuals, spell }) {
  const cameraRef = useRef(null);
  const pointersRef = useRef(new Map());
  const lastPointerRef = useRef(null);
  const lastPinchDistanceRef = useRef(null);
  const lastPinchCenterRef = useRef(null);
  // Botón derecho (o dos dedos) = orbitar; botón izquierdo = arrastrar el mapa
  const orbitingRef = useRef(false);
  const onViewChangeRef = useRef(onViewChange);
  onViewChangeRef.current = onViewChange;
  const targetRef = useRef({ x: map.width / 2, z: map.height / 2 });
  const focusRef = useRef(null);
  const zoomGoalRef = useRef(null);
  const zoomAnchorRef = useRef(null);
  const viewGoalRef = useRef(null);
  const panKeysRef = useRef(new Set());
  const panBoostRef = useRef(false);
  const autoFitRef = useRef(true);
  const combatFocus = useRef(null);
  const reducedMotion = useBoardReducedMotion();
  const shotRef = useRef(null);
  const shakeRef = useRef(null);
  const manualUntil = useRef(0);
  const seen = useRef(new Set());
  // Orientación de la vista: inclinada por defecto (se ve el relieve); el DM
  // gradúa la inclinación por escalones o rota el tablero en pasos de 45°
  const viewRef = useRef({ tilt: TILT_INITIAL, azimuth: 0 });
  const { gl, invalidate, size, set, camera: previousCamera } = useThree();
  const center = useMemo(() => ({ x: map.width / 2, z: map.height / 2 }), [map.height, map.width]);

  // `makeDefault` es una convención de @react-three/drei, no de fiber puro:
  // sin este registro manual, el Canvas sigue usando su cámara por defecto.
  useEffect(() => {
    const camera = cameraRef.current;
    if (!camera) return undefined;
    set({ camera });
    return () => set({ camera: previousCamera });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [set]);

  function applyCamera() {
    const camera = cameraRef.current;
    if (!camera) return;
    // Cámara en órbita sobre el objetivo: azimut φ (rotación del tablero en
    // pantalla) e inclinación tilt respecto de la vertical. Con φ=0 y tilt=0
    // se recupera la cenital original (pos (x,H,z), up (0,0,-1)); con tilt>0
    // la cámara se retira hacia el lado φ y mira en diagonal hacia abajo.
    const { tilt, azimuth } = viewRef.current;
    const sinT = Math.sin(tilt);
    const cosT = Math.cos(tilt);
    const sinA = Math.sin(azimuth);
    const cosA = Math.cos(azimuth);
    camera.position.set(
      targetRef.current.x + TACTICAL_CAMERA_DISTANCE * sinT * sinA,
      TACTICAL_CAMERA_DISTANCE * cosT,
      targetRef.current.z + TACTICAL_CAMERA_DISTANCE * sinT * cosA
    );
    camera.up.set(-sinA * cosT, sinT, -cosA * cosT);
    camera.lookAt(targetRef.current.x, 0, targetRef.current.z);
    camera.updateProjectionMatrix();
    invalidate();
  }

  // Órbita: el arrastre gira el tablero (azimut) y gradúa la inclinación, con
  // los mismos topes que los botones del dock. El HUD necesita saber el ángulo
  // real para no seguir enseñando el del último escalón.
  function orbitBy(dx, dy) {
    viewGoalRef.current = null;
    viewRef.current = orbitView(viewRef.current, dx, dy);
    applyCamera();
    onViewChangeRef.current?.(viewDegrees(viewRef.current));
  }

  function clampTarget() {
    targetRef.current = clampCameraTarget(targetRef.current, map, 2);
  }

  function minAllowedZoom() {
    return Math.min(MIN_ZOOM, fitBoardZoom(map, size, viewRef.current));
  }

  function setZoom(zoom, { anchor = null, smooth = false } = {}) {
    const camera = cameraRef.current;
    if (!camera) return;
    autoFitRef.current = false;
    const clamped = clamp(zoom, minAllowedZoom(), MAX_ZOOM);
    if (smooth && !reducedMotion) {
      zoomGoalRef.current = clamped;
      zoomAnchorRef.current = anchor;
      invalidate();
      return;
    }
    zoomGoalRef.current = null;
    zoomAnchorRef.current = null;
    if (anchor) {
      targetRef.current = clampCameraTarget(
        zoomTowardPoint(targetRef.current, camera.zoom, clamped, anchor, viewRef.current),
        map,
        2
      );
    }
    camera.zoom = clamped;
    applyCamera();
  }

  function setViewGoal(nextView) {
    if (reducedMotion) {
      viewGoalRef.current = null;
      viewRef.current = nextView;
      applyCamera();
      return;
    }
    viewGoalRef.current = nextView;
    invalidate();
  }

  function stopTake(restore = false) {
    const shot = shotRef.current;
    if (shot && restore && cameraRef.current) {
      targetRef.current = { x: shot.home.x, z: shot.home.z };
      cameraRef.current.zoom = shot.home.zoom;
    }
    shotRef.current = null;
    shakeRef.current = null;
  }

  function manualControl() {
    if (shotRef.current) autoFitRef.current = false;
    stopTake();
    focusRef.current = null;
    manualUntil.current = performance.now() + 850;
  }

  function beginTake(goal, contact, walk = null) {
    const camera = cameraRef.current;
    if (!camera) return;
    const from = { ...targetRef.current, zoom: camera.zoom };
    const home = shotRef.current?.home ?? from;
    focusRef.current = null;
    zoomGoalRef.current = null;
    zoomAnchorRef.current = null;
    shotRef.current = { home, from, goal, contact, walk, intensity, start: performance.now() };
  }

  useEffect(() => {
    stopTake(true);
    applyCamera();
  }, [intensity, activeId, map.floorId, map.id]);

  // Consumir cada aviso una vez, aunque caduquen otros o cambie la vista.
  // Los conjuros arrancan al salir el proyectil, no al llegar su daño.
  useEffect(() => {
    const fresh = visuals.filter((v) => !seen.current.has(v.id));
    const cast = spell && !seen.current.has(spell.id);
    seen.current = new Set(visuals.map((v) => v.id));
    if (spell) seen.current.add(spell.id);
    const now = performance.now();
    if (!intensity || pointersRef.current.size || panKeysRef.current.size || now < manualUntil.current || !cameraRef.current) return;
    const visible = (ref) => ref && map.tokens.find((t) => t.visible && (ref.characterId != null
      ? t.characterId === ref.characterId : ref.mapTokenId != null && t.serverId === ref.mapTokenId));
    function frame(a, b, delay, critical, shake) {
      const zoom = shotRef.current?.home.zoom ?? cameraRef.current.zoom;
      const goal = duelFrame(a, b, zoom, size, viewRef.current, map.gridSize, intensity, critical);
      // En modo suave, si ya caben los dos, desplazamos solo parte de
      // la distancia. En un ataque largo sigue entrando el duelo entero.
      const home = shotRef.current?.home ?? targetRef.current;
      const offset = Math.hypot(home.x - goal.x, home.z - goal.z) * goal.zoom;
      const radius = (Math.hypot(a.x - b.x, a.z - b.z) / 2 + map.gridSize) * goal.zoom;
      if (offset + radius < Math.min(size.width * 0.41, size.height * 0.23)) {
        goal.x = home.x + intensity * (goal.x - home.x);
        goal.z = home.z + intensity * (goal.z - home.z);
      }
      beginTake(goal, now + delay);
      if (shake) shakeRef.current = now + delay;
    }
    if (cast && spell.origin && !spell.reduced && visible({ characterId: spell.casterId })) {
      const source = gridToWorld(spell.origin, map.gridSize);
      const target = gridToWorld(spell.aim, map.gridSize);
      const critical = Boolean(spell.impact?.critical);
      frame(source, target, spell.travel, critical, critical || spell.cells.length >= 5);
    }
    const attack = fresh.findLast((v) => !v.spell && (v.type === 'hit' || v.type === 'miss'));
    const a = visible(attack?.from);
    const b = visible(attack);
    if (a && b) {
      const reaction = attackReaction(attack, a.position, b.position, map.gridSize);
      frame(a.position, b.position, reaction ? reaction.start - attack.createdAt : 0, attack.critical, attack.strong);
    }
    if (fresh.some((v) => v.type === 'damage' && v.strong && visible(v)) &&
        (shakeRef.current == null || now - shakeRef.current > 350)) shakeRef.current = now;
  }, [visuals, spell?.id]);

  // El frustum ortográfico se define en píxeles de canvas; `zoom` actúa
  // entonces como una escala de píxeles por unidad de mundo (rejilla).
  useEffect(() => {
    const camera = cameraRef.current;
    if (!camera) return;
    stopTake(true);
    zoomGoalRef.current = null;
    zoomAnchorRef.current = null;
    camera.left = -size.width / 2;
    camera.right = size.width / 2;
    camera.top = size.height / 2;
    camera.bottom = -size.height / 2;
    if (autoFitRef.current) {
      const zoom = combatFocus.current?.titan ? titanZoom : combatFocus.current ? combatZoom : fitBoardZoom;
      camera.zoom = zoom(map, size, viewRef.current);
      if (combatFocus.current) {
        focusRef.current = null;
        targetRef.current = combatFocus.current.titan ? { ...combatFocus.current } : combatFrame(map, size, combatFocus.current, camera.zoom, viewRef.current);
      }
    }
    applyCamera();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size.width, size.height]);

  useEffect(() => {
    targetRef.current = { ...center };
    combatFocus.current = null;
    zoomGoalRef.current = null;
    zoomAnchorRef.current = null;
    viewGoalRef.current = null;
    const camera = cameraRef.current;
    autoFitRef.current = true;
    if (camera) camera.zoom = fitBoardZoom(map, size, viewRef.current);
    applyCamera();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [center]);

  useEffect(() => {
    if (!command) return;
    if (command.combat) stopTake(true);
    else manualControl();
    if (command.type === 'center') {
      combatFocus.current = null;
      autoFitRef.current = true;
      const fitZoom = fitBoardZoom(map, size, viewGoalRef.current ?? viewRef.current);
      if (reducedMotion) {
        focusRef.current = null;
        zoomGoalRef.current = null;
        zoomAnchorRef.current = null;
        targetRef.current = { ...center };
        if (cameraRef.current) cameraRef.current.zoom = fitZoom;
        applyCamera();
      } else {
        focusRef.current = { ...center };
        zoomGoalRef.current = fitZoom;
        zoomAnchorRef.current = null;
        invalidate();
      }
    }
    if (command.type === 'zoom-in' && cameraRef.current) {
      const base = zoomGoalRef.current ?? cameraRef.current.zoom;
      setZoom(base * 1.2, { smooth: true });
    }
    if (command.type === 'zoom-out' && cameraRef.current) {
      const base = zoomGoalRef.current ?? cameraRef.current.zoom;
      setZoom(base / 1.2, { smooth: true });
    }
    if (command.type === 'focus' && Number.isFinite(command.x) && Number.isFinite(command.z)) {
      const autoCombat = command.combat && autoFitRef.current && cameraRef.current;
      const firstTurn = autoCombat && !combatFocus.current;
      const reframe = firstTurn || (autoCombat && combatFocus.current.titan);
      let point = { x: command.x, z: command.z };
      // Con movimiento reducido, un cambio de turno no mueve la vista si quien
      // actúa ya está en pantalla.
      if (reducedMotion && autoCombat && !firstTurn &&
          inView(point, targetRef.current, cameraRef.current.zoom, viewRef.current, size)) return;
      if (autoCombat) {
        combatFocus.current = { ...point, titan: command.titan };
        // El encuadre del turno manda sobre un «centrar» que siguiera en marcha.
        zoomGoalRef.current = null;
        zoomAnchorRef.current = null;
        if (command.titan) cameraRef.current.zoom = titanZoom(map, size);
        else {
          if (reframe) cameraRef.current.zoom = combatZoom(map, size, viewRef.current);
          point = combatFrame(map, size, point, cameraRef.current.zoom, viewRef.current);
        }
      }
      if (reducedMotion || firstTurn) {
        focusRef.current = null;
        targetRef.current = point;
        applyCamera();
      } else focusRef.current = point;
    }
    // Rotar el tablero 45° por pulsación (dir +1 = horario en pantalla)
    if (command.type === 'rotate') {
      setViewGoal(rotateBy(viewGoalRef.current ?? viewRef.current, command.dir));
    }
    // Graduar la inclinación: el comando trae el ángulo en radianes (0 = cenital)
    if (command.type === 'tilt') {
      setViewGoal(withTilt(viewGoalRef.current ?? viewRef.current, command.tilt));
    }
    if (command.type === 'reset-view') {
      setViewGoal({ tilt: TILT_INITIAL, azimuth: 0 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [center, command]);

  // Desplazamiento continuo con WASD / flechas (Shift acelera)
  useEffect(() => {
    let lastPressed = null;
    function onPress(event) {
      lastPressed = event.target;
    }

    function onKeyDown(event) {
      if (event.key === 'Shift') {
        panBoostRef.current = true;
        return;
      }
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (isTypingTarget(event.target) || event.target?.getAttribute?.('role') === 'tab') return;
      if (useRoom.getState().combatSummary) return;
      const key = event.key?.toLowerCase();
      if (!key || !pansCamera(key, event.target, lastPressed)) return;
      event.preventDefault();
      panKeysRef.current.add(key);
      panBoostRef.current = Boolean(event.shiftKey);
      autoFitRef.current = false;
      manualControl();
      invalidate();
    }

    function onKeyUp(event) {
      if (event.key === 'Shift') {
        panBoostRef.current = false;
        return;
      }
      const key = event.key?.toLowerCase();
      if (key) panKeysRef.current.delete(key);
    }

    function clearKeys() {
      panKeysRef.current.clear();
      panBoostRef.current = false;
    }

    window.addEventListener('pointerdown', onPress, true);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearKeys);
    document.addEventListener('visibilitychange', clearKeys);
    return () => {
      window.removeEventListener('pointerdown', onPress, true);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearKeys);
      document.removeEventListener('visibilitychange', clearKeys);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useFrame((_, delta) => {
    const now = performance.now();
    const dt = Math.min(delta, 0.05);
    let changed = false;

    if (panKeysRef.current.size > 0 && cameraRef.current) {
      const keys = panKeysRef.current;
      const dirX =
        (CAMERA_PAN_KEYS.derecha.some((k) => keys.has(k)) ? 1 : 0) -
        (CAMERA_PAN_KEYS.izquierda.some((k) => keys.has(k)) ? 1 : 0);
      const dirY =
        (CAMERA_PAN_KEYS.abajo.some((k) => keys.has(k)) ? 1 : 0) -
        (CAMERA_PAN_KEYS.arriba.some((k) => keys.has(k)) ? 1 : 0);
      if (dirX !== 0 || dirY !== 0) {
        const speed = PAN_SPEED_PX * (panBoostRef.current ? PAN_BOOST_MULTIPLIER : 1);
        targetRef.current = clampCameraTarget(
          panByDirection(targetRef.current, dirX, dirY, speed, dt, cameraRef.current.zoom, viewRef.current),
          map,
          2
        );
        changed = true;
      }
    }

    if (focusRef.current) {
      const step = 1 - Math.exp(-9 * dt);
      targetRef.current.x += (focusRef.current.x - targetRef.current.x) * step;
      targetRef.current.z += (focusRef.current.z - targetRef.current.z) * step;
      changed = true;
      if (Math.hypot(focusRef.current.x - targetRef.current.x, focusRef.current.z - targetRef.current.z) < 0.015) {
        targetRef.current = { ...focusRef.current };
        focusRef.current = null;
      }
    }

    if (zoomGoalRef.current != null && cameraRef.current) {
      const currentZoom = cameraRef.current.zoom;
      const goalZoom = zoomGoalRef.current;
      const step = 1 - Math.exp(-14 * dt);
      const nextZoom = Math.abs(goalZoom - currentZoom) < 0.05 ? goalZoom : currentZoom + (goalZoom - currentZoom) * step;
      if (zoomAnchorRef.current) {
        targetRef.current = clampCameraTarget(
          zoomTowardPoint(targetRef.current, currentZoom, nextZoom, zoomAnchorRef.current, viewRef.current),
          map,
          2
        );
      }
      cameraRef.current.zoom = nextZoom;
      if (nextZoom === goalZoom) {
        zoomGoalRef.current = null;
        zoomAnchorRef.current = null;
      }
      changed = true;
    }

    if (viewGoalRef.current) {
      const goal = viewGoalRef.current;
      const step = 1 - Math.exp(-12 * dt);
      const dAzimuth = goal.azimuth - viewRef.current.azimuth;
      const dTilt = goal.tilt - viewRef.current.tilt;
      if (Math.abs(dAzimuth) < 0.002 && Math.abs(dTilt) < 0.002) {
        viewRef.current = { ...goal };
        viewGoalRef.current = null;
      } else {
        viewRef.current = {
          azimuth: viewRef.current.azimuth + dAzimuth * step,
          tilt: viewRef.current.tilt + dTilt * step,
        };
      }
      changed = true;
    }

    const pending = activeWalk.current;
    if (pending) {
      activeWalk.current = null;
      if (intensity && pending.id === activeId && pending.walk && !pointersRef.current.size && !panKeysRef.current.size &&
          now >= manualUntil.current && map.tokens.some((t) => t.visible && t.id === activeId)) {
        beginTake(null, now, pending.walk);
      }
    }
    const shot = shotRef.current;
    if (shot && cameraRef.current) {
      const pose = cinematicPose(shot, now);
      if (pose) {
        targetRef.current = { x: pose.x, z: pose.z };
        cameraRef.current.zoom = pose.zoom;
      } else {
        stopTake(true);
      }
      changed = true;
    }
    if (changed || shakeRef.current != null) applyCamera();
    if (shakeRef.current != null && cameraRef.current) {
      const age = now - shakeRef.current;
      const shift = tremor(age, intensity, cameraRef.current.zoom);
      if (shift) {
        cameraRef.current.position.x += shift.x;
        cameraRef.current.position.z += shift.z;
      } else if (age >= 0) shakeRef.current = null;
    }
  });

  useEffect(() => {
    const element = gl.domElement;
    const previousCursor = element.style.cursor;
    element.style.cursor = 'grab';

    function handleWheel(event) {
      event.preventDefault();
      if (!cameraRef.current) return;
      manualControl();
      const baseZoom = zoomGoalRef.current ?? cameraRef.current.zoom;
      const zoomFactor = event.deltaY < 0 ? 1.14 : 1 / 1.14;
      const anchor = viewportOffset(element, event.clientX, event.clientY);
      setZoom(baseZoom * zoomFactor, { anchor, smooth: true });
    }

    function handleContextMenu(event) {
      // El botón derecho orbita: sin esto el menú del navegador se come el gesto
      event.preventDefault();
    }

    function handlePointerDown(event) {
      if (event.pointerType === 'mouse' && event.button === 0) orbitingRef.current = false;
      else if (event.pointerType === 'mouse' && (event.button === 2 || event.button === 1)) orbitingRef.current = true;
      else if (event.pointerType === 'mouse') return;
      manualControl();
      pointersRef.current.set(event.pointerId, event);
      focusRef.current = null;
      lastPointerRef.current = { x: event.clientX, y: event.clientY };
      element.style.cursor = 'grabbing';
      const pointers = [...pointersRef.current.values()];
      if (pointers.length === 2) {
        lastPinchDistanceRef.current = pointerDistance(pointers[0], pointers[1]);
        lastPinchCenterRef.current = {
          x: (pointers[0].clientX + pointers[1].clientX) / 2,
          y: (pointers[0].clientY + pointers[1].clientY) / 2,
        };
      }
    }

    function handlePointerMove(event) {
      if (!pointersRef.current.has(event.pointerId)) return;
      pointersRef.current.set(event.pointerId, event);
      const pointers = [...pointersRef.current.values()];

      // Dos dedos: separarlos/juntarlos acerca y aleja hacia su centro; moverlos
      // a la vez orbita. Es el equivalente táctil del botón derecho + rueda.
      if (pointers.length >= 2 && cameraRef.current) {
        const distance = pointerDistance(pointers[0], pointers[1]);
        const pinchCenter = {
          x: (pointers[0].clientX + pointers[1].clientX) / 2,
          y: (pointers[0].clientY + pointers[1].clientY) / 2,
        };
        if (lastPinchDistanceRef.current) {
          const anchor = viewportOffset(element, pinchCenter.x, pinchCenter.y);
          setZoom(cameraRef.current.zoom * (distance / lastPinchDistanceRef.current), { anchor, smooth: false });
        }
        if (lastPinchCenterRef.current) {
          orbitBy(pinchCenter.x - lastPinchCenterRef.current.x, pinchCenter.y - lastPinchCenterRef.current.y);
        }
        lastPinchDistanceRef.current = distance;
        lastPinchCenterRef.current = pinchCenter;
        return;
      }

      if (!lastPointerRef.current || !cameraRef.current) return;

      if (orbitingRef.current) {
        orbitBy(event.clientX - lastPointerRef.current.x, event.clientY - lastPointerRef.current.y);
        lastPointerRef.current = { x: event.clientX, y: event.clientY };
        return;
      }

      const dx = event.clientX - lastPointerRef.current.x;
      const dy = event.clientY - lastPointerRef.current.y;
      const shift = screenDeltaToWorld(dx, dy, cameraRef.current.zoom, viewRef.current);
      targetRef.current.x -= shift.dx;
      targetRef.current.z -= shift.dz;
      lastPointerRef.current = { x: event.clientX, y: event.clientY };
      clampTarget();
      applyCamera();
    }

    function handlePointerUp(event) {
      if (!pointersRef.current.has(event.pointerId)) return;
      pointersRef.current.delete(event.pointerId);
      lastPointerRef.current = null;
      lastPinchDistanceRef.current = null;
      lastPinchCenterRef.current = null;
      if (pointersRef.current.size === 0) {
        orbitingRef.current = false;
        element.style.cursor = 'grab';
      }
    }

    element.addEventListener('wheel', handleWheel, { passive: false });
    element.addEventListener('contextmenu', handleContextMenu);
    element.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);

    return () => {
      element.style.cursor = previousCursor;
      element.removeEventListener('wheel', handleWheel);
      element.removeEventListener('contextmenu', handleContextMenu);
      element.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl.domElement, map.height, map.width]);

  return <orthographicCamera ref={cameraRef} near={0.1} far={200} />;
}
