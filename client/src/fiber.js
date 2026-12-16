import React,{createElement as el,useLayoutEffect,useRef,useEffect} from 'react'
import {createRoot} from 'react-dom/client'
import {Canvas,useThree} from '@react-three/fiber'
import {TextureLoader,SRGBColorSpace} from 'three'
export function model(stage,fallback){
 const root=createRoot(stage)
 let mesh,invalidate,rotation
 function Sheet({grade:g}){
 const ref=useRef(),state=useThree()
 useLayoutEffect(()=>{mesh=ref.current;invalidate=state.invalidate;mesh.rotation.set(rotation.x,rotation.y,0)
 state.gl.domElement.addEventListener('webglcontextlost',fallback,{once:true})
 return ()=>state.gl.domElement.removeEventListener('webglcontextlost',fallback)
 },[])
 useEffect(()=>{
 let current=true
 const textures=[g.edge,g.front,g.back].map(url=>new TextureLoader().load(url,t=>{if(current){t.colorSpace=SRGBColorSpace;t.needsUpdate=true;invalidate()}},undefined,()=>{if(current)fallback()}))
 mesh.material.forEach((m,i)=>{m.map=textures[i<4?0:i-3];m.needsUpdate=true})
 invalidate()
 return ()=>{current=false;textures.forEach(t=>t.dispose())}
 },[g])
 return el('mesh',{ref,scale:[3*g.width/g.height,3,Math.max(.034,3*g.thickness/g.height)]},el('boxGeometry'),...[0,1,2,3,4,5].map(i=>el('meshStandardMaterial',{key:i,roughness:.78,attach:'material-'+i})))
 }
 class Boundary extends React.Component{
 state={failed:false}
 static getDerivedStateFromError(){return {failed:true}}
 componentDidCatch(){fallback()}
 render(){return this.state.failed?null:this.props.children}
 }
 return {update:grade=>root.render(el(Boundary,null,el(Canvas,{camera:{position:[0,0,6],fov:36},frameloop:'demand',dpr:[1,1.5]},el('ambientLight',{intensity:1.9}),el('directionalLight',{position:[4,5,6],intensity:2.2}),el(Sheet,{grade})))),
 draw:({x,y})=>{rotation={x,y};if(mesh){mesh.rotation.set(x,y,0);invalidate()}},dispose:()=>queueMicrotask(()=>root.unmount())}
}
