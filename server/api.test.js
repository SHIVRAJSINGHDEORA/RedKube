import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {randomUUID} from 'node:crypto'
import {readFileSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
const dir=mkdtempSync(tmpdir()+'/redkube-')
const env={...process.env,NODE_ENV:'test',ADMIN_USERNAME:'tester',ADMIN_PASSWORD:randomUUID(),PORT:'3197',LOCAL_FILE:dir+'/data.json',MONGODB_URI:'',ADMIN_ORIGIN:'',CLOUDINARY_CLOUD_NAME:''}
const origin='http://localhost:'+env.PORT
test('Local API and persistence', async t=>{
 let proc,cookie=''
 async function start(){
 proc=spawn(process.execPath,['server/main.js'],{env,stdio:['ignore','pipe','inherit']})
 await once(proc.stdout,'data')
 }
 t.after(()=>{proc?.kill();rmSync(dir,{recursive:true,force:true})})
 // First boot creates the owner from temporary environment values.
 await start()
 async function request(path,method='GET',body,status=200,csrf='1'){
 const file=Buffer.isBuffer(body)
 const res=await fetch(origin+'/api/'+path,{method,headers:{cookie,origin,'X-RedKube':csrf,'Content-Type':file?'image/webp':'application/json'},body:file?body:JSON.stringify(body)})
 const data=await res.json()
 assert.equal(res.status,status,path+' '+JSON.stringify(data.error))
 if(res.headers.has('set-cookie'))cookie=res.headers.get('set-cookie').split(';')[0]
 return data
 }
 const settings=await request('settings')
 assert.deepEqual([settings.phone,settings.secondPhone,settings.thirdPhone],['+91 87699 06604','+91 99299 11668','+91 83064 09044'])
 await request('admin/products','POST',{},401)
 await request('admin/auth/login','POST',{username:'tester',password:'wrong'},401)
 await request('admin/auth/login','POST',{username:'tester',password:env.ADMIN_PASSWORD})
 await request('admin/categories/plywood','DELETE',{},403,'')
 await request('admin/categories/plywood','DELETE',{},400)
 const category=await request('admin/categories','POST',{name:'Test',slug:'test',published:true})
 const product=await request('admin/products','POST',{name:'New',slug:'new',pricingMode:'Fixed',price:10025,categoryId:category.id})
 await request('products/new','GET',undefined,404)
 await request('admin/products/'+product.id,'PATCH',{published:true,price:20055})
 assert.equal((await request('products/new')).price,20055)
 await request('admin/products/'+product.id,'PATCH',{price:-2},400)
 await request('admin/media','POST',Buffer.from('wrong'),400)
 const media=await request('admin/media','POST',readFileSync('client/public/edge.webp'))
 await request('admin/categories/'+category.id,'PATCH',{image:media.url})
 await request('admin/media/'+media.id,'DELETE',{},400)
 await request('admin/products/'+product.id,'DELETE')
 await request('admin/categories/'+category.id,'DELETE')
 await request('admin/media/'+media.id,'DELETE')
 await request('admin/showcase/gold','PATCH',{frontTexture:'/gold.webp'})
 assert.equal((await request('showcase/gold')).frontTexture,'/gold.webp')
 const post=await request('admin/gallery','POST',{image:'/ply.webp',alternativeText:'Sample',published:true})
 assert.equal((await request('gallery')).length,1)
 await request('admin/gallery/'+post.id,'DELETE')
 await request('admin/settings/site','PATCH',{hours:'Test hours'})
 assert.equal((await request('settings')).hours,'Test hours')
 await request('admin/homepage/home','PATCH',{heading:'Edited'})
 await request('admin/auth/logout','POST',{})
 await request('admin/products','GET',undefined,401)
 proc.kill();await once(proc,'exit');await start()
 assert.equal((await request('homepage')).heading,'Edited')
 assert.equal((await request('products')).length,4)
})
