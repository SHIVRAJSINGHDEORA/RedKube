import {db,save,published,env,production,validate,check} from './store.js'
import http from 'node:http'
import fs from 'node:fs'
import crypto from 'node:crypto'
import bcrypt from 'bcryptjs'
import sharp from 'sharp'
if(process.argv.includes('--seed')){if(!env.MONGODB_URI&&!fs.existsSync(env.LOCAL_FILE||'.local.json'))fs.writeFileSync(env.LOCAL_FILE||'.local.json',JSON.stringify(db));process.exit()}
const initAdmin=process.argv.includes('--admin')
if(initAdmin || (!db.admins.length && (env.ADMIN_USERNAME || env.ADMIN_PASSWORD))){
 const {ADMIN_USERNAME:username,ADMIN_PASSWORD:password}=env
 check(username&&password?.length>=14&&Buffer.byteLength(password)<=72,'Set ADMIN_USERNAME and ADMIN_PASSWORD (14–72 bytes)')
 check(!db.admins.length,'Administrator already initialized')
 await save('admins',{username,hash:await bcrypt.hash(password,12),id:'owner'})
 if(initAdmin)process.exit()
 console.log('First administrator initialized. Remove ADMIN_USERNAME and ADMIN_PASSWORD from service settings.')
}
const secret=env.JWT_SECRET||crypto.randomBytes(48),encode=o=>Buffer.from(JSON.stringify(o)).toString('base64url')
function sign(v){return crypto.createHmac('sha256',secret).update(v).digest('base64url')}
function token(id){
 const value=encode({alg:'HS256',typ:'JWT'})+'.'+encode({sub:id,exp:Math.floor(Date.now()/1000)+14400})
 return value+'.'+sign(value)
}
const attempts=new Map()
setInterval(()=>attempts.clear(),900000).unref()
async function body(req,image=false){
 let size=0,chunks=[]
 for await(const c of req){size+=c.length;check(size<=(image?6000000:250000),'File or request too large',413);chunks.push(c)}
 if(image)return Buffer.concat(chunks)
 try{return JSON.parse(Buffer.concat(chunks))}catch{check(false,'Invalid JSON')}
}
async function media(req,old){
 if(old)check(!Object.entries(db).some(([k,v])=>k!=='media'&&JSON.stringify(v).includes(old.url)),'This image is in use. Update its references first.')
 let cloud
 if(env.CLOUDINARY_CLOUD_NAME){
 cloud=(await import('cloudinary')).v2
 cloud.config({cloud_name:env.CLOUDINARY_CLOUD_NAME,api_key:env.CLOUDINARY_API_KEY,api_secret:env.CLOUDINARY_API_SECRET})
 }else check(!env.MONGODB_URI,'Configure Cloudinary first')
 let row=old
 if(req.method!=='DELETE'){
 const img=sharp(await body(req,true),{limitInputPixels:24000000})
 const meta=await img.metadata().catch(()=>null)
 check(meta&&['jpeg','png','webp'].includes(meta.format)&&req.headers['content-type']==='image/'+meta.format,'Use JPEG, PNG or WebP')
 const buf=await img.rotate().resize(2048,2048,{fit:'inside',withoutEnlargement:true}).webp({quality:87}).toBuffer()
 const id=old?.id||crypto.randomUUID(),publicId='redkube/library/'+crypto.randomUUID()
 let url='/'+publicId.split('/').pop()+'.webp'
 if(cloud)url=(await cloud.uploader.upload('data:image/webp;base64,'+buf.toString('base64'),{public_id:publicId})).secure_url
 else{fs.mkdirSync('.uploads',{recursive:true});fs.writeFileSync('.uploads'+url,buf)}
 row={id,publicId,url,bytes:buf.length,updatedAt:new Date().toISOString()}
 }
 await save('media',row,req.method==='DELETE')
 if(old){if(cloud)await cloud.uploader.destroy(old.publicId);else fs.unlinkSync('.uploads'+old.url)}
 return row
}
let queue=Promise.resolve()
async function handler(req,res){
 const json=data=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify(data))}
 try{
 const {pathname:path,searchParams:q}=new URL(req.url,'http://localhost')
 const [,prefix,part,sub,item,extra]=path.split('/')
 const method=req.method,admin=part==='admin',origin=req.headers.origin
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data: https:; connect-src 'self' https:; frame-src https://www.google.com; frame-ancestors 'none'; object-src 'none'")
 if(prefix!=='api'){
 const root=!env.SOURCE&&fs.existsSync('client/dist/index.html')?'client/dist':'client'
 check(/^\/[a-zA-Z0-9_./-]*$/.test(path)&&!path.includes('..'),'Not found',404)
 let file=root+path
 if(!path.includes('.'))file=['/admin','/contact','/about','/products'].includes(path)&&fs.existsSync(root+path+'/index.html')?root+path+'/index.html':root+'/index.html'
 else if(!fs.existsSync(file))file=fs.existsSync('.uploads'+path)?'.uploads'+path:root+'/public'+path
 check(fs.existsSync(file)&&fs.statSync(file).isFile(),'Not found',404)
 if(file.endsWith('.webp')||file.endsWith('.svg'))res.setHeader('Cache-Control','public, max-age=3600')
 res.setHeader('Content-Type',({html:'text/html',js:'application/javascript',css:'text/css',svg:'image/svg+xml',webp:'image/webp',txt:'text/plain',xml:'application/xml',woff2:'font/woff2'})[file.split('.').pop()]||'application/octet-stream')
 return res.end(fs.readFileSync(file))
 }
 res.setHeader('Cache-Control','no-store')
 if(origin&&origin===env.CLIENT_URL&&!admin)res.setHeader('Access-Control-Allow-Origin',origin)
 if(!admin&&method==='GET'){
 if(part==='health')return json({ok:true})
 const data=published()
 if(part==='site')return json(data)
 check(Object.hasOwn(data,part),'Not found',404)
 let rows=data[part]
 if(sub){const row=rows.find(r=>r.slug===sub);check(row,'Not found',404);return json(row)}
 if(q.has('category'))rows=rows.filter(r=>r.categoryId===q.get('category'))
 if(q.has('q'))rows=rows.filter(r=>r.name?.toLowerCase().includes(q.get('q').toLowerCase()))
 const limit=Math.min(100,Math.max(1,Number(q.get('limit'))||50)),start=Math.max(0,(Number(q.get('page'))||1)-1)*limit
 return json(['homepage','settings'].includes(part)?rows[0]:rows.slice(start,start+limit))
 }
 check(admin&&!extra,'Not found',404)
 if(method!=='GET')check(req.headers['x-redkube']==='1'&&origin===(env.ADMIN_ORIGIN||'http://'+req.headers.host),'Invalid request origin',403)
 function cookie(value){res.setHeader('Set-Cookie','session='+value+'; HttpOnly; SameSite=Strict; Path=/api/admin; Max-Age='+(value?14400:0)+(production?'; Secure':''))}
 if(sub==='auth'&&item==='login'&&method==='POST'){
 const ip=req.ip||req.socket.remoteAddress
 attempts.set(ip,(attempts.get(ip)||0)+1);check(attempts.get(ip)<=10,'Try again in 15 minutes',429)
 const {username,password}=await body(req)
 const user=db.admins.find(a=>a.username===username)
 check(user&&typeof password==='string'&&await bcrypt.compare(password,user.hash),'Incorrect username or password',401)
 cookie(token(user.id));return json({username})
 }
 const raw=req.headers.cookie?.match(/(?:^|; )session=([^;]+)/)?.[1]||''
 const [head,payload,sig]=raw.split('.')
 const expected=sign(head+'.'+payload)
 check(sig&&Buffer.byteLength(sig)===expected.length&&crypto.timingSafeEqual(Buffer.from(sig),Buffer.from(expected)),'Sign in required',401)
 const claims=JSON.parse(Buffer.from(payload,'base64url')),user=db.admins.find(a=>a.id===claims.sub)
 check(user&&claims.exp>Date.now()/1000,'Session expired',401)
 if(sub==='auth'){if(item==='logout'&&method==='POST')cookie('');return json({username:user.username})}
 check(Object.hasOwn(db,sub)&&sub!=='admins','Not found',404)
 if(method==='GET')return json(db[sub])
 check(['POST','PATCH','DELETE'].includes(method),'Invalid method')
 const input=sub!=='media'&&method!=='DELETE'?await body(req):null
 const work=queue.then(async()=>{
 const old=db[sub].find(r=>r.id===item)
 check(method==='POST'?!item:old,'Invalid record')
 if(sub==='media')return media(req,old)
 if(['homepage','settings'].includes(sub))check(method==='PATCH','Edit this record instead')
 if(method==='DELETE'){
 check(sub!=='categories'||!db.products.some(r=>r.categoryId===item),'Move all products before deleting this category')
 await save(sub,old,true);return {ok:true}
 }
 const row=validate(sub,input,old);await save(sub,row);return row
 })
 queue=work.catch(()=>{})
 json(await work)
 }catch(e){res.statusCode=e.status||500;json({error:e.status?e.message:'Request could not be completed'})}
}
let app=handler
if(production){
 const express=(await import('express')).default,helmet=(await import('helmet')).default
 app=express();app.set('trust proxy',1);app.use(helmet({crossOriginResourcePolicy:{policy:'cross-origin'}}));app.use(handler)
}
http.createServer(app).listen(env.PORT||3000,'0.0.0.0',()=>console.log('RedKube on port',env.PORT||3000))
