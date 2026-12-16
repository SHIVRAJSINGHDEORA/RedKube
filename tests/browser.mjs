import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const base=process.env.TEST_URL||'http://localhost:3000'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--enable-unsafe-swiftshader']})
try{
const errors=[]
const page=await browser.newPage({reducedMotion:'reduce'})
page.on('pageerror',e=>errors.push(e.message))
page.setDefaultTimeout(7000)
for(const path of ['/products','/products/mr-grade-plywood','/about','/contact','/unknown','/']){
 await page.goto(base+path,{waitUntil:'networkidle'})
 for(const width of [320,375,390,480,600,768,920,1024,1280,1440,1920]){
 await page.setViewportSize({width,height:844})
 await page.waitForTimeout(60)
 const overflow=await page.evaluate(()=>document.body.scrollWidth-innerWidth)
 assert.ok(overflow<=0,path+' at '+width+'px overflows by '+overflow)
 }
 if(path!=='/')assert.equal(await page.locator('#viewer').count(),0)
 console.log(path,'passed 11 widths')
}
await page.setViewportSize({width:390,height:844})
await page.getByLabel('Menu').click()
await page.keyboard.press('Escape')
assert.equal(await page.getByLabel('Menu').getAttribute('aria-expanded'),'false')
await page.getByLabel('Next image').click()
assert.equal(await page.locator('#count').textContent(),'02')
await page.locator('#collection').scrollIntoViewIfNeeded()
await page.waitForSelector('canvas,.board')
for(const name of ['MR Grade','BWP Grade','Gold','Club']){
 await page.getByRole('tab',{name}).click()
 assert.equal(await page.locator('#description h2').textContent(),name)
 assert.ok(await page.locator('canvas').count()<=1)
}
await page.goto(base+'/products',{waitUntil:'networkidle'})
await page.locator('[data-cat=plywood]').click()
await page.fill('#search','gold')
assert.equal(await page.locator('.card').count(),1)
await page.getByText('View Details').click()
await page.waitForURL('**/gold-plywood')
await page.route('**/api/site',route=>route.abort())
await page.goto(base+'/products')
await page.waitForSelector('#retry')
assert.equal(await page.locator('.card').count(),0)
await page.goto(base+'/')
await page.waitForSelector('#retry')
assert.ok(await page.locator('.hero').isVisible())
assert.deepEqual(errors,[])
console.log('Navigation, gallery, tabs, filters, details, failed API passed')
}finally{await browser.close()}
