import { starterShirts } from '../../../../shared/miniatureLooks.mjs';
import { useRef, useEffect, useState } from 'react';
import { baseSample, Sample, terrains, useStudio } from './Studio.jsx';
import { defaults, paints } from './palette.js';
import { garments } from './wardrobe.js';

export function Pedestals({ visual, choose }) {
  const {catalog,focus} = useStudio();
  const current = baseSample(visual).paint.base;
  const select = (key,value) => { focus('base'); choose(key,value); };
  return <>
    <div className="studio-tiles bases" role="group" aria-label="Terreno de la peana">
      {Object.entries(terrains).map(([base,title]) => (
        <button type="button" key={base} aria-label={'Peana · '+title} aria-pressed={base===current}
          onClick={()=>select('base',base)}>
          {catalog ? <Sample visual={baseSample(visual,base)} part="base" /> :
            <i style={{background:paints[base]}} />}
          {title}
        </button>
      ))}
    </div>
    <fieldset className="paint-swatches">
      <legend>Borde de la peana</legend>
      {Object.entries({auto:'A juego',gold:'Oro',silver:'Plata',copper:'Cobre',coal:'Carbón'}).map(([rim,label])=>
        <button key={rim} type="button" aria-label={'Borde · '+label} title={label}
          aria-pressed={(visual.paint.rim ?? 'auto')===rim} onClick={()=>select('rim',rim)}>
          <span style={{background:paints[rim] ?? 'linear-gradient(120deg,#e3b15b 50%,#c4cbd0 50%)'}} />
        </button>)}
    </fieldset>
    <p className="hero-muted">«A juego» sigue el metal del atuendo. En el tablero se simplifica el terreno y se oculta el borde.</p>
  </>;
}

export function Cuts({ visual, part, standard, setCut, cuts: providedCuts }) {
  const {catalog} = useStudio();
  const strip = useRef(null);
  const selected = visual.paint[part] ?? standard;
  useEffect(()=>{
    const list = strip.current;
    const active = list?.querySelector('[aria-pressed=true]');
    if (!active) return;
    const offset = active.getBoundingClientRect().left-list.getBoundingClientRect().left;
    if (offset<0 || offset+active.offsetWidth>list.clientWidth) {
      list.scrollLeft+=offset-(list.clientWidth-active.offsetWidth)/2;
    }
  },[selected,part,catalog]);
  if (!catalog) return null;
  const cuts = providedCuts ?? garments[part].cuts;
  // Retirar objetos que taparían la muestra. El visor principal conserva todo el equipo.
  const model = {...visual,primary:null,secondary:null};
  const paint = {...visual.paint,pack:'natural',book:undefined};
  // El orden de las claves también forma parte de la caché del catálogo.
  delete paint[part];
  return <div ref={strip} className="studio-tiles cuts" role="group" aria-label="Catálogo de cortes">
    {Object.entries(cuts).map(([cut,title])=>
      <button key={cut} type="button" aria-pressed={selected===cut}
        aria-label={'Corte · '+title} onClick={()=>setCut(cut)}>
        <Sample part={part} visual={{...model,
          ...(part==='chest' && Object.hasOwn(starterShirts,cut) && {armor:null,armorStyle:null}),
          paint:{...paint,[part]:cut}}} />
        {cut===standard ? '✦ ' : ''}{title}
      </button>)}
  </div>;
}

function Comparison({visual, name, labels}) {
  const {catalog} = useStudio();
  const model = {...defaults(visual), ...visual.paint};
  return <figure>
    <figcaption>{name}</figcaption>
    {catalog && <Sample visual={visual} />}
    <p>{labels[model.cloth]} · {labels[model.trim]} · {terrains[model.base]}</p>
  </figure>;
}

export function Favorites({visual, favorites, setFavorites, apply, labels, differences}) {
  const [name,setName] = useState('');
  const [choice,setIndex] = useState(0);
  const index = Math.min(choice,favorites.length-1);
  const favorite = favorites[index];
  const duplicate = favorites.some(set=>set.name.toLowerCase()===name.trim().toLowerCase());
  function add() {
    if (!name.trim() || duplicate || favorites.length>=6) return;
    setFavorites([...favorites,{name:name.trim(),paint:visual.paint}]);
    setIndex(favorites.length);
    setName('');
  }
  return <div className="studio-sets">
    <p className="hero-muted">Guarda hasta seis aspectos con su peana. El retrato y el inventario se mantienen al aplicar un conjunto.</p>
    {favorites.length<6 && <div className="studio-add">
      <input aria-label="Nombre del conjunto" maxLength={32} placeholder="Nombre del conjunto" value={name}
        onChange={event=>setName(event.target.value)} onKeyDown={event=>{
          if (event.key==='Enter') { event.preventDefault(); add(); }
        }} />
      <button type="button" onClick={add} disabled={!name.trim() || duplicate}>Añadir actual</button>
    </div>}
    {duplicate && <p role="alert">Ya hay un conjunto con ese nombre.</p>}
    <div className="studio-names">
      {favorites.map((set,i)=><button type="button" key={i} onClick={()=>setIndex(i)}
        aria-pressed={i===index}>{set.name}</button>)}
    </div>
    {favorite && <>
      <div className="studio-compare">
        <Comparison visual={visual} name="Actual" labels={labels} />
        <Comparison visual={{...visual,paint:favorite.paint}} name={favorite.name} labels={labels} />
      </div>
      <p className="hero-muted" aria-live="polite">{differences(visual.paint,favorite.paint)}</p>
      <div className="studio-buttons">
        <button type="button" onClick={()=>apply(favorite.paint)}>Aplicar conjunto</button>
        <button type="button" onClick={()=>{
          setFavorites(favorites.filter((_,i)=>i!==index));
          setIndex(0);
        }}>Quitar favorito</button>
      </div>
    </>}
  </div>;
}
