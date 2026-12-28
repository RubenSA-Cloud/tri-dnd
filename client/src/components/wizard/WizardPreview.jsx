import { ABILITIES, SKILLS, abilityModifier, formatModifier, PRIMARY_ABILITY, DAMAGE_TYPE_NAMES } from '../../lib/dnd.js';
import { deriveWizardPreview, previewCharacter, wizardPortraitProgress, wizardPreviewDeltas } from '../../lib/wizardPreview.js';
import { creatorArt, creatorArtFallback, UNFORGED_PREVIEW_ART } from '../../lib/creatorArt.js';
import { saveStat, skillStat } from '../../lib/statGlossary.js';
import { hasChosenName } from '../../lib/wizard.js';
import StatTooltip from '../StatTooltip.jsx';
import { CreatorEmblem } from './CreatorSelection.jsx';

function Change({ from, to }) {
  if (from === to) return null;
  return <span className={`ml-1 font-mono text-[10px] ${to > from ? 'text-emerald-300' : 'text-amber-300'}`}>({formatModifier(to - from)})</span>;
}

function FormingPortrait({ char, character, raceName, classDisplayName, buildStage }) {
  const classIndex = character.class_index;
  const raceIndex = character.race_index;
  const avatar = char.avatar_path;
  const progress = wizardPortraitProgress({ stage: buildStage, classIndex, raceIndex, avatarPath: avatar });
  const artCategory = classIndex ? 'classes' : raceIndex ? 'races' : null;
  const artIndex = classIndex || raceIndex;
  const choiceArt = artCategory ? creatorArt(artCategory, artIndex) : UNFORGED_PREVIEW_ART;
  const image = avatar || choiceArt;
  const alt = avatar
    ? `Retrato de ${hasChosenName(char) ? char.name : 'tu personaje'}`
    : classIndex
      ? `Arquetipo visual de ${classDisplayName || classIndex}`
      : raceIndex
        ? `Origen visual de ${raceName || raceIndex}`
        : 'Figura de un héroe todavía por forjar';

  function artFallback(event) {
    const fallbacks = [choiceArt, artCategory ? creatorArtFallback(artCategory, artIndex) : null].filter(Boolean);
    let cursor = Number(event.currentTarget.dataset.fallbackCursor ?? 0);
    while (cursor < fallbacks.length) {
      const fallback = fallbacks[cursor];
      cursor += 1;
      event.currentTarget.dataset.fallbackCursor = String(cursor);
      if (!event.currentTarget.src.endsWith(fallback)) {
        event.currentTarget.src = fallback;
        return;
      }
    }
    event.currentTarget.hidden = true;
  }

  return (
    <div className="wizard-forming-portrait">
      <div className="sheet-art">
        <img key={image} src={image} alt={alt} onError={artFallback} width="640" height="800" fetchPriority="high" />
      </div>
      <div className="sheet-level"><span>Nivel</span><b>{character.level}</b></div>
      <div className="wizard-identity">
        {artCategory && <CreatorEmblem category={artCategory} index={artIndex} className="size-7 shrink-0 text-gold" />}
        <div>
          <p>{hasChosenName(char) ? char.name : 'Nuevo personaje'}</p>
          <span>{[raceName, classDisplayName].filter(Boolean).join(' · ') || 'Sin especie ni clase'}</span>
        </div>
      </div>
      <div className="wizard-portrait-progress" role="progressbar" aria-label="Construcción del retrato"
        aria-valuemin="0" aria-valuemax="100" aria-valuenow={progress}>
        <div style={{ width: progress + '%' }} />
      </div>
    </div>
  );
}

/** La ficha se anticipa con los espejos del cliente; el servidor sigue validando al guardar. */
export default function WizardPreview({
  char, classDisplayName, raceName, classDetail, raceDetail, classDetails, raceDetails, preview, buildStage = 0,
}) {
  if (!char) return null;
  const context = { classDetail, raceDetail, classDetails, raceDetails };
  const current = deriveWizardPreview(char, context);
  const anticipated = preview?.fields ? deriveWizardPreview(previewCharacter(char, preview.fields), context) : current;
  const changes = preview?.fields ? wizardPreviewDeltas(current, anticipated) : [];
  const anticipatedClassDetail = classDetails?.[anticipated.character.class_index] ?? classDetail;
  const primary = anticipatedClassDetail?.spellcasting?.spellcasting_ability?.index
    ?? PRIMARY_ABILITY[anticipated.character.class_index];
  const chosenSkills = SKILLS.filter((skill) => anticipated.character.skill_proficiencies.includes(skill.index));
  const otherSkills = SKILLS.filter((skill) => !anticipated.character.skill_proficiencies.includes(skill.index));

  function renderSkill(skill) {
    const abilityName = ABILITIES.find((ability) => ability.key === skill.ability)?.name;
    return (
      <div key={skill.index} className="flex min-w-0 items-center justify-between gap-2 py-1 text-xs">
        <StatTooltip {...skillStat(skill.name, abilityName)} className="min-w-0 text-bone/70">{skill.name}</StatTooltip>
        <span className="shrink-0 font-mono text-bone">{formatModifier(anticipated.skills[skill.index])}<Change from={current.skills[skill.index]} to={anticipated.skills[skill.index]} /></span>
      </div>
    );
  }

  return (
    <div className="wizard-stats" data-testid="wizard-preview">
      <FormingPortrait char={char} character={anticipated.character} raceName={raceName}
        classDisplayName={classDisplayName} buildStage={buildStage} />

      {preview && (
        <div role="status" className="border-l-2 border-gold/60 bg-gold/5 p-2.5 text-sm">
          <p className="font-medium text-gold">Si eliges {preview.label}</p>
          <p className="mt-1 leading-relaxed text-bone/75">{changes.length ? changes.slice(0, 7).join(' · ') : 'Sin cambios en estas estadísticas.'}</p>
          {changes.length > 7 && <p className="mt-1 text-[10px] text-bone/45">El resto de cambios aparece en la ficha de abajo.</p>}
        </div>
      )}

      <div className="wizard-vitals">
        {[['hp', 'PG', 'hp'], ['ac', 'CA', 'ca'], ['speed', 'Pies', 'velocidad']].map(([key, label, stat]) => (
          <div key={key}>
            <StatTooltip stat={stat} className="wizard-stat-label">{label}</StatTooltip>
            <p className="font-display text-2xl leading-tight text-gold" data-preview-stat={key}>{anticipated[key]}</p>
            <Change from={current[key]} to={anticipated[key]} />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-1.5">
        {ABILITIES.map(({ key, short }) => (
          <div key={key} data-preview-ability={key} data-primary={key === primary ? 'true' : undefined}
            className={`border p-1.5 text-center ${key === primary ? 'border-gold/35 bg-gold/5' : 'border-bone/10 bg-night-950/30'}`}>
            <StatTooltip stat={key} as="div" className="wizard-stat-label">{short}</StatTooltip>
            <span className="font-mono text-sm">{anticipated.abilities[key]}</span>
            <span className="ml-1 font-mono text-[10px] text-bone/50">{formatModifier(abilityModifier(anticipated.abilities[key]))}</span>
            <Change from={current.abilities[key]} to={anticipated.abilities[key]} />
          </div>
        ))}
      </div>

      <div>
        <p className="mb-1.5 wizard-caption">Salvaciones</p>
        <div className="grid grid-cols-3 gap-x-3 gap-y-1.5">
          {ABILITIES.map(({ key, name, short }) => (
            <div key={key} className="flex items-center justify-between gap-1 text-xs">
              <StatTooltip {...saveStat(name)} className={anticipated.character.save_proficiencies.includes(key) ? 'text-gold' : 'text-bone/50'}>{short}</StatTooltip>
              <span className="font-mono">{formatModifier(anticipated.saves[key])}<Change from={current.saves[key]} to={anticipated.saves[key]} /></span>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-bone/10 pt-3">
        <p className="mb-1 wizard-caption">Habilidades con competencia</p>
        {chosenSkills.length ? chosenSkills.map(renderSkill) : <p className="py-1 text-sm text-bone/70">Elegirás tus especialidades en Competencias.</p>}
        <details className="mt-1">
          <summary className="cursor-pointer py-1 text-[11px] text-bone/50 hover:text-gold">Otras habilidades ({otherSkills.length})</summary>
          <div className="mt-1">{otherSkills.map(renderSkill)}</div>
        </details>
      </div>

      <div className="border-t border-bone/10 pt-3">
        <StatTooltip term="Ataques con armas" desc="Suma este bono a 1d20 para atacar. El daño usa los dados del arma y el modificador de su característica, según las reglas de tu ficha." className="wizard-caption">Ataques con armas</StatTooltip>
        {!anticipated.attacks.length && <p className="mt-2 text-sm text-bone/70">Tu arsenal aparecerá al elegir el equipo.</p>}
        <div className="mt-2 space-y-2">
          {anticipated.attacks.map((attack) => {
            const previous = current.attacks.find((entry) => entry.key === attack.key);
            return (
              <div key={attack.key} className="rounded-md border border-bone/10 bg-night-950/40 p-2">
                <p className="flex items-start justify-between gap-2 text-xs"><span className="min-w-0 break-words text-bone/90">{attack.name}</span><span className="shrink-0 font-mono text-gold">{formatModifier(attack.bonus)}{previous && <Change from={previous.bonus} to={attack.bonus} />}</span></p>
                <p className="mt-1 text-[11px] text-bone/55">{attack.damage} {DAMAGE_TYPE_NAMES[attack.damageType] ?? attack.damageType}</p>
                <p className="mt-0.5 text-[9px] uppercase tracking-wide text-bone/35">{attack.equipped ? 'Empuñada' : 'En la mochila'}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
