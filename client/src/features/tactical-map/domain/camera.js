// Orientación de la cámara táctica: hacia dónde mira y cuánto se inclina.
//
// La geometría vive aquí y no dentro del componente porque es lo que puede
// romperse sin que se note en una captura: que la inclinación se pase de rosca
// y la cámara acabe bajo el suelo, o que arrastrar hacia arriba incline al
// revés. El componente solo traduce gestos a estas dos funciones.

export const TILT_INITIAL = (26 * Math.PI) / 180;
export const TILT_MAX = (78 * Math.PI) / 180; // 78°: permite bajar más de 60° sin rasar ni atravesar el suelo
export const AZIMUTH_STEP = Math.PI / 4; // 45° por pulsación de Q/E
export const MIN_ZOOM = 8;
export const MAX_ZOOM = 120;
export const PAN_SPEED_PX = 520; // píxeles de pantalla por segundo al mover con WASD/flechas
export const PAN_BOOST_MULTIPLIER = 1.9; // multiplicador al mantener Shift

// Sensibilidad del arrastre, en radianes por píxel.
const ORBIT_AZIMUTH = 0.006;
const ORBIT_TILT = 0.005;

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

/** Acota el objetivo de cámara a los límites del tablero con un margen cómodo. */
export function clampCameraTarget(target, map, margin = 2) {
  const width = Math.max(Number(map?.width) || 0, 0);
  const height = Math.max(Number(map?.height) || 0, 0);
  return {
    x: clamp(target.x, -margin, width + margin),
    z: clamp(target.z, -margin, height + margin),
  };
}

/**
 * Convierte un desplazamiento en píxeles de pantalla `(dx, dy)` a unidades de
 * mundo sobre el suelo, respetando el zoom, el azimut y el escorzo `cos(tilt)`.
 * Es la inversa exacta de `projectBoardPoint`.
 */
export function screenDeltaToWorld(dx, dy, zoom, view = { tilt: TILT_INITIAL, azimuth: 0 }) {
  if (!Number.isFinite(zoom) || zoom <= 0) return { dx: 0, dz: 0 };
  const cosT = Math.max(Math.cos(view.tilt ?? 0), 0.1);
  const u = dx / zoom;
  const v = dy / (zoom * cosT);
  const cosA = Math.cos(view.azimuth ?? 0);
  const sinA = Math.sin(view.azimuth ?? 0);
  return {
    dx: u * cosA + v * sinA,
    dz: -u * sinA + v * cosA,
  };
}

/**
 * Calcula el nuevo objetivo de cámara para que el punto del tablero situado
 * bajo `screenOffset` (píxeles desde el centro del canvas) permanezca quieto
 * al cambiar de `currentZoom` a `nextZoom`.
 */
export function zoomTowardPoint(target, currentZoom, nextZoom, screenOffset, view = { tilt: TILT_INITIAL, azimuth: 0 }) {
  if (!screenOffset || !Number.isFinite(currentZoom) || !Number.isFinite(nextZoom) || currentZoom <= 0 || nextZoom <= 0) {
    return { x: target.x, z: target.z };
  }
  const factor = 1 - currentZoom / nextZoom;
  if (Math.abs(factor) < 1e-9) return { x: target.x, z: target.z };
  const shift = screenDeltaToWorld(screenOffset.x, screenOffset.y, currentZoom, view);
  return {
    x: target.x + shift.dx * factor,
    z: target.z + shift.dz * factor,
  };
}

/**
 * Desplaza el objetivo de cámara según una dirección de pantalla `(dirX, dirY)`
 * (por ejemplo, WASD o flechas): normaliza diagonales y mantiene una velocidad
 * constante en píxeles de pantalla independientemente del zoom o la rotación.
 */
export function panByDirection(
  target,
  dirX,
  dirY,
  speedPx,
  deltaSeconds,
  zoom,
  view = { tilt: TILT_INITIAL, azimuth: 0 }
) {
  const len = Math.hypot(dirX, dirY);
  if (len === 0 || !Number.isFinite(deltaSeconds) || deltaSeconds <= 0) {
    return { x: target.x, z: target.z };
  }
  const step = speedPx * deltaSeconds;
  const shift = screenDeltaToWorld((dirX / len) * step, (dirY / len) * step, zoom, view);
  return {
    x: target.x + shift.dx,
    z: target.z + shift.dz,
  };
}

// Encuadre inicial según la superficie disponible: el tablero entra entre la
// iniciativa y el hotbar incluso en móvil. Girar y hacer zoom sigue siendo libre.
export function fitBoardZoom(map, viewport, view = { tilt: TILT_INITIAL, azimuth: 0 }) {
  const mobile = viewport.width < 768;
  const usableWidth = Math.max(160, viewport.width - (mobile ? 40 : 200));
  const usableHeight = Math.max(160, viewport.height - (mobile ? 340 : 260));
  const width = Math.max(Number(map.width) || 1, 1);
  const height = Math.max(Number(map.height) || 1, 1);
  const cos = Math.abs(Math.cos(view.azimuth));
  const sin = Math.abs(Math.sin(view.azimuth));
  const projectedWidth = width * cos + height * sin;
  const projectedHeight = (width * sin + height * cos) * Math.cos(view.tilt) + 1;
  return Math.min(usableWidth / projectedWidth, usableHeight / projectedHeight, 85);
}

// En combate encuadramos al actor y su entorno inmediato. En mapas
// pequeños conservamos la vista completa si ya tiene más detalle.
export function combatZoom(map, viewport, view) {
  const pixels = Math.min(54, viewport.width / 11, viewport.height / 13);
  return Math.min(MAX_ZOOM, Math.max(fitBoardZoom(map, viewport, view), pixels / (map.gridSize || 1)));
}

// Al comenzar junto a un borde dejamos más espacio hacia el interior
// del tablero. Los márgenes protegen al actor del dock y la iniciativa.
export function combatFrame(map, viewport, point, zoom, view) {
  const { width, height } = viewport;
  const dx = (map.width / 2 - point.x) * zoom;
  const dz = (map.height / 2 - point.z) * zoom;
  const cos = Math.cos(view.azimuth);
  const sin = Math.sin(view.azimuth);
  const horizontal = Math.max(0, width / 2 - (width < 1024 ? 100 : 225));
  const vertical = Math.max(0, height / 2 - 248) / Math.cos(view.tilt);
  // En el móvil el dock ocupa más filas y encima lleva los avisos del turno.
  const below = Math.max(0, height / 2 - (width < 768 ? 320 : 248)) / Math.cos(view.tilt);
  const x = clamp(dx * cos - dz * sin, -horizontal, horizontal);
  const z = clamp(dx * sin + dz * cos, -below, vertical);
  return { x: point.x + (x * cos + z * sin) / zoom, z: point.z + (z * cos - x * sin) / zoom };
}

/** Dónde cae un punto del suelo en pantalla, en píxeles desde su centro. */
export function projectBoardPoint(point, target, zoom, view) {
  const dx = point.x - target.x;
  const dz = point.z - target.z;
  const cos = Math.cos(view.azimuth);
  const sin = Math.sin(view.azimuth);
  return { x: (dx * cos - dz * sin) * zoom, y: (dx * sin + dz * cos) * Math.cos(view.tilt) * zoom };
}

/**
 * Órbita por arrastre: horizontal gira el tablero, vertical lo inclina.
 * Arrastrar hacia arriba levanta la vista (más escorzo), como en cualquier
 * juego con cámara táctica.
 */
export function orbitBy(view, dx, dy) {
  return {
    azimuth: view.azimuth + dx * ORBIT_AZIMUTH,
    tilt: clamp(view.tilt - dy * ORBIT_TILT, 0, TILT_MAX),
  };
}

/** Giro por pasos del dock y de Q/E. */
export function rotateBy(view, dir) {
  return { ...view, azimuth: view.azimuth + AZIMUTH_STEP * (dir === -1 ? -1 : 1) };
}

/** Inclinación fijada por el dock (en radianes), con el mismo tope. */
export function withTilt(view, tilt) {
  return { ...view, tilt: clamp(Number(tilt) || 0, 0, TILT_MAX) };
}

/** El ángulo que enseña el HUD: grados enteros y azimut normalizado a 0–359. */
export function viewDegrees(view) {
  const azimuth = ((view.azimuth * 180) / Math.PI) % 360;
  return {
    tiltDeg: (view.tilt * 180) / Math.PI,
    azimuthDeg: azimuth < 0 ? azimuth + 360 : azimuth,
  };
}
