export const $=s=>document.querySelector(s)
export const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
export const arrow='<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M3 12h17m-7-7 7 7-7 7"/></svg>'
export const btn=(text,url,cls='')=>`<a class="btn ${cls}" href="${esc(url)}">${esc(text)} ${arrow}</a>`
export const img=(url,alt,w=800)=>`<img loading="lazy" alt="${esc(alt)}" src="${esc((url||'/cube.svg').replace('res.cloudinary.com/','res.cloudinary.com/').replace('/image/upload/','/image/upload/f_auto,q_auto,w_'+w+'/'))}">`
export const specs=r=>(r.specifications||[]).map(t=>`<div class="spec"><b>${esc(t.key)}</b> ${esc(t.value)}</div>`).join('')
