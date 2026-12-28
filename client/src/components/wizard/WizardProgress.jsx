import { Sigil } from '../../features/main-menu/GameArt.jsx';
import { HudIcon } from '../../features/tactical-map/icons/HudIcon.jsx';

const sigils = { campana: 'map', raza: 'hero', caracteristicas: 'die', equipo: 'chest', resumen: 'book' };
const icons = { clase: 'melee', competencias: 'area', conjuros: 'conjuros', identidad: 'notas' };

export default function WizardProgress({ steps, current, onJump, busy }) {
  return <nav className="wizard-progress" aria-label="Progreso de creación">
    <p className="sr-only" aria-live="polite">Paso {current + 1} de {steps.length}: {steps[current].label}</p>
    <div className="wizard-caption"><span>Tu camino</span><span>{current + 1} / {steps.length}</span></div>
    <ol>
      {steps.map(({ id, label, status }, i) => <li key={id}>
        <button type="button" disabled={busy || status === 'locked'} onClick={() => onJump(i)} aria-label={label}
          aria-current={i === current ? 'step' : undefined} title={label} data-status={status}>
          {sigils[id] ? <Sigil name={sigils[id]} size={20} /> : <HudIcon name={icons[id]} />}
          <span>{label}</span>
          {status === 'done' && <small aria-hidden="true">✓</small>}
          {status === 'error' && <small aria-hidden="true">!</small>}
        </button>
      </li>)}
    </ol>
  </nav>;
}
