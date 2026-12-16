// Minimal offline renderer for the development server when Vite is unavailable.
export function offlineModel(stage,failed){
 const canvas=document.createElement('canvas')
 const gl=canvas.getContext('webgl2',{antialias:true,alpha:true})
 if(!gl)return null
 const program=gl.createProgram()
 function shader(type,source){
 const sh=gl.createShader(type)
 gl.shaderSource(sh,source);gl.compileShader(sh)
 if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh))
 gl.attachShader(program,sh);gl.deleteShader(sh)
 }
 shader(gl.VERTEX_SHADER,`#version 300 es
 in vec3 position;
 in vec2 uv;
 uniform vec3 scale;
 uniform vec2 angle;
 uniform float aspect;
 out vec2 texcoord;
 void main(){
 vec3 p=position*scale;
 vec2 c=cos(angle),s=sin(angle);
 p.xz=mat2(c.y,-s.y,s.y,c.y)*p.xz;
 p.yz=mat2(c.x,s.x,-s.x,c.x)*p.yz;
 gl_Position=vec4(p.x*aspect,p.y,-p.z*.1,1.-p.z*.16);
 texcoord=uv;
 }`)
 shader(gl.FRAGMENT_SHADER,`#version 300 es
 precision mediump float;
 in vec2 texcoord;
 uniform sampler2D surface;
 uniform float light;
 out vec4 color;
 void main(){color=vec4(texture(surface,texcoord).rgb*light,1.);}`)
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null
 gl.useProgram(program)
 const vertices=[]
 function side(a,b,c,d){
 for(const [v,x,y] of [[a,0,1],[b,1,1],[c,1,0],[c,1,0],[d,0,0],[a,0,1]])vertices.push(...v,x,y)
 }
 for(const n of [1,-1]){
 side([-n,-1,n],[n,-1,n],[n,1,n],[-n,1,n])
 side([n,-1,n],[n,-1,-n],[n,1,-n],[n,1,n])
 side([-1,n,n],[1,n,n],[1,n,-n],[-1,n,-n])
 }
 const buffer=gl.createBuffer()
 gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW)
 for(const [name,count,offset] of [['position',3,0],['uv',2,12]]){
 const index=gl.getAttribLocation(program,name)
 gl.enableVertexAttribArray(index);gl.vertexAttribPointer(index,count,gl.FLOAT,false,20,offset)
 }
 const uniforms=Object.fromEntries(['angle','scale','aspect','light'].map(k=>[k,gl.getUniformLocation(program,k)]))
 gl.enable(gl.DEPTH_TEST)
 let textures=[],rotation={x:0,y:0},sequence=0,disposed=false
 function draw(state=rotation){
 rotation=state
 if(disposed||!textures.length)return
 gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
 gl.uniform2f(uniforms.angle,state.x,state.y)
 for(let i=0;i<6;i++){
 gl.uniform1f(uniforms.light,i%3===0?.87+.13*Math.abs(Math.cos(state.y)):1.1)
 gl.bindTexture(gl.TEXTURE_2D,textures[i===0?0:i===3?1:2])
 gl.drawArrays(gl.TRIANGLES,i*6,6)
 }
 }
 function resize(){
 const ratio=Math.min(devicePixelRatio,1.5)
 canvas.width=Math.max(1,stage.clientWidth*ratio);canvas.height=Math.max(1,stage.clientHeight*ratio)
 gl.viewport(0,0,canvas.width,canvas.height)
 gl.uniform1f(uniforms.aspect,canvas.height/canvas.width)
 draw()
 }
 canvas.style.cssText='width:100%;height:100%'
 canvas.setAttribute('aria-label','Rotatable plywood illustration')
 stage.replaceChildren(canvas)
 canvas.addEventListener('webglcontextlost',failed,{once:true})
 const observer=new ResizeObserver(resize);observer.observe(stage);resize()
 return {draw,update(g){
 const current=++sequence
 Promise.all([g.front,g.back,g.edge].map(async url=>{
 const image=new Image();image.crossOrigin='anonymous';image.src=url;await image.decode();return image
 })).then(images=>{
 if(current!==sequence||disposed)return
 textures.forEach(t=>gl.deleteTexture(t))
 gl.uniform3f(uniforms.scale,.76*g.width/g.height,.76,Math.max(.012,.76*g.thickness/g.height))
 textures=images.map(image=>{
 const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image)
 gl.generateMipmap(gl.TEXTURE_2D)
 return t
 })
 draw()
 }).catch(()=>{if(current===sequence&&!disposed)failed()})
 },dispose(){
 disposed=true;observer.disconnect();textures.forEach(t=>gl.deleteTexture(t));gl.deleteBuffer(buffer);gl.deleteProgram(program)
 }}
}
