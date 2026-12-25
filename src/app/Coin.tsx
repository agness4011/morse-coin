import { Canvas } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import { CanvasTexture, SRGBColorSpace } from "three";
import { alphabet, letters } from "@/lib/morse";
import { drawFace } from "./face";
import { useLanguage } from "./Language";

type Props = { activate:()=>void; selected: string; learned: string; play: (key: string) => void };

function Medal({ selected, learned, play }: Props) {
  const texture = useMemo(() => {
    const map = new CanvasTexture(drawFace(selected,learned));
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = 4;
    return map;
  }, [selected,learned]);
  useEffect(() => () => texture.dispose(), [texture]);

  return (
    <>
      <mesh rotation={[Math.PI/2,0,0]} position={[0,0,-0.065]}>
        <cylinderGeometry args={[1,1,0.128,160]} />
        <meshStandardMaterial color="#be873c" metalness={0.55} roughness={0.35} />
      </mesh>
      {[0,Math.PI].map(angle=><group key={angle} rotation={[0,angle,0]} position={[0,0,angle?-.13:0]}>
        <mesh>
          <torusGeometry args={[0.979,0.022,16,160]} />
          <meshStandardMaterial color="#efd59b" metalness={0.48} roughness={0.28} />
        </mesh>
        <mesh onClick={({ uv, delta }) => {
          if (!uv || delta > 5) return;
          let nearest = "";
          let distance = 10;
          for (const key of alphabet) {
            const [x,y] = letters[key].label;
            const d = Math.hypot(uv.x*200-100-x,100-uv.y*200-y);
            if (d < distance) {
              distance = d;
              nearest = key;
            }
          }
          if (nearest) play(nearest);
        }}>
          <circleGeometry args={[1,160]} />
          <meshStandardMaterial map={texture} bumpMap={texture} bumpScale={0.012}
            metalness={0.26} roughness={0.52} />
        </mesh>
      </group>)}
    </>
  );
}

export default function Coin(props: Props) {
  const {t}=useLanguage();
  const [tilt, setTilt] = useState([0.1,-0.08]);
  const drag=useRef<{id:number;x:number;y:number;start:number[]} | null>(null);
  const [supported] = useState(() => !!document.createElement("canvas").getContext("webgl2"));
  if (!supported) return <p>{t("3D를 지원하지 않는 환경입니다. 문자표에서 선택해 주세요.")}</p>;
  return (
    <div className="scene" aria-hidden="true"
      onPointerDown={e=>{
        if (!e.isPrimary || e.button!==0) return;
        (e.target as HTMLElement).setPointerCapture(e.pointerId);
        drag.current={id:e.pointerId,x:e.clientX,y:e.clientY,start:tilt};
      }}
      onLostPointerCapture={()=>{drag.current=null;}}
      onPointerMove={e=>{
        const d=drag.current;
        if (!d || d.id!==e.pointerId) return;
        const scale=Math.PI/e.currentTarget.clientWidth;
        const pitch=d.start[0]+(e.pointerType==="touch"?0:(e.clientY-d.y)*scale);
        setTilt([Math.max(-.85,Math.min(.85,pitch)),d.start[1]+(e.clientX-d.x)*scale]);
      }}
      onDoubleClick={() => setTilt([0,0])}>
      <Canvas frameloop="demand" camera={{ position: [0,0,5], fov: 24 }} dpr={[1,2]}>
        <ambientLight intensity={1.28} />
        <directionalLight position={[-3,5,6]} intensity={2.2} />
        <directionalLight position={[4,-2,3]} intensity={1.3} color="#fff3e2" />
        <group rotation={[tilt[0],tilt[1],0]} onClick={e=>{if(e.delta<=5) props.activate();}}>
          <Medal {...props} />
        </group>
      </Canvas>
    </div>
  );
}
