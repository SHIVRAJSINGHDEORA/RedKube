import {seed} from './data.js'
import {$,esc as e,arrow,btn,img,specs} from './ui.js'
import {catalogue,details} from './products.js'
const path=location.pathname.replace(/\/$/,'')||'/',home=path==='/',app=$('#app'),env=import.meta.env||{}
const nav={'/':'Home','/products':'Products','/about':'About Us','/contact':'Contact Us'}
let controller
function metadata(s,p,title){
 document.title=p?.seoTitle||(title?title+' | RedKube':s.seoTitle)
 const url=(env.VITE_SITE_URL||location.origin)+path,description=p?.seoDescription||p?.shortDescription||s.seoDescription
 document.querySelectorAll('[data-meta]').forEach(el=>el.remove())
 document.head.insertAdjacentHTML('beforeend',`<link data-meta rel="canonical" href="${e(url)}"><meta data-meta name="description" content="${e(description)}"><meta data-meta property="og:title" content="${e(document.title)}"><meta data-meta property="og:url" content="${e(url)}"><meta data-meta property="og:description" content="${e(description)}"><meta data-meta property="og:image" content="${e(new URL(p?.images[0]?.url||'/hero.webp',url))}">`)
 const script=document.createElement('script');script.type='application/ld+json';script.dataset.meta='';script.textContent=JSON.stringify({'@context':'https://schema.org','@type':p?'Product':'Organization',name:p?.name||s.brandName,url,description});document.head.append(script)
}
function render(data,loading=false){
 controller?.abort();controller=new AbortController()
 const {homepage:[h],settings:[s],categories,showcase,products,gallery}=data
 const product=products.find(p=>path==='/products/'+p.slug)
 const navigation=Object.entries(nav).map(([url,name])=>`<a href="${url}" ${url===path||url==='/products'&&product?'aria-current="page"':''}>${name}</a>`).join('')
 const logo=`<a class="logo" href="/" aria-label="RedKube home"><img src="${e(s.logo)}" alt="">${s.logo==='/cube.svg'?'<span>R<i>e</i>dkube</span><sup>®</sup>':''}</a>`
 const cat=c=>'/products?category='+encodeURIComponent(c.slug)
 const phones=[s.phone,s.secondPhone,s.thirdPhone].filter(Boolean)
 const dial=number=>'tel:'+number.replace(/[^+0-9]/g,'')
 const contact=`<div class="links">${phones.map(number=>'<a href="'+dial(number)+'">'+e(number)+'</a>').join('')}${s.email?'<a href="mailto:'+e(s.email)+'">'+e(s.email)+'</a>':''}${s.whatsapp?'<a href="https://wa.me/'+s.whatsapp.replace(/\D/g,'')+'">WhatsApp</a>':''}${s.instagram?'<a href="'+e(s.instagram)+'">Instagram ↗</a>':''}${s.maps?'<a href="'+e(s.maps)+'">Get Directions ↗</a>':''}</div>`
 const locationBlock=`<section class="wrap split"><div><small>Contact & Location</small><h2>Get in touch</h2><p>${e(s.address)}<br>${e(s.hours)}</p>${s.instagramLocation?btn('Instagram location',s.instagramLocation):''}</div>${contact}${s.embed?'<iframe loading="lazy" title="RedKube location" src="'+e(s.embed)+'"></iframe>':''}</section>`
 const enquiries=`<section class="pair" id="enquire">${['individual','business'].map((k,i)=>`<article><small>${i?'Business enquiries':'Personal enquiries'}</small><h2>${i?'For businesses':'For your home'}</h2><p>${e(h[k])}</p>${btn(phones.length?'Call RedKube':'Message on Instagram',phones.length?dial(phones[0]):s.instagram,'outline')}${s.whatsapp?btn('WhatsApp','https://wa.me/'+s.whatsapp.replace(/\D/g,'')+'?text='+encodeURIComponent(h[k])):''}</article>`).join('')}</section>`
 const about=`<section class="wrap split about">${img(h.aboutImage,'Wood laminate interior',1100)}<div><small>${e(s.tagline)}</small><${home?'h2':'h1'}>${e(h.aboutTitle)}</${home?'h2':'h1'}><p>${e(h.introduction)}</p>${home?btn('About Us','/about'):btn('Explore Products','/products')}</div></section>`
 const why=`<section class="wrap pale"><h2>Why RedKube</h2><div class="grid">${h.why.split('\n').map((v,i)=>'<article><small>0'+(i+1)+'</small><h3>'+e(v)+'</h3></article>').join('')}</div></section>`
 const hero=`<section class="hero"><img id="scene" fetchpriority="high" src="${e(h.hero)}" alt=""><div class="copy"><small>${e(h.subtitle)}</small><h1>${e(h.heading)}<br>${e(h.secondLine)}<em>.</em></h1><div class="actions">${btn(h.primary,'/products')}${btn(h.secondary,'/contact','outline')}</div></div><div class="heroFoot"><a href="#collection"><span>${arrow}</span>Scroll to explore</a>${h.secondImage?`<div class="pager"><b id="count">01</b><i></i>02<button aria-label="Previous image">${arrow}</button><button aria-label="Next image">${arrow}</button></div>`:''}</div></section>`
 const collection=`<section class="wrap collection" id="collection"><small>Interactive 3D Showcase</small><h2>Explore Our Plywood Collection</h2><div role="tablist" aria-label="Plywood grade">${showcase.map((g,i)=>`<button role="tab" id="grade${i}" aria-controls="panel">${e(g.name)}</button>`).join('')}</div><div class="split" role="tabpanel" id="panel"><div id="viewer"></div><div id="description"></div></div></section>`
 const cats=`<section class="wrap pale"><h2>Product Categories</h2><div class="grid">${categories.filter(c=>c.featured).map(c=>`<a class="card" href="${cat(c)}">${img(c.image,c.name)}<h3>${e(c.name)} ↗</h3><p>${e(c.description)}</p></a>`).join('')}</div>${btn('View All Products','/products')}</section>`
 const social=`<section class="wrap"><small>Instagram</small><h2>@redkube_hardware</h2><div class="grid">${gallery.map(g=>`<a href="${e(g.instagramPostUrl||s.instagram)}">${img(g.image,g.alternativeText)}</a>`).join('')}</div>${btn('Follow RedKube on Instagram',s.instagram)}</section>`
 const selected=new URLSearchParams(location.search).get('product')
 const content=home?hero+(showcase.length?collection:'')+(h.showCategories?cats:'')+(h.showAbout?about:'')+(h.showWhy?why:'')+(h.showEnquiries?enquiries:'')+(h.showGallery&&s.instagram?social:'')+locationBlock:path==='/about'?about+why+enquiries:path==='/contact'?`<section class="wrap"><small>RedKube</small><h1>${selected?'Enquire about '+e(selected):'Contact Us'}</h1>${selected?contact:''}</section>`+enquiries+locationBlock:loading?'<section class="wrap skeleton" role="status">Loading catalogue…</section>':path==='/products'?'<section class="wrap" id="catalogue"></section>':product?details(product,data):'<section class="wrap"><h1>404 — Page unavailable</h1>'+btn('Back to home','/')+'</section>'
 app.innerHTML=`<header>${logo}<nav id="nav">${navigation}</nav>${btn('Enquire Now','/contact#enquire','enquire')}<button id="menu" aria-label="Menu" aria-controls="nav" aria-expanded="false">☰</button></header><main>${content}</main><footer><div>${logo}<p>${e(s.tagline)}<br>DECORATIVE LAMINATES</p></div><div class="links">${navigation}</div><div class="links">${categories.map(c=>'<a href="'+cat(c)+'">'+e(c.name)+'</a>').join('')}</div>${contact}<p>© ${new Date().getFullYear()} RedKube</p></footer>`
 metadata(s,product,home?'':product?.name||nav[path]||'Page unavailable')
 $('#menu').onclick=()=>$('#menu').setAttribute('aria-expanded',$('nav').classList.toggle('open'))
 document.onkeydown=ev=>{if(ev.key==='Escape'&&$('nav.open')){$('#menu').click();$('#menu').focus()}}
 if($('#catalogue'))catalogue(data)
 document.querySelectorAll('[data-thumb]').forEach(t=>t.onclick=()=>{$('#large').src=t.dataset.thumb;$('#large').alt=t.querySelector('img').alt})
 if(home){
 let index=0
 document.querySelectorAll('.pager button').forEach(b=>b.onclick=()=>{index=1-index;$('#scene').src=[h.hero,h.secondImage][index];$('#count').textContent='0'+(index+1);$('.pager').classList.toggle('next',!!index)})
 if(showcase.length)setupViewer(showcase,controller.signal)
 }
 if(location.hash==='#collection')$('#collection')?.scrollIntoView()
 if(location.hash==='#enquire')$('#enquire')?.scrollIntoView()
}
function setupViewer(rows,signal){
 const tabs=[...document.querySelectorAll('[role=tab]')],area=$('#viewer')
 let active,viewer
 function select(i){
 active=rows[i]
 tabs.forEach((tab,n)=>{tab.setAttribute('aria-selected',n===i);tab.tabIndex=n===i?0:-1})
 $('#panel').setAttribute('aria-labelledby','grade'+i)
 $('#description').innerHTML=`<small>RedKube Plywood</small><h2>${e(active.name)}</h2><p>${e(active.description)}</p><p>${e(active.features)}</p>${specs(active)}${btn('Enquire Now','/contact?product='+encodeURIComponent(active.name+' plywood'))}`
 if(viewer)viewer.update(active);else area.innerHTML=img(active.fallbackImage,active.name+' illustrative preview')
 }
 tabs.forEach((t,i)=>{t.onclick=()=>select(i);t.onkeydown=ev=>{const n={ArrowRight:(i+1)%rows.length,ArrowLeft:(i+rows.length-1)%rows.length,Home:0,End:rows.length-1}[ev.key];if(n!=null){ev.preventDefault();tabs[n].focus();select(n)}}})
 select(0)
 const observer=new IntersectionObserver(async ([entry])=>{
 if(!entry.isIntersecting)return
 observer.disconnect()
 const module=await import('./viewer.js')
 if(!signal.aborted)viewer=module.mount(area,active,signal)
 },{rootMargin:'80px'})
 observer.observe(area);signal.onabort=()=>observer.disconnect()
}
if(path.startsWith('/admin')){
 document.head.insertAdjacentHTML('beforeend','<meta name="robots" content="noindex">')
 if(env.VITE_ADMIN_URL&&new URL(env.VITE_ADMIN_URL).origin!==location.origin)location.replace(env.VITE_ADMIN_URL)
 else import('./admin.js')
}else{
 render({...seed,products:[],categories:[],showcase:home?seed.showcase:[]},true)
 async function load(){
 try{const res=await fetch((env.VITE_API_URL||'/api')+'/site',{signal:AbortSignal.timeout(25000)});if(!res.ok)throw Error();render(await res.json())}
 catch{const el=$('.skeleton')||$('main');if(el.classList.contains('skeleton'))el.textContent='';el.insertAdjacentHTML('beforeend','<p class="wrap">Live catalogue unavailable. <button class="btn" id="retry">Retry</button></p>');$('#retry').onclick=()=>location.reload()}
 }
 load()
}
