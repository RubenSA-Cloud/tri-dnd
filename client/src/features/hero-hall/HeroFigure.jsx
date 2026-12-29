import { Canvas, useThree } from '@react-three/fiber';
import { createCatalog } from './catalog.js';
import { useStudio } from './Studio.jsx';
import Miniature from './Miniature.jsx';
import { figureFrame } from './palette.js';

function FittedFigure({ look, angle, preview, closeUp, reduced }) {
  const size = useThree((state) => state.size);
  const { zoom, center, tilt } = figureFrame(look.visual, size, closeUp);
  return (
    <group scale={zoom} rotation={[tilt, angle, 0]} position={[0,-center*zoom,0]}>
      <Miniature reduced={reduced} preview={preview} visual={look.visual} />
    </group>
  );
}

export default function HeroFigure({ look, angle, preview, closeUp, reduced }) {
  const {setCatalog} = useStudio();
  return (
    <Canvas onCreated={state=>setCatalog(createCatalog(state))} orthographic camera={{ position: [0,0,1000], zoom: 1, far: 3000 }}
      frameloop="demand" dpr={[1,1.6]} gl={{ alpha: true, antialias: true }}>
      <hemisphereLight args={['#fff6df','#a4878f',1.45]} />
      <directionalLight position={[-4,6,4]} intensity={3.2} color="#ffdfae" />
      <directionalLight position={[4,3,-3]} intensity={5} color="#89ceff" />
      <directionalLight position={[-2,1,-3]} intensity={3} color="#ffac46" />
      <FittedFigure reduced={reduced} closeUp={closeUp} preview={preview} look={look} angle={angle} />
    </Canvas>
  );
}
