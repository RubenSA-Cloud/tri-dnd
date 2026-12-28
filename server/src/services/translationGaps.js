// Huecos de traducción del compendio (#103): cruza las entradas sincronizadas
// con data/translations/es.json. Módulo puro, no toca la base de datos.

const hasText = (value) => (Array.isArray(value) ? value : [value]).some((text) => typeof text === 'string' && text.trim());

/**
 * `entries`: [{ category, idx, data }] con `data` ya parseado.
 * `translations`: contenido de es.json ({ categoría: { índice: { name, desc? } } }).
 * Devuelve una fila por categoría con los índices de cada hueco:
 * - `withoutName`: la clave no existe o no tiene nombre.
 * - `withoutDesc`: el SRD trae `desc` en inglés y la traducción no la cubre.
 * - `orphans`: claves de es.json que no están en el compendio.
 */
export function translationGaps(entries, translations, categories) {
  return categories.map((category) => {
    const translated = translations[category] ?? {};
    const own = entries.filter((entry) => entry.category === category);
    const known = new Set(own.map(({ idx }) => idx));
    return {
      category,
      total: own.length,
      withoutName: own.filter(({ idx }) => !hasText(translated[idx]?.name)).map(({ idx }) => idx),
      withoutDesc: own.filter(({ idx, data }) => hasText(data?.desc) && !hasText(translated[idx]?.desc)).map(({ idx }) => idx),
      orphans: Object.keys(translated).filter((idx) => !known.has(idx)),
    };
  });
}
