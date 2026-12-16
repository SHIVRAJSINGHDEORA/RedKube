import {$,esc as e,img} from './ui.js'
import {template,money,mediaFields,slug} from './data.js'
document.title='RedKube Administration'
document.head.insertAdjacentHTML('beforeend','<meta name="robots" content="noindex">')
const app=$('#app'),sections={dashboard:'Dashboard',products:'Products',categories:'Categories',homepage:'Homepage Editor',showcase:'Plywood 3D Showcase',about:'About Us',media:'Media Library',gallery:'Instagram Gallery',contact:'Contact & Location',settings:'Website Settings'}
let page='dashboard',data={},type
async function api(path,method='GET',body){
 const file=body instanceof File
 const response=await fetch('/api/admin/'+path,{method,headers:{'X-RedKube':'1','Content-Type':file?body.type:'application/json'},body:file?body:JSON.stringify(body)})
 const json=await response.json()
 if(!response.ok){if(response.status===401)login();throw Error(json.error)}
 return json
}
function notice(text){const el=$('#notice');if(el){el.textContent=text;el.hidden=false;clearTimeout(notice.timer);notice.timer=setTimeout(()=>el.hidden=true,5000)}}
window.addEventListener('unhandledrejection',ev=>{notice(ev.reason.message);ev.preventDefault()})
function login(){
 app.innerHTML='<form class="login"><small>RedKube</small><h2>Admin sign in</h2><label>Username<input required autocomplete="username" name="username"></label><label>Password<input type="password" required autocomplete="current-password" name="password"></label><button class="btn">Sign in</button><p role="alert" id="notice"></p></form>'
 $('form').onsubmit=async ev=>{ev.preventDefault();await api('auth/login','POST',Object.fromEntries(new FormData(ev.target)));shell()}
}
function shell(){
 app.innerHTML=`<div class="admin"><aside><h3>RedKube</h3>${Object.entries(sections).map(([key,title])=>`<button data-page="${key}">${title}</button>`).join('')}<button id="logout">Logout</button></aside><main><div hidden id="notice" role="status"></div><h2 id="heading"></h2><div id="editor"></div></main></div>`
 $('#logout').onclick=async()=>{await api('auth/logout','POST');login()}
 app.onclick=ev=>{const key=ev.target.closest('[data-page]')?.dataset.page;if(key)openPage(key)}
 openPage('dashboard')
}
async function openPage(key){
 page=key;type=({about:'homepage',contact:'settings'})[page]||page
 $('#heading').textContent=sections[key];$('#editor').textContent='Loading…'
 document.querySelectorAll('aside button').forEach(b=>b.classList.toggle('selected',b.dataset.page===key))
 const keys=key==='dashboard'?['products','categories']:[...new Set([type,'media','categories'])]
 const entries=await Promise.all(keys.map(async k=>[k,await api(k)]))
 if(page!==key)return
 Object.assign(data,Object.fromEntries(entries))
 const root=$('#editor');root.onclick=null;root.onchange=null
 if(key==='dashboard'){
 const products=data.products,published=products.filter(r=>r.published).length
 root.innerHTML=`<div class="stats">${[products.length+' products',published+' published',products.length-published+' drafts',data.categories.length+' categories'].map(v=>'<b>'+v+'</b>').join('')}</div><h3>Recently updated</h3>${products.sort((a,b)=>(b.updatedAt||'').localeCompare(a.updatedAt||'')).slice(0,5).map(p=>'<p>'+e(p.name)+'</p>').join('')}<button class="btn" data-page="products">Manage products</button> <button class="btn plain" data-page="media">Upload images</button>`;return
 }
 if(['settings','homepage'].includes(type))return edit(data[type][0])
 if(type==='media')return library()
 root.innerHTML='<div class="tools"><button class="btn" id="add">Add new</button><input type="search" id="find" placeholder="Search" aria-label="Search"><select id="status" aria-label="Status"><option>All</option><option>Published</option><option>Draft</option></select></div><div id="records"></div>'
 $('#add').onclick=()=>edit()
 function list(){
 const rows=data[type].filter(r=>(r.name||r.alternativeText).toLowerCase().includes($('#find').value.toLowerCase())&&(!$('#status').selectedIndex||r.published===($('#status').selectedIndex===1))).sort((a,b)=>a.displayOrder-b.displayOrder)
 $('#records').innerHTML=rows.map((r,i)=>`<div class="record"><b>${e(r.name||r.alternativeText)}</b><span>${r.published?'Published':'Draft'}</span><button data-edit="${i}">Edit</button>${type==='products'?'<button data-copy="'+i+'">Duplicate</button>':''}<button data-del="${i}">Delete</button></div>`).join('')||'<p>No records</p>'
 $('#records').onclick=ev=>{const {edit:i,copy,del}=ev.target.dataset;if(i)edit(rows[i]);if(copy)edit({...rows[copy],id:'',published:false,name:rows[copy].name+' copy',slug:rows[copy].slug+'-copy'});if(del)remove(rows[del])}
 }
 $('#find').oninput=$('#status').onchange=list;list()
}
async function remove(row){
 if(!confirm('Delete '+(row.name||row.alternativeText||'this image')+' permanently?'))return
 await api(type+'/'+row.id,'DELETE');openPage(page);notice('Deleted')
}
const accept='accept="image/jpeg,image/png,image/webp"'
async function upload(file,id=''){
 if(!file)return
 if(id&&!confirm('Replace this unused image?'))return
 return api('media'+(id?'/'+id:''),id?'PATCH':'POST',file)
}
function library(){
 $('#editor').innerHTML=`<label>Upload image · JPEG, PNG or WebP up to 6 MB<input type="file" ${accept}></label><div class="grid">${data.media.map((r,i)=>`<article>${img(r.url,'Media '+(i+1))}<p>${Math.ceil(r.bytes/1024)} KB · ${e(r.updatedAt.slice(0,10))}</p><button class="btn plain" data-copy="${i}">Copy URL</button> <button data-delete="${i}">Delete</button><label>Replace<input type="file" ${accept} data-row="${r.id}"></label></article>`).join('')}</div>`
 $('#editor').onchange=async ev=>{if(ev.target.files&&await upload(ev.target.files[0],ev.target.dataset.row)){openPage('media');notice('Uploaded')}}
 $('#editor').onclick=async ev=>{const {copy,delete:i}=ev.target.dataset;if(i)remove(data.media[i]);if(copy){await navigator.clipboard.writeText(new URL(data.media[copy].url,location.origin).href);notice('URL copied')}}
}
const label=k=>k.replace(/([A-Z])/g,' $1').replace(/^./,v=>v.toUpperCase())
function mediaInput(value){
 return `<div class="picker"><input aria-label="Image URL" list="assets" value="${e(value)}"><input type="file" aria-label="Upload image" ${accept}>${img(value,'Preview',180)}</div>`
}
function pair(k,r){
 return `<div class="pairRow">${k==='images'?mediaInput(r.url)+'<input placeholder="Alternative text" aria-label="Alternative text" value="'+e(r.alt)+'">':'<input placeholder="Specification" aria-label="Specification" value="'+e(r.key)+'"><input placeholder="Value" aria-label="Value" value="'+e(r.value)+'">'}<button type="button" class="remove">Remove</button></div>`
}
function field(k,v){
 let html
 const options=k==='pricingMode'?['Fixed','Starting from','Range','Contact for price'].map(v=>[v,v]):k==='categoryId'?data.categories.map(c=>[c.id,c.name]):null
 if(options)html='<select>'+options.map(([id,name])=>`<option value="${e(id)}" ${id===v?'selected':''}>${e(name)}</option>`).join('')+'</select>'
 else if(mediaFields.includes(k))html=mediaInput(v)
 else if(typeof v==='boolean')html='<input type="checkbox" '+(v?'checked':'')+'>'
 else if(Array.isArray(v))html=v.map(r=>pair(k,r)).join('')+'<button type="button" class="addRow btn plain">Add '+(k==='images'?'image':'specification')+'</button>'
 else if(money.includes(k)||typeof v==='number')html='<input type="number" min="0" step="0.01" value="'+(v===null?'':money.includes(k)?v/100:v)+'">'
 else if(/description|introduction|individual|business|why|variants|features/i.test(k))html='<textarea rows="4">'+e(v)+'</textarea>'
 else html='<input value="'+e(v)+'" '+(['name','slug'].includes(k)?'required':'')+'>'
 return `<div class="field" data-key="${k}"><label>${k==='categoryId'?'Category':label(k)}${money.includes(k)?' (₹)':type==='showcase'&&['width','height','thickness'].includes(k)?' (illustration, mm)':''}</label>${html}</div>`
}
function edit(row){
 const example=template[type],old=row||Object.fromEntries(Object.entries(example).map(([k,v])=>[k,money.includes(k)?null:Array.isArray(v)?[]:typeof v==='boolean'?false:typeof v==='number'?v:k==='pricingMode'?v:'']))
 const keys=Object.keys(example).filter(k=>k!=='id'&&(type==='homepage'?(['introduction','aboutImage','aboutTitle'].includes(k)===(page==='about')):type==='settings'?(['phone','secondPhone','thirdPhone','whatsapp','email','address','hours','maps','embed','instagram','instagramLocation'].includes(k)===(page==='contact')):true))
 $('#editor').innerHTML=`<datalist id="assets">${data.media.map(m=>'<option value="'+e(m.url)+'">').join('')}</datalist><form id="form">${keys.map(k=>field(k,old[k])).join('')}<div class="actions"><button class="btn">Save changes</button><button type="button" id="cancel">Cancel</button></div></form>`
 const form=$('#form')
 function labels(){form.querySelectorAll('.field').forEach(f=>{const input=f.querySelector('input,select,textarea');if(input){input.id='field-'+f.dataset.key;f.firstChild.htmlFor=input.id}})}
 labels()
 $('#cancel').onclick=()=>openPage(page)
 form.onclick=ev=>{const t=ev.target;if(t.classList.contains('remove')&&confirm('Remove this entry?'))t.parentElement.remove();if(t.classList.contains('addRow')){t.insertAdjacentHTML('beforebegin',pair(t.parentElement.dataset.key,{}));labels()}}
 form.oninput=ev=>{if(ev.target.id==='field-name'&&!old.id)$('#field-slug').value=slug(ev.target.value)}
 form.onchange=async ev=>{
 const t=ev.target,parent=t.closest('.picker')
 if(!parent)return
 if(t.files){
 const save=form.querySelector('.actions button')
 save.disabled=true
 try{const file=await upload(t.files[0]);if(!file)return;parent.firstChild.value=file.url}
 finally{save.disabled=false}
 }
 parent.lastChild.src=parent.firstChild.value||'/cube.svg'
 }
 form.onsubmit=async ev=>{
 ev.preventDefault()
 const body={}
 for(const f of form.querySelectorAll('.field')){
 const k=f.dataset.key,t=f.querySelector('input,select,textarea')
 if(Array.isArray(example[k]))body[k]=[...f.querySelectorAll('.pairRow')].map(d=>{const [a,b]=[...d.querySelectorAll('input:not([type=file])')].map(i=>i.value);return k==='images'?{url:a,alt:b}:{key:a,value:b}})
 else body[k]=t.type==='checkbox'?t.checked:t.type==='number'?money.includes(k)?t.value?Math.round(Number(t.value)*100):null:Number(t.value):t.value.trim()
 }
 const submit=form.querySelector('.actions button');submit.disabled=true
 try{await api(type+(old.id?'/'+old.id:''),old.id?'PATCH':'POST',body);openPage(page);notice('Saved successfully')}finally{submit.disabled=false}
 }
}
api('auth/me').then(shell,login)
