import { hasBook, visibleGear } from '../../../../shared/miniatureGear.mjs';
import { creatorArt, creatorArtFallback, UNFORGED_PREVIEW_ART } from '../../lib/creatorArt.js';
import { isTwoHanded, SLOT_LABELS } from '../../lib/equipment.js';


export function portraits(hero) {
  const sources = [hero.avatar_path];
  if (hero.class_index) sources.push(creatorArt('classes', hero.class_index));
  else if (hero.race_index) sources.push(creatorArt('races', hero.race_index));
  else sources.push(UNFORGED_PREVIEW_ART);
  sources.push(hero.class_index ? creatorArtFallback('classes', hero.class_index) : creatorArtFallback('races', hero.race_index));
  return [...new Set(sources.filter(Boolean))];
}

export function appearance(hero) {
  const models = hero.inventory ? visibleGear(hero.inventory) : hero.visual ?? {};
  const shapes = { armadura:'armor', escudo:'shield', 'mano-principal':models.primary, 'mano-secundaria':models.secondary };
  const gear = Object.entries(SLOT_LABELS).flatMap(([slot, label]) => {
    const item = hero.inventory?.find((entry) => entry.slot === slot);
    if (!item) return [];
    return [{ slot, label: isTwoHanded(item.weapon) ? 'Dos manos' : label,
      name: item.name, model: shapes[slot], category: item.armor?.category }];
  });
  return {
    gear,
    visual: {
      race: hero.race_index || hero.visual?.race || 'human', style: hero.class_index ?? hero.visual?.style,
      ...models, secondary: models.secondary ?? undefined,
      canShowBook: hasBook(hero.inventory),
      paint: hero.miniature ?? hero.visual?.paint ?? {},
    },
  };
}
