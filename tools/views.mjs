// Capture the guide postcards directly from the game at representative trail stops.
import assert from 'node:assert/strict'
import {chromium} from '@playwright/test'
import {writeFileSync} from 'node:fs'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist']})
try{
 const page=await browser.newPage({viewport:{width:1000,height:640}})
 page.on('console',msg=>console.log(msg.text().slice(-1300)))
 page.on('pageerror',e=>console.error(e.stack))
 await page.route('**/src/main.js*',async route=>{
  const res=await route.fetch()
  await route.fulfill({response:res,body:await res.text()+`
   window.visit=(i)=>{
    travel(sights[i]);hidden=true;$('frame').hidden=true;$('notice').hidden=true
    return {name:sights[i].name,y:p.y}
   }
   window.previewPhoto=()=>{
    draw(mode)
    const image=document.createElement('canvas')
    image.width=500;image.height=320
    image.getContext('2d').drawImage(canvas,0,0,500,320)
    return image.toDataURL('image/jpeg',.84)
   }
  `})
 })
 await page.goto('http://127.0.0.1:5173/')
 await page.waitForSelector('#start:enabled',{timeout:60000})
 for(const i of (process.argv.length>2?process.argv.slice(2).map(Number):Array.from({length:16},(_,i)=>i))){
  console.log(i,await page.evaluate(index=>window.visit(index),i))
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
  const data=await page.evaluate(()=>window.previewPhoto())
  assert.ok(data.length>4500)
  writeFileSync('public/assets/view-'+i+'.jpg',Buffer.from(data.split(',')[1],'base64'))
 }
}finally{await browser.close()}
