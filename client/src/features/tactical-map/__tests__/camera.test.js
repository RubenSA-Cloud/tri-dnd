import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AZIMUTH_STEP,
  TILT_INITIAL,
  TILT_MAX,
  clampCameraTarget,
  orbitBy,
  panByDirection,
  projectBoardPoint,
  rotateBy,
  screenDeltaToWorld,
  viewDegrees,
  withTilt,
  fitBoardZoom,
  combatFrame,
  combatZoom,
  zoomTowardPoint,
} from '../domain/camera.js';

const inicial = { tilt: TILT_INITIAL, azimuth: 0 };

test('el encuadre adapta el tablero a un móvil sin reutilizar el zoom de escritorio', () => {
  const map = { width: 16, height: 12 };
  const mobile = fitBoardZoom(map, { width: 390, height: 735 });
  const desktop = fitBoardZoom(map, { width: 1440, height: 833 });
  assert.ok(mobile < desktop);
  assert.ok(map.width * mobile <= 350);
  assert.ok((map.height * Math.cos(TILT_INITIAL) + 1) * mobile <= 395);
});

test('el encuadre considera la rotación de un tablero rectangular', () => {
  const map = { width: 24, height: 6 };
  const viewport = { width: 900, height: 800 };
  const zoom = fitBoardZoom(map, viewport, { tilt: 0, azimuth: Math.PI / 2 });
  assert.ok((map.width + 1) * zoom <= 540);
  assert.ok(Number.isFinite(fitBoardZoom({ width: 0, height: 0 }, viewport)));
});

test('una sala de cien casillas también cabe al centrar desde un móvil', () => {
  const zoom = fitBoardZoom({ width: 100, height: 100 }, { width: 390, height: 735 });
  assert.ok(zoom > 0);
  assert.ok(100 * zoom <= 350);
});

test('arrastrar hacia arriba levanta la vista y hacia abajo la aplana', () => {
  assert.ok(orbitBy(inicial, 0, -40).tilt > inicial.tilt, 'arriba = más escorzo');
  assert.ok(orbitBy(inicial, 0, 40).tilt < inicial.tilt, 'abajo = hacia cenital');
});

test('arrastrar en horizontal gira el tablero en el sentido del ratón', () => {
  assert.ok(orbitBy(inicial, 50, 0).azimuth > 0);
  assert.ok(orbitBy(inicial, -50, 0).azimuth < 0);
  assert.equal(orbitBy(inicial, 50, 0).tilt, inicial.tilt, 'girar no toca la inclinación');
});

test('la inclinación supera los 60° y nunca se sale de sus topes', () => {
  // Permite bajar más de 60° para ver el tablero casi a ras, sin llegar a meterse bajo el suelo
  assert.ok(TILT_MAX > (60 * Math.PI) / 180, 'debe permitir inclinar más de 60°');
  assert.equal(orbitBy(inicial, 0, -100000).tilt, TILT_MAX);
  assert.equal(orbitBy(inicial, 0, 100000).tilt, 0);
  assert.equal(withTilt(inicial, 99).tilt, TILT_MAX);
  assert.equal(withTilt(inicial, -3).tilt, 0);
  assert.equal(withTilt(inicial, 'no es un número').tilt, 0);
});

test('cada pulsación de Q/E gira exactamente 45°', () => {
  assert.equal(rotateBy(inicial, 1).azimuth, AZIMUTH_STEP);
  assert.equal(rotateBy(inicial, -1).azimuth, -AZIMUTH_STEP);
  // Ocho pulsaciones dan la vuelta completa
  let vista = inicial;
  for (let i = 0; i < 8; i += 1) vista = rotateBy(vista, 1);
  assert.ok(Math.abs(vista.azimuth - Math.PI * 2) < 1e-9);
});

test('el HUD recibe grados enteros y un azimut siempre positivo', () => {
  assert.equal(Math.round(viewDegrees(inicial).tiltDeg), 26);
  assert.equal(viewDegrees({ tilt: 0, azimuth: -Math.PI / 2 }).azimuthDeg, 270);
  assert.equal(viewDegrees({ tilt: 0, azimuth: Math.PI / 2 }).azimuthDeg, 90);
});

test('en el móvil tu figura queda por encima del dock y sus avisos, también junto al borde', () => {
  const map = { width: 49, height: 33, gridSize: 1 };
  const viewport = { width: 390, height: 804 };
  const view = { azimuth: 0, tilt: 0.45 };
  const zoom = combatZoom(map, viewport, view);
  const hero = { x: 24.5, z: 31.5 };
  const target = combatFrame(map, viewport, hero, zoom, view);
  const y = viewport.height / 2 + (hero.z - target.z) * zoom * Math.cos(view.tilt);
  assert.ok(y <= viewport.height - 319 && y > 200, `queda en ${y}`);
});

test('screenDeltaToWorld es la inversa de projectBoardPoint incluso rotado e inclinado', () => {
  const view = { azimuth: Math.PI / 3, tilt: 0.55 };
  const zoom = 42;
  const target = { x: 10, z: 7 };
  const offset = { x: 120, y: -80 };
  const delta = screenDeltaToWorld(offset.x, offset.y, zoom, view);
  const projected = projectBoardPoint({ x: target.x + delta.dx, z: target.z + delta.dz }, target, zoom, view);
  assert.ok(Math.abs(projected.x - offset.x) < 1e-9);
  assert.ok(Math.abs(projected.y - offset.y) < 1e-9);
});

test('zoomTowardPoint mantiene quieto en pantalla el punto bajo el cursor', () => {
  const view = { azimuth: Math.PI / 4, tilt: 0.48 };
  const target = { x: 12, z: 9 };
  const currentZoom = 30;
  const nextZoom = 45;
  const cursor = { x: 140, y: -65 };
  const deltaBefore = screenDeltaToWorld(cursor.x, cursor.y, currentZoom, view);
  const worldUnderCursor = { x: target.x + deltaBefore.dx, z: target.z + deltaBefore.dz };
  const nextTarget = zoomTowardPoint(target, currentZoom, nextZoom, cursor, view);
  const projectedAfter = projectBoardPoint(worldUnderCursor, nextTarget, nextZoom, view);
  assert.ok(Math.abs(projectedAfter.x - cursor.x) < 1e-9);
  assert.ok(Math.abs(projectedAfter.y - cursor.y) < 1e-9);
});

test('panByDirection normaliza diagonales y sigue la orientación actual de la cámara', () => {
  const view = { azimuth: Math.PI / 2, tilt: 0 };
  const zoom = 40;
  const start = { x: 10, z: 10 };
  const right = panByDirection(start, 1, 0, 400, 0.1, zoom, view);
  const diagonal = panByDirection(start, 1, -1, 400, 0.1, zoom, view);
  const distRight = Math.hypot(right.x - start.x, right.z - start.z);
  const distDiag = Math.hypot(diagonal.x - start.x, diagonal.z - start.z);
  assert.ok(Math.abs(distRight - distDiag) < 1e-9, 'moverse en diagonal no acelera');
  // Con azimut 90°, ir a la derecha en pantalla avanza en −z
  assert.ok(right.z < start.z && Math.abs(right.x - start.x) < 1e-9);
});

test('clampCameraTarget acota el desplazamiento al margen del tablero', () => {
  const map = { width: 20, height: 15 };
  assert.deepEqual(clampCameraTarget({ x: -10, z: 30 }, map, 2), { x: -2, z: 17 });
  assert.deepEqual(clampCameraTarget({ x: 8, z: 6 }, map, 2), { x: 8, z: 6 });
});
