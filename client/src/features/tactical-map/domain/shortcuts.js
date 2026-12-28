// Tabla central de atajos de la mesa. Vive aparte de los componentes porque un
// atajo tiene dos mitades que se desincronizan solas: la tecla que se pinta en
// el slot y la tecla que escucha el listener. Aquí solo hay una.
//
// Cubre el hotbar (Fase 3) y la cámara (Fase 4). Que las dos tablas vivan
// juntas es lo que permite comprobar de una vez que ninguna tecla está
// prometida dos veces.

/**
 * Acciones del hotbar: clave interna → tecla y etiqueta que se pinta.
 *
 * Los números empiezan por las ARMAS porque atacar es el verbo más repetido de
 * la mesa; las acciones del turno siguen a continuación. Q, E, F y R quedan
 * libres a propósito: son las de cámara (Fase 4).
 */
export const WEAPON_KEYS = ['1', '2', '3', '4'];

export const HOTBAR_KEYS = {
  correr: '5',
  esquivar: '6',
  destrabarse: '7',
  buscar: '8',
  ayudar: '9',
  // Los recursos de la clase, sea cual sea, por orden
  'clase-1': 'v',
  'clase-2': 'b',
  conjuros: 'c',
  inventario: 'i',
  ficha: 'h',
  notas: 'n',
  terminarTurno: ' ',
};

/**
 * Cámara. Manos en el teclado como en cualquier juego con vista táctica: girar
 * el tablero, encuadrar lo tuyo y graduar la inclinación sin ir al dock.
 * Una acción puede tener varias teclas (en un teclado español "+" exige Mayús,
 * así que "=" vale igual).
 */
export const CAMERA_KEYS = {
  rotarIzquierda: 'q',
  rotarDerecha: 'e',
  centrar: 'f',
  turno: 'g',
  inclinarMas: 'r',
  inclinarMenos: 't',
  acercar: ['+', '='],
  alejar: ['-'],
};

/**
 * Desplazamiento continuo de la cámara por teclado (WASD o flechas).
 * Se mantiene separado de `CAMERA_KEYS` porque se lee en estado continuo
 * (mantener pulsado) y no por pulsación única.
 */
export const CAMERA_PAN_KEYS = {
  arriba: ['w', 'arrowup'],
  abajo: ['s', 'arrowdown'],
  izquierda: ['a', 'arrowleft'],
  derecha: ['d', 'arrowright'],
};

/** ¿El elemento, o alguno que lo contiene, tiene contenido que desplazar? */
export function insideScrollable(element, styleOf = (node) => globalThis.getComputedStyle(node)) {
  for (let node = element; node && node.tagName !== 'BODY' && node.tagName !== 'HTML'; node = node.parentElement) {
    if (node.scrollHeight > node.clientHeight && /auto|scroll/.test(styleOf(node).overflowY)) return true;
  }
  return false;
}

/**
 * ¿Mueve esta tecla la cámara? WASD siempre; las flechas se quedan en el panel
 * con el que se está trabajando si tiene contenido que desplazar. Pulsar texto
 * no da el foco (el evento sale de `body`), así que entonces cuenta el último
 * sitio pulsado: volver a pulsar el tablero devuelve las flechas a la cámara.
 */
export function pansCamera(key, target, lastPressed, styleOf) {
  if (!Object.values(CAMERA_PAN_KEYS).some((keys) => keys.includes(key))) return false;
  if (!key.startsWith('arrow')) return true;
  const focused = target?.tagName && target.tagName !== 'BODY' && target.tagName !== 'HTML';
  const origin = focused ? target : lastPressed?.isConnected ? lastPressed : null;
  return !insideScrollable(origin, styleOf);
}

/** Tecla del arma en la posición `index` del hotbar, o null si ya no hay. */
export function weaponKey(index) {
  return WEAPON_KEYS[index] ?? null;
}

/** Cómo se escribe cada tecla en la interfaz (la primera, si tiene varias). */
export function keyLabel(key) {
  const first = Array.isArray(key) ? key[0] : key;
  if (first === ' ') return 'Espacio';
  return String(first ?? '').toUpperCase();
}

/**
 * ¿El evento viene de alguien escribiendo? El chat de la mesa está siempre a
 * un tabulador de distancia: un atajo de una sola letra no puede robarle las
 * pulsaciones a quien está escribiendo un mensaje.
 */
export function isTypingTarget(target) {
  if (!target) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName?.toLowerCase();
  return tag === 'input' || tag === 'textarea' || tag === 'select';
}

/**
 * Traduce un evento de teclado a la acción del hotbar que le corresponde, o
 * null si no toca ninguna. Los atajos con modificador (Ctrl+F del navegador,
 * Cmd+I…) se dejan pasar siempre: no son nuestros.
 *
 * @param bindings mapa acción → tecla (por defecto HOTBAR_KEYS)
 */
export function matchShortcut(event, bindings = HOTBAR_KEYS) {
  if (!event || event.ctrlKey || event.metaKey || event.altKey || event.repeat) return null;
  if (isTypingTarget(event.target)) return null;
  const pressed = event.key === ' ' || event.key === 'Spacebar' ? ' ' : event.key?.toLowerCase();
  if (!pressed) return null;
  return (
    Object.keys(bindings).find((action) => {
      const keys = bindings[action];
      return Array.isArray(keys) ? keys.includes(pressed) : keys === pressed;
    }) ?? null
  );
}
