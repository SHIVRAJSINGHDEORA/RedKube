import {offlineModel} from "./gl.js"
import {img} from './ui.js'
import {grades,slug} from './data.js'
export function mount(area,grade,signal){
 let state={x:-.11,y:-.49},drag,frame,visible=false,manual=false,renderer
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches||navigator.hardwareConcurrency<4
 area.innerHTML='<div class="stage"></div><label>Drag to rotate · Illustration</label><button>↺ Reset view</button>'
 const stage=area.firstChild
 function fallback(){
 renderer?.dispose?.()
 renderer={draw(){},update:g=>{area.innerHTML=img(g.fallbackImage,g.name+' illustrative preview')}}
 renderer.update(grade);manual=true
 }
 function tick(time){
 if(!visible||manual||reduced)return
 state.y=-.49+.23*Math.sin(time*.00065)
 renderer.draw(state)
 frame=requestAnimationFrame(tick)
 }
 const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;cancelAnimationFrame(frame);if(visible)frame=requestAnimationFrame(tick)})
 observer.observe(area)
 signal.addEventListener('abort',()=>{observer.disconnect();cancelAnimationFrame(frame);renderer?.dispose?.()})
 area.onpointerdown=ev=>{if(ev.target.closest('button'))return;manual=true;area.setPointerCapture(ev.pointerId);drag={x:ev.clientX,y:ev.clientY,...{a:state.x,b:state.y}}}
 area.onpointermove=ev=>{if(!drag)return;state.y=drag.b+(ev.clientX-drag.x)*.014;state.x=Math.max(-1,Math.min(1,drag.a+(ev.clientY-drag.y)*.008));renderer.draw(state)}
 area.onpointercancel=area.onpointerup=()=>drag=null
 area.lastChild.onclick=()=>{state={x:-.11,y:-.49};manual=true;renderer.draw(state)}
 function update(g){
 grade=g
 const front=g.frontTexture||('/'+(grades.map(slug).includes(g.id)?g.id:'mr-grade')+'.webp')
 renderer.update({...g,front,back:g.backTexture||'/back.webp',edge:g.edgeTexture||'/edge.webp'})
 renderer.draw(state)
 if(!reduced)stage.animate([{opacity:.6},{opacity:1}],{duration:320})
 }
 if(!CSS.supports('transform-style','preserve-3d'))fallback()
 else{
 renderer=(!import.meta.env?.PROD&&offlineModel(stage,fallback))||cssModel(stage)
 update(grade)
 if(import.meta.env?.PROD&&window.WebGL2RenderingContext)import('./fiber.js').then(({model})=>{
 if(signal.aborted)return
 stage.replaceChildren();renderer=model(stage,fallback);update(grade)
 }).catch(fallback)
 }
 return {update}
}
function cssModel(stage){
 stage.innerHTML='<div class="board"></div>'
 const board=stage.firstChild
 return {
 draw:({x,y})=>board.style.transform='rotateX('+x+'rad) rotateY('+y+'rad)',
 update:g=>{
 const h=stage.clientHeight*.76,w=h*g.width/g.height,d=Math.max(5,h*g.thickness/g.height)
 board.style.width=w+'px';board.style.height=h+'px';board.replaceChildren()
 function face(url,angle,z,width=w,height=h){
 const el=document.createElement('div')
 Object.assign(el.style,{backgroundImage:'url('+JSON.stringify(url)+')',width:width+'px',height:height+'px',left:(w-width)/2+'px',top:(h-height)/2+'px',transform:angle+' translateZ('+z+'px)'})
 board.append(el)
 }
 face(g.front,'',d/2);face(g.back,'rotateY(180deg)',d/2)
 for(const n of [-90,90]){face(g.edge,'rotateY('+n+'deg)',w/2,d);face(g.edge,'rotateX('+n+'deg)',h/2,w,d)}
 }}
}
