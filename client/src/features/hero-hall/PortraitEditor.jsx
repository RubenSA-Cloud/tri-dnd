import { useState } from 'react';
import CharacterAvatarPanel from '../../components/CharacterAvatarPanel.jsx';
import { uploadCharacterAvatar, generateCharacterAvatar, removeCharacterAvatar } from '../../lib/characterAvatar.js';
import { portraits } from './appearance.js';
import { useStudio } from './Studio.jsx';

export default function PortraitEditor({ hero, visual, onUpdate }) {
  const studio = useStudio();
  const [busy, setBusy] = useState(false);
  const [avatarError, setAvatarError] = useState('');
  const [framing, setFraming] = useState('full');
  const [draftCapture, setDraftCapture] = useState(null);

  async function avatarAction(action) {
    setBusy(true);
    setAvatarError('');
    try {
      const updated = await action();
      setDraftCapture(null);
      onUpdate(updated);
    } catch (error) {
      setAvatarError(error.message || 'No se pudo actualizar el retrato.');
    } finally {
      setBusy(false);
    }
  }

  function previewCapture(nextFraming = framing) {
    if (!studio?.catalog?.capturePortrait || !visual) return;
    setAvatarError('');
    try {
      const capture = studio.catalog.capturePortrait(visual, { framing: nextFraming });
      setFraming(nextFraming);
      setDraftCapture(capture);
    } catch (error) {
      setAvatarError(error.message || 'No se pudo capturar la miniatura 3D.');
    }
  }

  function confirmCapture() {
    if (!draftCapture) return;
    avatarAction(async () => {
      const blob = await draftCapture.toBlob();
      return uploadCharacterAvatar(hero.id, blob);
    });
  }

  const [placeholderUrl,placeholderFallbackUrl] = portraits({...hero,avatar_path:null});
  const canCapture = Boolean(studio?.catalog?.capturePortrait && visual && hero?.id);

  return (
    <section className="studio-portrait" aria-label="Retrato del personaje">
      <h3>Tu retrato</h3>
      <p>{hero.avatar_path ? 'Retrato personal' : 'Ilustración de referencia'} · Los cambios del retrato se guardan al momento.</p>
      {canCapture && (
        <div className="mb-3 rounded border border-gold/25 bg-night-950/40 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-bone/80">Retrato desde tu miniatura 3D</span>
            <div className="flex gap-1.5">
              <button type="button" disabled={busy} onClick={() => previewCapture('full')}
                className="rounded border border-gold/40 bg-gold/10 px-2.5 py-1 text-xs text-gold hover:bg-gold/20">
                Capturar cuerpo
              </button>
              <button type="button" disabled={busy} onClick={() => previewCapture('bust')}
                className="rounded border border-bone/20 bg-night-900/60 px-2.5 py-1 text-xs text-bone/80 hover:border-gold/40">
                Capturar rostro
              </button>
            </div>
          </div>
          {draftCapture && (
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <img src={draftCapture.dataUrl} alt="Vista previa de captura 3D" width="96" height="120"
                className="h-[120px] w-[96px] rounded border border-gold/40 object-cover" />
              <div className="flex flex-col gap-2">
                <p className="text-xs text-bone/70">Previsualización lista. Cancelar conserva tu retrato actual.</p>
                <div className="flex flex-wrap gap-2">
                  <button type="button" disabled={busy} onClick={confirmCapture}
                    className="rounded bg-gold px-3 py-1.5 text-xs font-medium text-night-950 hover:bg-gold/90">
                    {busy ? 'Guardando…' : 'Usar como retrato'}
                  </button>
                  <button type="button" disabled={busy} onClick={() => setDraftCapture(null)}
                    className="rounded border border-bone/25 px-3 py-1.5 text-xs text-bone/80 hover:border-bone/50">
                    Cancelar
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
      <CharacterAvatarPanel portraitMode avatarUrl={hero.avatar_path} placeholderUrl={placeholderUrl} placeholderFallbackUrl={placeholderFallbackUrl}
        editable busy={busy} error={avatarError}
        onUpload={file=>avatarAction(()=>uploadCharacterAvatar(hero.id,file))}
        onGenerate={options=>avatarAction(()=>generateCharacterAvatar(hero.id,options))}
        onRemove={()=>avatarAction(()=>removeCharacterAvatar(hero.id))} />
    </section>
  );
}
