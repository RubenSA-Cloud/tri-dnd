import { useState } from 'react';
import { ALIGNMENTS } from '../../lib/dnd.js';
import { uploadCharacterAvatar, generateCharacterAvatar, removeCharacterAvatar } from '../../lib/characterAvatar.js';
import { creatorArt, creatorArtFallback, UNFORGED_PREVIEW_ART } from '../../lib/creatorArt.js';
import CharacterAvatarPanel from '../CharacterAvatarPanel.jsx';
import { inputClass, labelClass, labelTextClass } from './styles.js';
import { hasChosenName, PLACEHOLDER_NAME } from '../../lib/wizard.js';
import { Showcase, supportsFigure } from '../../features/hero-hall/HeroHall.jsx';
import { PaintControls } from '../../features/hero-hall/Workshop.jsx';
import { appearance } from '../../features/hero-hall/appearance.js';

function MiniatureEditor({ char, patch }) {
  const [rear,setRear] = useState(false);
  const [closeUp, setCloseUp] = useState(false);
  // La proyección visual del servidor corresponde a la última carga. El borrador
  // ya puede tener otra especie, clase o equipo aunque aún no se haya guardado.
  const { race_index, class_index, inventory, miniature } = char;
  const look = appearance({ race_index, class_index, inventory, miniature });
  return (
    <section className="wizard-miniature" aria-label="Personalizar miniatura">
      <h3>Tu miniatura</h3>
      <p>El aspecto se guarda con el borrador y no cambia tus estadísticas.</p>
      {!supportsFigure() && <p>Este dispositivo muestra el retrato en lugar de la vista 3D.</p>}
      <div className="wizard-workbench">
        <Showcase rear={rear} hero={char} look={look} editing closeUp={closeUp} setCloseUp={setCloseUp} />
        <div className="paint-workshop">
          <PaintControls webGL={supportsFigure()} setRear={setRear} visual={look.visual} setCloseUp={setCloseUp} setPaint={(miniature) => patch({ miniature })} />
        </div>
      </div>
    </section>
  );
}

export default function StepIdentidad({ char, patch, errors }) {
  const [busy, setBusy] = useState(false);
  const [avatarError, setAvatarError] = useState('');
  async function avatarAction(action) {
    setBusy(true);
    setAvatarError('');
    try { const updated = await action(); patch({ avatar_path: updated.avatar_path }); }
    catch (error) { setAvatarError(error.message || 'No se pudo actualizar el retrato.'); }
    finally { setBusy(false); }
  }
  const portraitCategory = char.class_index ? 'classes' : char.race_index ? 'races' : null;
  const portraitIndex = char.class_index || char.race_index;
  const placeholderUrl = portraitCategory ? creatorArt(portraitCategory, portraitIndex) : UNFORGED_PREVIEW_ART;
  const placeholderFallbackUrl = portraitCategory ? creatorArtFallback(portraitCategory, portraitIndex) : null;
  return (
    <div className="space-y-5">
      <label className={labelClass}>
        <span className={labelTextClass}>Nombre (obligatorio)</span>
        <input value={char.name === PLACEHOLDER_NAME ? '' : char.name ?? ''} maxLength={60} onChange={(e) => patch({ name: e.target.value, wizard_data: { ...char.wizard_data, identityName: e.target.value } })}
          required placeholder="¿Cómo se llamará tu héroe?" className={`${inputClass} font-display text-lg`}
          aria-invalid={Boolean(errors.name)} aria-describedby="wizard-name-help" />
        <span id="wizard-name-help" className={`text-xs ${errors.name ? 'text-red-300' : 'text-bone/50'}`}>
          {errors.name || 'Tu grupo verá este nombre en la mesa y en las tiradas.'}
        </span>
      </label>
      <MiniatureEditor char={char} patch={patch} />
      <section className="rounded-md border border-gold/20 bg-black/15 p-4" aria-label="Retrato del personaje">
        <p className="mb-3 font-display text-sm text-gold">Tu retrato</p>
        <CharacterAvatarPanel avatarUrl={char.avatar_path} placeholderUrl={placeholderUrl} placeholderFallbackUrl={placeholderFallbackUrl}
          editable busy={busy} error={avatarError}
          onUpload={(file) => avatarAction(() => uploadCharacterAvatar(char.id, file))}
          onGenerate={(options) => avatarAction(() => generateCharacterAvatar(char.id, options))}
          onRemove={() => avatarAction(() => removeCharacterAvatar(char.id))} />
        <p className="mt-3 text-xs text-bone/50">Sube una imagen o genera un retrato. También puedes hacerlo más adelante.</p>
      </section>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={labelClass}><span className={labelTextClass}>Pronombres (opcional)</span>
          <input value={char.pronouns ?? ''} onChange={(e) => patch({ pronouns: e.target.value })} placeholder="Ella, él, elle…" className={inputClass} /></label>
        <label className={labelClass}><span className={labelTextClass}>Alineamiento (opcional)</span>
          <select value={char.alignment ?? ''} onChange={(e) => patch({ alignment: e.target.value })} className={inputClass}>
            <option value="">Sin definir</option>{ALIGNMENTS.map((a) => <option key={a} value={a}>{a}</option>)}
          </select></label>
      </div>
      <label className={labelClass}><span className={labelTextClass}>Trasfondo narrativo (opcional)</span>
        <input value={char.background ?? ''} onChange={(e) => patch({ background: e.target.value })} placeholder="Una antigua guardiana, un viajero sin hogar…" className={inputClass} />
        <span className="text-xs text-bone/50">Forma parte de tu historia; no concede competencias ni equipo.</span></label>
      <label className={labelClass}><span className={labelTextClass}>Notas iniciales (opcional)</span>
        <textarea value={char.notes ?? ''} onChange={(e) => patch({ notes: e.target.value })} rows={4} placeholder="¿Qué busca? ¿A quién dejó atrás? ¿Por qué se unió al grupo?" className={`${inputClass} resize-y`} /></label>
    </div>
  );
}
export function validateIdentidad(char) {
  if (char.name?.length > 60) return { name: 'Usa como máximo 60 caracteres para el nombre.' };
  return hasChosenName(char) ? {} : { name: 'Escribe un nombre: es lo que verá tu grupo en la mesa y en las tiradas.' };
}
