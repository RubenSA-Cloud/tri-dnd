import { starterShirts, hairstyles } from '../../../../shared/miniatureLooks.mjs';
import { useId, useState } from 'react';
import { useStudio, terrains, Sample } from './Studio.jsx';
import AppearanceGuide, { TraitSamples } from './AppearanceGuide.jsx';
import { Cuts, Pedestals, Favorites } from './Collections.jsx';
import { variation, randomShirt } from './variations.js';
import { Sigil } from '../main-menu/GameArt.jsx';
import { api } from '../../api.js';
import { defaults, paints, paintModel } from './palette.js';
import { classDetails } from '../../../../shared/classDetails.mjs';
import { CLASS_NAMES } from '../../lib/dnd.js';
import { garments, garmentDyes, classStyle, resetWardrobe, starterPaint } from './wardrobe.js';

const labels = {
  natural: 'Natural', hazel: 'Avellana', emerald: 'Esmeralda', azure: 'Azul',
  amber: 'Ámbar', violet: 'Violeta', ice: 'Hielo', ruby: 'Rubí',
  ivory: 'Marfil', sand: 'Arena', umber: 'Siena', ebony: 'Ébano', jade: 'Jade', ash: 'Ceniza',
  copper: 'Cobre', wine: 'Granate', coal: 'Carbón', chestnut: 'Castaño', auburn: 'Caoba',
  wheat: 'Trigo', silver: 'Plata', snow: 'Nieve', pine: 'Pino', sea: 'Mar', indigo: 'Índigo',
  ochre: 'Ocre', gold: 'Oro', slate: 'Pizarra', moss: 'Musgo', class: 'De clase',
};
const groups = {
  Figura: [
    ['height','Estatura', { short: 'Baja', normal: 'Media', tall: 'Alta' }],
    ['physique','Complexión', { slim: 'Delgada', regular: 'Media', stout: 'Robusta', athletic: 'Atlética', broad: 'Corpulenta', curvy: 'Curvilínea' }],
    ['skin','Piel',['ivory','sand','umber','ebony','jade','ash','copper','wine']],
    ['pose','Pose',{ guard:'Guardia', advance:'Avance', rest:'Reposo' }],
  ],
  Rasgos: [
    ['age','Edad aparente',{ natural:'Adulta', young:'Joven', mature:'Madura', elder:'Anciana' }],
    ['expression','Expresión',{ natural:'Serena', smile:'Sonrisa', smirk:'Pícara', stern:'Severa', worried:'Preocupada' }],
    ['face','Cara',{ natural:'Natural', round:'Redonda', square:'Cuadrada', long:'Alargada', heart:'Corazón', angular:'Angulosa' }],
    ['eyes','Ojos',{ natural:'Naturales', round:'Redondos', almond:'Almendrados', narrow:'Entrecerrados', downturned:'Caídos' }],
    ['nose','Nariz',{ natural:'Natural', fine:'Fina', broad:'Ancha', snub:'Respingona', aquiline:'Aguileña', button:'De botón' }],
    ['eyeColor','Iris',['natural','hazel','emerald','azure','amber','violet','ice','ruby']],
  ],
  Marcas: [
    ['scar','Cicatriz',{ natural:'Ninguna', brow:'Sobre el ojo', cheek:'Mejilla', claw:'Zarpazo' }],
    ['tattoo','Tatuaje',{ natural:'Ninguno', rune:'Runa', moon:'Luna', stars:'Constelación' }],
    ['freckles','Pecas',{ natural:'De especie', off:'Sin pecas', light:'Discretas', dense:'Abundantes' }],
    ['warpaint','Pintura facial',{ natural:'Ninguna', stripe:'Diagonal', claws:'Tres trazos', eyes:'Antifaz', sun:'Sol' }],
    ['ink','Pigmento',['wine','coal','ivory','sea','indigo','ochre','pine','copper']],
  ],
  Cabeza: [
    ['patch','Parche',{ natural:'Sin parche', left:'Ojo izquierdo', right:'Ojo derecho' }],
    ['head','Cabeza',{ auto:'Automática', open:'Descubierta', helmet:'Casco nasal', visor:'Yelmo cerrado', plume:'Con penacho', hood:'Capucha', cowl:'Embozada', mask:'Máscara' }],
    ['hair','Peinado',hairstyles],
    ['beard','Barba',{ none:'Sin barba', short:'Corta', long:'Larga' }],
    ['hairColor','Cabello',['coal','chestnut','auburn','wheat','silver','snow']],
  ],
  Atuendo: [],
  Extras: [
    ['earrings','Pendientes',{ natural:'De especie', off:'Ninguno', stud:'Botón', ring:'Aros', drop:'Lágrimas' }],
    ['crown','Corona',{ natural:'Ninguna', diadem:'Diadema', royal:'Real', laurel:'Laurel' }],
    ['necklace','Collar',{ natural:'Ninguno', amulet:'Amuleto', torc:'Torques', beads:'Cuentas' }],
    ['gem','Gema',['emerald','azure','amber','violet','ice','ruby']],
  ],
  Armas: [],
  Pintura: [
    ['cloth','Tela',['class','wine','pine','sea','indigo','ochre','ivory','coal']],
    ['trim','Metal',['gold','silver','copper']],
  ],
};

function differences(current,saved) {
  const names = Object.fromEntries(Object.values(groups).flat().map(([key,title])=>[key,title]));
  Object.assign(names,{base:'Peana',rim:'Borde',pack:'Mochila',pouches:'Bolsas',carry:'Armas',quiver:'Carcaj',
    shieldStyle:'Escudo',shieldDye:'Escudo',book:'Grimorio'});
  const changes = new Set();
  for (const key of new Set([...Object.keys(current),...Object.keys(saved)])) {
    if (current[key]!==saved[key]) changes.add(names[key] ?? garments[key.replace(/Dye$/,'')]?.title ?? classDetails[key]?.title);
  }
  return changes.size ? 'Cambios · '+[...changes].join(', ') : 'El aspecto coincide con el actual.';
}

// Se puede recorrer cada variante sin volver a abrir la lista.
function Choice({ title, options, value, onChange }) {
  const id = useId();
  const values = Object.keys(options);
  const move = (delta) => onChange(values[(values.indexOf(value)+delta+values.length)%values.length]);
  return (
    <div className="paint-choice">
      <label htmlFor={id}>{title}</label>
      <button type="button" aria-label={title + ' anterior'} onClick={() => move(-1)}><Sigil name="left" size={16} /></button>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
        {Object.entries(options).map(([key,name]) => <option key={key} value={key}>{name}</option>)}
      </select>
      <button type="button" aria-label={title + ' siguiente'} onClick={() => move(1)}><Sigil name="right" size={16} /></button>
    </div>
  );
}

const icons = {
  chest:'M8 3 3 5l2 5 2 1-1 9 6 2 6-2-1-9 2-1 2-5-5-2q-4 5-8 0ZM6 10l6 3 6-3M12 13v8',
  shoulders:'M3 15Q2 6 12 4q10 2 9 11L12 19ZM3 12l9 4 9-4M5 16v3l7 3 7-3v-3M12 4v8',
  collar:'M3 4l9 4 9-4-1 11-8 6-8-6ZM4 8l8 5 8-5M4 12l8 5 8-5',
  cloak:'M8 4h8l6 16-6-1-4 2-4-2-6 1ZM8 4q4-4 8 0M11 8 8 19m6-10 2 10',
  cuffs:'M4 5l8-2 8 2-3 15-5 2-5-2ZM5 9l7-2 7 2M7 17l5 2 5-2M12 7v12',
  belt:'M2 8h6m8 0h6v8h-6M8 16H2V8m6-2h8v12H8ZM12 12h5M5 12h.2M19 12h.2',
  skirt:'M6 4h12l4 14-7 2-3 2-3-2-7-2ZM6 7h12M9 7 8 17l4 5 4-5-1-10',
  boots:'M6 3h10l-2 9 6 4 1 4H5l1-8ZM5 7h11M6 10h8M5 17h15',
};

function Armory({ visual,choose }) {
  const { primary,secondary,paint={},canShowBook } = visual;
  const weapons=[primary,secondary].filter(kind=>kind && kind!=='shield');
  const shield=secondary==='shield';
  return (
    <div className="wardrobe">
      {weapons.length>0 && <>
        <Choice title="Armas" value={paint.carry ?? 'auto'} onChange={value=>choose('carry',value)}
          options={{auto:'Según pose',hand:'En mano',stowed:'Guardadas'}} />
        <p className="hero-muted">Con «Según pose» las armas se guardan al elegir Reposo.</p>
      </>}
      {weapons.includes('bow') && <Choice title="Carcaj" value={paint.quiver ?? 'show'}
        options={{show:'Visible',hide:'Oculto'}} onChange={value=>choose('quiver',value)} />}
      {canShowBook && <Choice title="Grimorio" value={paint.book ?? 'auto'}
        options={{auto:'Oculto',show:'Al cinto'}} onChange={value=>choose('book',value)} />}
      {shield && <>
        <Choice title="Escudo" value={paint.shieldStyle ?? 'auto'} onChange={value=>choose('shieldStyle',value)}
          options={{auto:'Redondo',kite:'De lágrima',tower:'Rectangular'}} />
        <fieldset className="paint-swatches">
          <legend>Escudo · {labels[paint.shieldDye] ?? 'A juego'}</legend>
          {['auto',...garmentDyes].map(color=>{
            const name=labels[color] ?? 'A juego';
            return <button type="button" key={color} title={name} aria-label={'Escudo · '+name}
              aria-pressed={(paint.shieldDye ?? 'auto')===color} onClick={()=>choose('shieldDye',color)}>
              <span style={{background:paints[color] ?? paintModel(visual).dye}} />
            </button>;
          })}
        </fieldset>
      </>}
      {!weapons.length && !shield && <p className="hero-muted">Equipa un arma o un escudo en la ficha para personalizar cómo se lleva.</p>}
      <p className="hero-muted">Los cascos se eligen en «Cabeza» y el acabado de la armadura en «Atuendo».</p>
    </div>
  );
}

function ClassDetails({ visual, choose, setRear, webGL }) {
  const { style, paint={} }=visual;
  const automatic=classStyle(style);
  const lute=(paint.memento ?? automatic.memento)==='lute';
  return (
    <div className="class-details">
      <h4>{CLASS_NAMES[style] ?? 'Viajero'}</h4>
      <p className="hero-muted">✦ Sigue el estilo de clase. Puedes mezclar piezas o quitarlas por separado.</p>
      {Object.entries(classDetails).map(([key,{title,options}])=>
        <Choice key={key} title={title} value={paint[key] ?? 'auto'}
          options={{auto:'✦ '+options[automatic[key]], ...options}}
          onChange={value=>{
            choose(key,value);
            setRear(key==='memento' && (value==='auto' ? automatic[key] : value)==='lute');
          }} />)}
      {webGL && lute && <button className="wardrobe-reset" type="button" onClick={()=>setRear(v=>!v)}>Ver el otro lado</button>}
      <p className="hero-muted">Los distintivos son decorativos. Las armas, el carcaj y el grimorio dependen del equipo de la ficha.</p>
    </div>
  );
}

function StarterClothing({ visual, choose }) {
  const {catalog} = useStudio();
  const paint = visual.paint ?? {};
  const cut = paint.chest ?? 'bare';
  const options = Object.hasOwn(starterShirts,cut) ? starterShirts : {...starterShirts,[cut]:garments.chest.cuts[cut]};
  const rest = {...paint};
  delete rest.chest;
  return (
    <div className="wardrobe">
      {catalog && <div className="studio-tiles starter-shirts">
        {Object.entries(options).map(([chest,name])=><button type="button" key={chest} aria-pressed={chest===cut}
          onClick={()=>choose('chest',chest)}>
          <Sample part="chest" visual={{...visual,armor:null,armorStyle:null,primary:null,secondary:null,paint:{...rest,chest}}} />
          {name}
        </button>)}
      </div>}
      <Choice title="Camisa base" options={options}
        value={cut} onChange={(value) => choose('chest', value)} />
      <fieldset className="paint-swatches">
        <legend>Color de ropa · {labels[paint.cloth ?? 'class']}</legend>
        {['class', 'wine', 'pine', 'sea', 'indigo', 'ochre', 'ivory', 'coal'].map((color) => (
          <button type="button" key={color} title={labels[color]} aria-label={'Ropa · ' + labels[color]}
            aria-pressed={(paint.cloth ?? 'class') === color} onClick={() => choose('cloth', color)}>
            <span style={{ background: paints[color] ?? 'conic-gradient(#4e688d,#902e35,#4e688d)' }} />
          </button>
        ))}
      </fieldset>
      <p className="hero-muted">
        La armadura cubre la ropa al equiparla en la ficha. Cuando te la quites, volverás a ver tu elección.
      </p>
    </div>
  );
}

function Wardrobe({ visual, choose, setPaint, setRear, webGL }) {
  const {focus} = useStudio();
  const [details,setDetails] = useState(false);
  const [part,setPart] = useState('chest');
  const { outfit } = paintModel(visual);
  const { title,cuts } = garments[part];
  const { cut,standard } = outfit[part];
  const paint = visual.paint ?? {};
  const tint = part+'Dye';
  const customized = key => paint[key] || paint[key+'Dye'];
  const modified=Object.keys(garments).some(customized) || Object.keys(classDetails).some(key=>paint[key]);
  function setCut(value) {
    choose(part,value);
    focus(part,part==='cloak');
  }
  function switchPanel(show) {
    setDetails(show);
    focus(show ? false : part,!show && part==='cloak');
  }
  return (
    <div className="wardrobe">
      <div className="extra-modes" role="group" aria-label="Personalizar atuendo">
        <button type="button" aria-pressed={!details} onClick={()=>switchPanel(false)}>Prendas</button>
        <button type="button" aria-pressed={details} onClick={()=>switchPanel(true)}>Distintivos</button>
      </div>
      {details ? <ClassDetails visual={visual} choose={choose} setRear={setRear} webGL={webGL} /> : <>
        <div className="wardrobe-parts" role="group" aria-label="Piezas del atuendo">
          {Object.entries(garments).map(([key,item]) => (
            <button type="button" key={key} aria-pressed={key===part} onClick={()=>{setPart(key);focus(key,key==='cloak');}}>
              <svg viewBox="0 0 24 24" width="25" height="25" aria-hidden="true" fill="none" stroke="currentColor"
                strokeWidth="1.25" strokeLinejoin="round" strokeLinecap="round"><path d={icons[key]} /></svg>
              {item.title}
              {customized(key) && <i aria-hidden="true" style={{ background:outfit[key].color }} />}
            </button>
          ))}
        </div>
        <Choice title="Corte" options={{ auto:'De clase', ...cuts }} value={paint[part] ?? 'auto'}
          onChange={setCut} />
        <Cuts visual={visual} part={part} standard={standard} setCut={setCut} cuts={cuts} />
        <p className="hero-muted">✦ Corte automático · {cuts[standard]}</p>
        {cut!=='none' && cut!=='bare' && <fieldset className="paint-swatches">
          <legend>Tinte · {labels[paint[tint]] ?? 'Automático'}</legend>
          {['auto',...garmentDyes].map(color=>{
            const name=labels[color] ?? 'Automático';
            return <button type="button" key={color} title={name} aria-label={title+' · '+name}
              aria-pressed={(paint[tint] ?? 'auto')===color} onClick={()=>choose(tint,color)}>
              <span style={{background:paints[color] ?? 'linear-gradient(135deg,#32424b 46%,#f7d697 47% 54%,#32424b 55%)'}} />
            </button>;
          })}
        </fieldset>}
        {part==='chest' && <p className="hero-muted">La armadura equipada cubre las prendas iniciales y determina el material del torso.</p>}
        {part==='boots' && outfit.skirt.cut==='robe' && <p className="hero-muted">La túnica larga cubre gran parte de las botas.</p>}
      </>}
      {modified &&
        <button type="button" className="wardrobe-reset" onClick={()=>{setPaint(resetWardrobe(paint));focus(false);}}>Restaurar atuendo de clase</button>}
    </div>
  );
}

export default function Workshop({ hero, visual, setPaint, onSave, onClose, webGL, viewer }) {
  const [favorites,setFavorites] = useState(hero.miniature_favorites ?? []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function save() {
    setBusy(true);
    try {
      const { character } = await api('/characters/' + hero.id, { method: 'PUT', body: {
        miniature: visual.paint, ...(favorites!==hero.miniature_favorites && {miniature_favorites:favorites}),
      } });
      onSave(character);
    } catch (cause) {
      setError(cause.message);
      setBusy(false);
    }
  }
  return (
    <PaintControls hero={hero} viewer={viewer} webGL={webGL} visual={visual} setPaint={setPaint}
      favorites={favorites} setFavorites={setFavorites} busy={busy} save={save} error={error}
      onClose={onClose} />
  );
}

// El Salón confirma la pintura al guardar. El asistente la incorpora al borrador.
export function PaintControls({ webGL, visual, setPaint:commit, favorites, setFavorites:commitFavorites, busy = false, starterMode = false, hero, viewer, onClose, save, error, review }) {
  const {tab,open,focus,setCloseUp,setRear,setPortrait,catalog} = useStudio();
  const [history,setHistory] = useState([]);
  const [back,setTravel] = useState(false);
  const [returnStep,setReturnStep] = useState(null);
  const travel = tab==='Extras' && back;
  function goTo(name) {
    setTravel(false);
    open(name);
  }
  function setPaint(paint) {
    setPortrait(false);
    setHistory(records=>[...records.slice(-19),{paint:visual.paint}]);
    commit(paint);
  }
  function setFavorites(next) {
    setHistory(records=>[...records.slice(-19),{favorites}]);
    commitFavorites(next);
  }
  function undo() {
    const previous = history.at(-1);
    if (previous.favorites) commitFavorites(previous.favorites);
    else commit(previous.paint);
    setHistory(history.slice(0,-1));
    setPortrait(false);
  }
  const selected = { ...defaults(visual), ...visual.paint };
  const dragon = visual.race === 'dragonborn';
  function choose(key, value) {
    const next = { ...visual.paint, [key]:value };
    // Los valores implícitos siguen los cambios de especie, clase y equipo.
    if (value === 'natural' || (value === 'auto' && key!=='head')) delete next[key];
    if (key==='hair' || (['crown','earrings'].includes(key) && !['natural','off'].includes(value))) next.head='open';
    if (key==='necklace' || Object.hasOwn(classDetails,key)) setCloseUp(false);
    if (key==='earrings' || key==='crown') setCloseUp(true);
    setPaint(next);
  }
  const tools = <>
        <button type="button" disabled={busy} onClick={()=>{
          const randomPaint = variation(visual);
          setPaint(starterMode ? { ...randomPaint, ...starterPaint(visual.style), chest:randomShirt() } : randomPaint);
          if (!['Rasgos','Cabeza','Marcas','Peana'].includes(tab)) focus(false);
        }}><Sigil name="die" size={16}/>Azar</button>
        <button type="button" disabled={busy || !history.length} onClick={undo}>Deshacer</button>
        <button type="button" aria-pressed={tab==='Favoritos'} onClick={()=>{
          if (tab==='Favoritos') goTo(returnStep ?? 'Figura');
          else { setReturnStep(tab); goTo('Favoritos'); }
        }}>Favoritos</button>
    </>;
  const primary = {Figura:'physique',Rasgos:'face',Cabeza:'hair',Marcas:'warpaint'}[tab];
  const fields = [...(groups[tab] ?? [])].sort(([a],[b])=>Number(b===primary)-Number(a===primary));
  return (
    <AppearanceGuide hero={hero} visual={visual} starter={starterMode} viewer={viewer} tools={tools}
      busy={busy} onClose={onClose} save={save} error={error} onStep={goTo} returnStep={returnStep}>
        {!webGL && <p className="hero-muted">Vista 3D no disponible. Puedes editar el aspecto usando las listas.</p>}
        {tab==='Revisión' && <>
          {review}
          {catalog && <div className="guide-review">
            <Sample part={true} visual={visual} />
            <Sample part="base" visual={{paint:{base:selected.base,rim:selected.rim ?? selected.trim}}} />
          </div>}
          <dl className="guide-summary">
            {['physique','face',...(dragon ? [] : ['hair'])].map(key=>{
              const [,name,choices]=Object.values(groups).flat().find(entry=>entry[0]===key);
              return <div key={key}><dt>{name}</dt><dd>{choices[selected[key]]}</dd></div>;
            })}
            {starterMode && <div><dt>Ropa base</dt><dd>{garments.chest.cuts[visual.paint.chest ?? 'bare']}</dd></div>}
            <div><dt>Peana</dt><dd>{terrains[selected.base]}</dd></div>
          </dl>
          {!review && <p className="hero-muted">Después de guardar, abre el retrato en el Salón para capturar tu miniatura.</p>}
        </>}
        {tab==='Peana' && <Pedestals visual={visual} choose={choose} />}
        {tab==='Favoritos' && <Favorites visual={visual} favorites={favorites} setFavorites={setFavorites}
          labels={labels} differences={differences} apply={paint=>{setPaint(paint);focus(false);}} />}
        {tab==='Atuendo' && (starterMode
          ? <StarterClothing visual={visual} choose={choose} />
          : <Wardrobe webGL={webGL} visual={visual} choose={choose} setPaint={setPaint} setRear={setRear} />)}
        {tab==='Armas' && <Armory visual={visual} choose={choose} />}
        {tab==='Extras' && <div className="extra-modes">
          <button type="button" aria-pressed={!travel} onClick={()=>{setTravel(false);focus(true);}}>Joyas</button>
          <button type="button" aria-pressed={travel} onClick={()=>{setTravel(true);focus(false,true);}}>Viaje</button>
        </div>}
        {travel && <>
          <Choice title="Mochila" options={{natural:'Ninguna',satchel:'Morral',hiker:'De camino',expedition:'Expedición'}}
            value={selected.pack} onChange={value=>{choose('pack',value);setCloseUp(false);setRear(true);}} />
          <Choice title="Cinturón" options={{natural:'Del atuendo',purse:'Bolsas',vials:'Pociones',mixed:'Mixto'}}
            value={selected.pouches} onChange={value=>{choose('pouches',value);setCloseUp(false);setRear(false);}} />
          <p className="hero-muted">Los frascos y bolsas son decorativos. El inventario se gestiona en la ficha.</p>
        </>}
        {!travel && fields.map(([key,label,options]) => {
          const title = dragon && key === 'nose' ? 'Hocico' : label;
          if (dragon && ['hair','hairColor','beard'].includes(key)) return null;
          if (starterMode && (key === 'crown' || key === 'head')) return null;
          return Array.isArray(options) ? (
            <fieldset key={key} className="paint-swatches">
              <legend>{title} · {labels[selected[key]]}</legend>
              {options.map((color) => (
                <button key={color} title={labels[color]} aria-label={title + ' · ' + labels[color]}
                  aria-pressed={selected[key] === color} onClick={() => choose(key,color)}>
                  <span style={{ background: paints[color] ?? (color === 'natural' ? 'conic-gradient(#875236,#fbd07c,#246461,#875236)' : 'conic-gradient(#4e688d,#902e35,#4e688d)') }} />
                </button>
              ))}
            </fieldset>
          ) : (
            <div key={key}>
              <Choice title={title} options={options} value={selected[key]} onChange={(value) => choose(key,value)} />
              {key===primary && <TraitSamples visual={visual} field={key} value={selected[key]} options={options} choose={choose} />}
            </div>
          );
        })}
        {tab==='Extras' && !travel && <p className="hero-muted">Elegir corona o pendientes descubre la cabeza. El casco, la capucha y el sombrero ocultan estas joyas.</p>}

        <button className="hero-remove" onClick={() => setPaint(starterMode ? starterPaint(visual.style) : {})}>Restablecer apariencia</button>
    </AppearanceGuide>
  );
}
