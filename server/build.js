import fs from 'node:fs'
import {seed} from '../client/src/data.js'
import {execFileSync} from 'node:child_process'
const dir='client/dist'
const local=process.argv.includes('--local')
if(local){
 fs.mkdirSync(dir,{recursive:true})
 fs.cpSync('client/public',dir,{recursive:true})
 fs.cpSync('client/src',dir+'/src',{recursive:true})
 fs.copyFileSync('client/index.html',dir+'/index.html')
}else{
 execFileSync('vite',['build','client'],{stdio:'inherit'})
}
const site=process.env.VITE_SITE_URL||process.env.CLIENT_URL||'http://localhost:3000'
const routes=['','products','about','contact',...seed.products.map(p=>'products/'+p.slug)]
const links=routes.map(route=>'<url><loc>'+new URL('/'+route,site).href+'</loc></url>')
fs.writeFileSync(dir+'/sitemap.xml','<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+links.join('')+'</urlset>')
fs.appendFileSync(dir+'/robots.txt','Sitemap: '+site+'/sitemap.xml\n')
const html=fs.readFileSync(dir+'/index.html','utf8')
for(const route of ['admin','about','contact','products']){
 const title=({admin:'Administration',about:'About Us',contact:'Contact Us',products:'Our Products'})[route]
 fs.mkdirSync(dir+'/'+route,{recursive:true})
 fs.writeFileSync(dir+'/'+route+'/index.html',html.replace(/<title>.*?<\/title>/,'<title>'+title+' | RedKube</title>'+(route==='admin'?'<meta name="robots" content="noindex">':'')))
}
console.log(local?'Local browser modules packaged':'Production assets packaged')
