import { createContext, useContext, useEffect, useState } from 'react';
import { defaults } from './palette.js';

const StudioContext = createContext(null);
export const useStudio = () => useContext(StudioContext);

export function Studio({ children }) {
  const [catalog,setCatalog] = useState(null);
  const [tab,setTab] = useState('Figura');
  const [closeUp,setCloseUp] = useState(false);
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
