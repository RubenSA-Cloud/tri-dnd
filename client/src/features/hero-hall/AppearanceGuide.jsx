import { useLayoutEffect, useRef, useState } from 'react';
import { Crest, Sigil } from '../main-menu/GameArt.jsx';
import { useStudio, Sample } from './Studio.jsx';
import './guide.css';

const chapters = [
  ['Figura','Silueta','Elige la complexión, la estatura y la postura.'],
  ['Rasgos','Rostro','Empieza por la forma de la cara. Después ajusta los ojos y la nariz.'],
  ['Cabeza','Cabello y barba','Prueba un peinado y elige su color.'],
  ['Marcas','Señas de identidad','Añade pecas, cicatrices o pintura de guerra.'],
  ['Atuendo','Atuendo','Elige una pieza para verla de cerca.'],
  ['Pintura','Colores','Combina los tonos de la tela y el metal.'],
  ['Extras','Accesorios','Elige joyas o prepara el equipo de viaje.'],
  ['Armas','Armas y escudo','Decide cómo llevar el equipo de la ficha.'],
  ['Peana','Peana','Elige el terreno que pisará tu héroe y el acabado del borde.'],
  ['Revisión','Último vistazo','Gira la figura o vuelve a cualquier paso para retocar los detalles.'],
];

function itinerary(starter,visual) {
  const steps = chapters.filter(([key])=>{
    if (starter && ['Pintura','Extras','Armas'].includes(key)) return false;
    if (key==='Armas') return visual.primary || visual.secondary || visual.canShowBook;
    return true;
  });
  return steps.map(([key,title,tip])=>{
    if (key==='Atuendo' && starter) return [key,'Ropa base','Elige cómo viste tu personaje bajo la armadura.'];
    if (key==='Rasgos' && visual.race==='dragonborn') return [key,title,'Elige la cara, los ojos y la forma del hocico.'];
    if (key==='Cabeza' && visual.race==='dragonborn') return [key,'Cabeza','El dracónido conserva sus escamas y cuernos.'];
    if (key==='Cabeza' && !starter) return [key,'Cabello y tocado','Al elegir peinado se descubre la cabeza.'];
    return [key,title,tip];
  });
}

// El diálogo nativo mantiene el foco y aparta la navegación general del asistente.
export default function AppearanceGuide({ hero, visual, starter, viewer, tools, busy, onClose, save, error, children, onStep:open, returnStep }) {
  const {tab} = useStudio();
  const dialog = useRef(null);
  const title = useRef(null);
  const scroll = useRef(null);
  const [more,setMore] = useState(false);
  const rail = useRef(null);
  const list = itinerary(starter,visual);
  const index = list.findIndex(([id])=>id===tab);
  const favorites = tab==='Favoritos';
  const [,heading,tip] = list[index] ?? ['Favoritos','Favoritos','Compara tus conjuntos con el aspecto actual.'];
  const next = favorites ? null : list[index+1];
  const previous = list[index-1];
  const leave = starter ? 'Volver a Identidad' : 'Cancelar';
  const commit = starter ? 'Terminar aspecto' : 'Guardar miniatura';

  useLayoutEffect(()=>{
    const node=dialog.current;
    node.showModal();
    return ()=>node.close();
  },[]);
  useLayoutEffect(()=>{
    title.current.focus({preventScroll:true});
    scroll.current.scrollTop=0;
    rail.current.querySelector('[aria-current]')?.scrollIntoView({block:'nearest',inline:'nearest'});
  },[tab]);
  useLayoutEffect(()=>{
    const panel = scroll.current;
    const check = () => setMore(panel.scrollHeight - panel.clientHeight - panel.scrollTop > 12);
    const observer = new ResizeObserver(check);
    observer.observe(panel);
    observer.observe(panel.querySelector('fieldset'));
    panel.addEventListener('scroll',check);
    return ()=>{
      observer.disconnect();
      panel.removeEventListener('scroll',check);
    };
  },[]);

  return (
    <dialog ref={dialog} className="appearance-guide" aria-label="Diseñar aspecto"
      onCancel={e=>{ e.preventDefault(); if (!busy) onClose(); }}>
      <div className="guide-layout">
        <header className="guide-top">
          <div className="guide-identity"><Crest /><div>
            <span>Diseño de aspecto</span><strong>{hero.name || 'Tu personaje'}</strong>
          </div></div>
          <div className="guide-tools">{tools}</div>
          {!starter && next && <button type="button" className="guide-save" onClick={save} disabled={busy}
            aria-label={commit}>{busy ? 'Guardando…' : 'Guardar'}<span> miniatura</span></button>}
          <button type="button" className="guide-leave" onClick={onClose} disabled={busy} aria-label={leave}>
            <span>{leave}</span><b aria-hidden="true">×</b>
          </button>
        </header>
        <nav className="guide-path" aria-label="Pasos del aspecto" ref={rail}>
          {list.map(([id,text],i)=>
            <button type="button" key={id} aria-label={id==='Atuendo' && starter ? text : id}
              aria-current={tab===id ? 'step':undefined} onClick={()=>open(id)}>
              <b>{String(i+1).padStart(2,'0')}</b>
              <span>{id==='Atuendo' && starter ? text : id}</span>
            </button>)}
        </nav>
        {viewer}
        <section className="paint-workshop guide-panel" aria-label="Personalizar miniatura">
          <div className="guide-scroll" ref={scroll}>
            <h2 tabIndex="-1" ref={title}>
              <small>{favorites ? 'Colección' : 'Paso '+(index+1)+' de '+list.length}</small>
              {heading}
            </h2>
            <p className="guide-tip">{tip}</p>
            <fieldset disabled={busy}>{children}</fieldset>
          </div>
          <button type="button" className="guide-more" hidden={!more}
            onClick={()=>scroll.current.scrollBy(0,scroll.current.clientHeight*.8)}>
            Más opciones ↓
          </button>
          {error && <p role="alert">{error}</p>}
          <div className="guide-turn">
            {favorites ? <button type="button" onClick={()=>open(returnStep ?? 'Figura')}>Volver al paso</button> : <>
              <button type="button" aria-label="Paso anterior" disabled={!previous} onClick={()=>open(previous[0])}>
                <Sigil name="left" size={16}/>Anterior
              </button>
              {next && <button type="button" className="guide-next" onClick={()=>open(next[0])}>
                {next[0]==='Revisión' ? 'Revisar' : 'Siguiente'}<Sigil name="right" size={16}/>
              </button>}
            </>}
            {!next && !(starter && favorites) && <button type="button" className="guide-next"
              onClick={starter ? onClose : save} disabled={busy}>{busy ? 'Guardando…' : commit}</button>}
          </div>
        </section>
      </div>
    </dialog>
  );
}

export function TraitSamples({visual,field,options,value,choose}) {
  const {catalog} = useStudio();
  if (!catalog) return null;
  const body = field==='physique';
  const paint = {...visual.paint,head:'open',pack:'natural',book:undefined};
  delete paint[field];
  const model = {...visual,primary:null,secondary:null};
  if (body) {
    // Mismo encuadre y postura en toda la fila para comparar las siluetas.
    paint.pose='guard';
    paint.cloak='none';
    paint.shoulders='none';
    model.armor=null;
    model.armorStyle=null;
  }
  return (
    <div className={'studio-tiles guide-samples '+(body ? 'silhouettes' : 'faces')}>
      {Object.entries(options).map(([key,label])=>
        <button key={key} type="button" aria-pressed={key===value} aria-label={'Elegir '+label}
          onClick={()=>choose(field,key)}>
          <Sample part={body ? 'silhouette' : true} visual={{...model,paint:{...paint,[field]:key}}}/>
          {label}
        </button>)}
    </div>
  );
}
