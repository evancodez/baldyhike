import {chromium} from '@playwright/test'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist']})
try{
 const page=await browser.newPage({viewport:{width:1120,height:690}})
 const errors=[]
 page.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(-1700));errors.push(m.text())}})
 page.on('pageerror',e=>{console.log(e);errors.push(e)})
 await page.route('**/src/main.js*',async route=>{
  const res=await route.fetch()
  await route.fulfill({response:res,body:await res.text()+`
   import {buildings,lots} from './sites.js'
   window.place=(name,dx,dz,alt)=>{
    const site=buildings.find(s=>s.name===name)
    const {x,z,level}=site
    if(!playing)start(0)
    mode='walk';last.x=Infinity
    p.copy(pt(x+dx,z+dz))
    yaw=Math.atan2(-dx,-dz)
    pitch=Math.atan2(level+3.5-p.y-1.68,Math.hypot(dx,dz))
    if(alt){
     beginFlight()
     p.y=level+alt;flight.clear=true;flight.yaw=yaw
     look=Math.atan2(alt,Math.hypot(dx,dz))-.14
    }
    $('frame').hidden=true;$('notice').hidden=true
    return {sites:buildings.length,lots:lots.length,x:p.x,z:p.z,yaw,pitch,inside:occupied(p.x,p.z,.4),collision:blocked(x,z,0,[],()=>false)}
   }
  `})
 })
 await page.goto('http://127.0.0.1:5173/')
 await page.waitForSelector('#start:enabled',{timeout:60000})
 for(const [file,...args] of [
  ['museum','Giant Forest Museum',-21,-22],
  ['lodge','Wuksachi Lodge',-28,22],
  ['center','Lodgepole Visitor Center',-21,-13],
  ['grove','Grant Grove Visitor Center',-6,34],
  ['village','Grant Grove Visitor Center',-50,190,163]
 ]){
  const state=await page.evaluate(a=>window.place(...a),args)
  console.log(file,state)
  assert.equal(state.sites,363)
  assert.equal(state.lots,53)
  assert(state.collision)
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
  await page.screenshot({path:'research/'+file+'.jpg',quality:90})
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
