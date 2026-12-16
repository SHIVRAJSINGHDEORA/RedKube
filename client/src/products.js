import {$,esc as e,btn,img,specs} from './ui.js'
const rupees=n=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',minimumFractionDigits:0}).format(n/100)
const amount=p=>p.pricingMode==='Contact for price'?null:p.pricingMode==='Range'?p.minimum:p.discount||p.price
function price(p){
 if(!amount(p))return 'Contact for price'
 return (p.pricingMode==='Range'?rupees(p.minimum)+' – '+rupees(p.maximum):(p.pricingMode==='Starting from'?'From ':'')+(p.discount?'<s>'+rupees(p.price)+'</s> ':'')+rupees(amount(p)))+(p.unit?' / '+e(p.unit):'')
}
const enquire=p=>btn('Enquire','/contact?product='+encodeURIComponent(p.name),'plain')
function cards(list,data){
 return list.map(p=>`<article class="card"><a href="/products/${p.slug}">${img(p.images[0]?.url,p.images[0]?.alt||p.name)}<small>${e(data.categories.find(c=>c.id===p.categoryId)?.name)}</small><h3>${e(p.name)}</h3></a><p>${e(p.shortDescription)}</p><b>${price(p)}</b><p>${e(p.availability)}</p><div class="actions">${btn('View Details','/products/'+p.slug)}${enquire(p)}</div></article>`).join('')
}
export function catalogue(data){
 const {products,categories}=data,q=new URLSearchParams(location.search)
 $('#catalogue').innerHTML=`<small>RedKube Catalogue</small><h1>Our Products</h1><div class="tools"><input type="search" aria-label="Search products" placeholder="Search products" id="search"><button id="filters" class="btn plain" aria-expanded="false">Filters +</button><select aria-label="Sort" id="sort"><option>Featured</option><option>Newest</option><option>Price ↑</option><option>Price ↓</option></select></div><div id="options"><label>Availability<select id="stock"><option value="">All</option>${[...new Set(products.map(p=>p.availability).filter(Boolean))].map(s=>'<option>'+e(s)+'</option>').join('')}</select></label><label><input type="checkbox" id="featured"> Featured only</label></div><div class="tabs">${[{slug:'',name:'All products'},...categories].map(c=>'<button data-cat="'+c.slug+'">'+e(c.name)+'</button>').join('')}</div><div id="results" class="grid" aria-live="polite"></div><button id="more" class="btn">Load more</button>`
 let limit=9,category=q.get('category')||''
 function update(){
 const sort=$('#sort').selectedIndex
 const rows=products.filter(p=>(!category||categories.some(c=>c.slug===category&&c.id===p.categoryId))&&(!$('#stock').value||p.availability===$('#stock').value)&&(!$('#featured').checked||p.featured)&&[p.name,p.shortDescription,p.description,p.variants,p.slug].join(' ').toLowerCase().includes($('#search').value.trim().toLowerCase()))
 rows.sort((a,b)=>!sort?Number(b.featured)-Number(a.featured):sort===1?(b.createdAt||'').localeCompare(a.createdAt||''):!amount(a)||!amount(b)?Number(!amount(a))-Number(!amount(b)):(amount(a)-amount(b))*(sort===2?1:-1))
 $('#results').innerHTML=cards(rows.slice(0,limit),data)||'<p>No matching products. <a href="/products">Clear filters</a></p>'
 $('#more').hidden=limit>=rows.length
 document.querySelectorAll('[data-cat]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.cat===category))
 }
 $('#filters').onclick=()=>$('#filters').setAttribute('aria-expanded',$('#options').classList.toggle('open'))
 document.querySelectorAll('[data-cat]').forEach(b=>b.onclick=()=>{category=b.dataset.cat;history.replaceState(null,'',category?'?category='+category:'/products');update()})
 $('#catalogue').oninput=update;$('#more').onclick=()=>{limit+=9;update()};update()
}
export function details(p,data){
 const wa=data.settings[0].whatsapp,related=data.products.filter(r=>r.id!==p.id&&r.categoryId===p.categoryId).slice(0,3)
 return `<section class="wrap split"><div><img id="large" src="${e(p.images[0]?.url||'/cube.svg')}" alt="${e(p.images[0]?.alt||p.name)}">${p.images.length>1?p.images.map(i=>`<button data-thumb="${e(i.url)}">${img(i.url,i.alt||p.name,160)}</button>`).join(''):''}</div><div><small>${e(data.categories.find(c=>c.id===p.categoryId)?.name)}</small><h1>${e(p.name)}</h1><p>${e(p.shortDescription)}</p><h3>${price(p)}</h3><p>${e(p.description)}</p>${specs(p)}<p>${e(p.variants)}</p><b>${e(p.availability)}</b><div class="actions">${enquire(p)}${wa?btn('WhatsApp','https://wa.me/'+wa.replace(/\D/g,'')+'?text='+encodeURIComponent('Please send details for '+p.name+' '+location.href)):''}</div></div></section>${related.length?'<section class="wrap pale"><h2>Related products</h2><div class="grid">'+cards(related,data)+'</div></section>':''}`
}
