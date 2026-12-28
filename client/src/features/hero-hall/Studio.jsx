import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { defaults } from './palette.js';

const StudioContext = createContext(null);
export const useStudio = () => useContext(StudioContext);

// El diálogo reemplaza el visor para compartir un único contexto 3D.
// Al cerrarlo, el botón de entrada ya es un elemento nuevo.
export function useGuideFocus(entry) {
  const designRef = useRef(null);
  const baseRef = useRef(null);
  const previous = useRef(null);
  useLayoutEffect(()=>{
    if (previous.current && !entry) {
      const trigger = previous.current==='Peana' ? baseRef : designRef;
      trigger.current?.focus();
    }
    previous.current = entry;
  },[entry]);
  return {designRef,baseRef};
}

export function Studio({ children, initialStep = 'Figura' }) {
  const [catalog,setCatalog] = useState(null);
  const [tab,setTab] = useState(initialStep);
  const [closeUp,setCloseUp] = useState(initialStep==='Peana' ? 'base' : false);
  const [rear,setRear] = useState(false);
  const [portrait,setPortrait] = useState(false);
  function focus(part,back=false) {
    setPortrait(false);
    setCloseUp(part);
    setRear(back);
  }
  function open(name) {
    setTab(name);
    const detail = {Atuendo:'chest',Peana:'base'}[name];
    focus(detail ?? ['Rasgos','Marcas','Cabeza','Extras'].includes(name));
  }
  return <StudioContext.Provider value={{catalog,setCatalog,tab,open,closeUp,setCloseUp,rear,setRear,portrait,setPortrait,focus}}>
    {children}
  </StudioContext.Provider>;
}

export const terrains = {
  slate:'Pizarra', moss:'Musgo', sand:'Arena', snow:'Nieve', lava:'Lava', temple:'Templo',
};

export function baseSample(visual,base) {
  const {paint={}} = visual;
  return {paint:{base:base ?? paint.base ?? defaults(visual).base, rim:paint.rim ?? paint.trim}};
}

export function Sample({ visual, part=null }) {
  const {catalog} = useStudio();
  const key = JSON.stringify([visual,part]);
  const [image,setImage] = useState(null);
  useEffect(() => catalog?.request(key,src=>setImage({key,src})),[catalog,key]);
  return image?.key===key ? <img alt="" src={image.src} /> : <span aria-hidden="true">✦</span>;
}
