import {seed,template,money,mediaFields} from '../client/src/data.js'
import fs from 'node:fs'
import {randomUUID} from 'node:crypto'
export const env=process.env, production=env.NODE_ENV==='production'
export function check(ok,message='Invalid input',status=400){if(!ok)throw Object.assign(new Error(message),{status})}
if(production)for(const key of ['JWT_SECRET','MONGODB_URI','CLIENT_URL','ADMIN_ORIGIN','CLOUDINARY_CLOUD_NAME','CLOUDINARY_API_KEY','CLOUDINARY_API_SECRET'])check(env[key] && (key!=='JWT_SECRET'||env[key].length>=32),'Missing or invalid '+key)
const db={},models={},file=env.LOCAL_FILE||'.local.json'
const initial={...seed,admins:[]}
let z
if(env.MONGODB_URI){
 const {default:m}=await import('mongoose')
 ;({z}=await import('zod'))
 await m.connect(env.MONGODB_URI)
 for(const [key,rows] of Object.entries(initial)){
 const example=template[key]|| (key==='admins'?{username:'',hash:''}:{url:'',publicId:'',bytes:0})
 const schema=new m.Schema({id:{type:String,unique:true,required:true},...Object.fromEntries(Object.entries(example).filter(([k])=>k!=='id').map(([k,v])=>[k,Array.isArray(v)?[k==='images'?{url:String,alt:String}:{key:String,value:String}]:{type:v?.constructor||Number,unique:['slug','username'].includes(k),required:['name','slug','username','hash'].includes(k)}]))},{timestamps:true,id:false})
 if(example.published!==undefined)schema.index({published:1,displayOrder:1})
 const model=models[key]=m.model(key,schema,key)
 await model.init()
 if(rows.length){
 const seeds=m.connection.collection('seed_history')
 if(!await seeds.findOne({_id:key})){
 if(!await model.exists({}))await model.insertMany(rows)
 await seeds.updateOne({_id:key},{$set:{applied:true}},{upsert:true})
 }
 }
 db[key]=(await model.find({},{_id:0,__v:0}).lean()).map(row=>JSON.parse(JSON.stringify(row,(k,v)=>k==='_id'?undefined:v)))
 }
}else Object.assign(db,fs.existsSync(file)?JSON.parse(fs.readFileSync(file)):structuredClone(initial))
// Upgrade the original poster contact once while preserving owner edits.
const site=db.settings[0]
if(site && site.secondPhone===undefined && site.thirdPhone===undefined){
 const {phone,secondPhone,thirdPhone}=seed.settings[0]
 await save('settings',{...site,phone:site.phone==='+91 6352 735 735'?phone:site.phone,secondPhone,thirdPhone})
}
export {db}
export async function save(key,row,remove=false){
 const rows=db[key],i=rows.findIndex(r=>r.id===row.id)
 if(models[key]){
 if(remove)await models[key].deleteOne({id:row.id})
 else await models[key].replaceOne({id:row.id},row,{upsert:true,runValidators:true})
 }
 if(remove)rows.splice(i,1)
 else rows[i<0?rows.length:i]=row
 if(!models[key]){fs.writeFileSync(file+'.tmp',JSON.stringify(db),{mode:0o600});fs.renameSync(file+'.tmp',file)}
}
function url(v,local=false){check(!v||typeof v==='string'&&((local&&/^\/[\w.-]+$/.test(v))||/^https:\/\/[^\s"<>]+$/.test(v)&&URL.canParse(v)),'Expected a valid HTTPS URL or library image')}
export function validate(key,input,old){
 check(input&&typeof input==='object'&&!Array.isArray(input))
 if(z)check(z.record(z.string(),z.unknown()).safeParse(input).success)
 const now=new Date().toISOString(),row={id:old?.id||randomUUID(),createdAt:old?.createdAt||now,updatedAt:now}
 for(const [k,example] of Object.entries(template[key])){
 if(k==='id')continue
 const v=Object.hasOwn(input,k)?input[k]:old?.[k]??(money.includes(k)?null:typeof example==='string'?'':typeof example==='boolean'?false:typeof example==='number'?0:[])
 if(money.includes(k))check(v===null||Number.isSafeInteger(v)&&v>=0,'Invalid price')
 else if(Array.isArray(example)){
 check(Array.isArray(v)&&v.length<=60)
 row[k]=v.map(item=>{let a=k==='images'?['url','alt']:['key','value'];check(a.every(x=>typeof item?.[x]==='string'&&item[x].length<2000));if(k==='images'){check(item.url);url(item.url,true)}return Object.fromEntries(a.map(x=>[x,item[x]]))});continue
 }else check(typeof v===typeof example&&(typeof v!=='string'||v.length<=10000)&&(typeof v!=='number'||Number.isFinite(v)),'Invalid '+k)
 if(mediaFields.includes(k))url(v,true)
 if(['maps','embed','instagram','instagramLocation','instagramPostUrl'].includes(k))url(v)
 if(k==='instagram'&&v)check(/^https:\/\/(www\.)?instagram\.com\//i.test(v),'Enter an Instagram profile URL')
 if(k==='embed'&&v)check(/^https:\/\/www.google.com\/maps\/embed/.test(v),'Use a Google Maps embed URL')
 if(k==='slug')check(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(v)&&!db[key].some(r=>r.slug===v&&r.id!==row.id),'Enter a unique lowercase slug with hyphens')
 if(['name','heading','secondLine','brandName'].includes(k))check(v.trim(),k+' is required')
 if(['width','height','thickness'].includes(k))check(v>0&&v<=10000,'Check dimensions')
 row[k]=v
 }
 if(key==='gallery')check(row.image&&row.alternativeText,'Image and alternative text required')
 if(key==='products'){
 check(db.categories.some(c=>c.id===row.categoryId),'Select a category')
 check(['Contact for price','Fixed','Starting from','Range'].includes(row.pricingMode),'Choose a pricing mode')
 if(row.pricingMode==='Range')check(row.minimum>0&&row.maximum>=row.minimum,'Check price range')
 else if(row.pricingMode!=='Contact for price')check(row.price>0&&(row.discount===null||row.discount>0&&row.discount<row.price),'Check price and discount')
 }
 return row
}
export function published(){
 const result={}
 for(const k of Object.keys(seed))if(k!=='media')result[k]=db[k].filter(r=>r.published!==false).sort((a,b)=>a.displayOrder-b.displayOrder)
 result.products=result.products.filter(p=>result.categories.some(c=>c.id===p.categoryId))
 result.categories=result.categories.filter(c=>result.products.some(p=>p.categoryId===c.id))
 return result
}
