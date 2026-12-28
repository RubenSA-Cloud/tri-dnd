import { useState } from 'react';
import CharacterAvatarPanel from '../../components/CharacterAvatarPanel.jsx';
import { uploadCharacterAvatar, generateCharacterAvatar, removeCharacterAvatar } from '../../lib/characterAvatar.js';
import { portraits } from './appearance.js';

export default function PortraitEditor({ hero, onUpdate }) {
  const [busy, setBusy] = useState(false);
  const [avatarError, setAvatarError] = useState('');
  async function avatarAction(action) {
    setBusy(true);
    setAvatarError('');
    try { const updated = await action(); onUpdate(updated); }
    catch (error) { setAvatarError(error.message || 'No se pudo actualizar el retrato.'); }
    finally { setBusy(false); }
  }
  const [placeholderUrl,placeholderFallbackUrl] = portraits({...hero,avatar_path:null});
  return (
    <section className="studio-portrait" aria-label="Retrato del personaje">
      <h3>Tu retrato</h3>
      <p>{hero.avatar_path ? 'Retrato personal' : 'Ilustración de referencia'} · Los cambios del retrato se guardan al momento.</p>
      <CharacterAvatarPanel portraitMode avatarUrl={hero.avatar_path} placeholderUrl={placeholderUrl} placeholderFallbackUrl={placeholderFallbackUrl}
        editable busy={busy} error={avatarError}
        onUpload={file=>avatarAction(()=>uploadCharacterAvatar(hero.id,file))}
        onGenerate={options=>avatarAction(()=>generateCharacterAvatar(hero.id,options))}
        onRemove={()=>avatarAction(()=>removeCharacterAvatar(hero.id))} />
    </section>
  );
}
