import { chromium } from '@playwright/test'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist']})
try{
 const page=await browser.newPage({viewport:{width:1000,height:680}})
 page.on('console',msg=>console.log(msg.text().slice(0,500)))
 page.on('pageerror',e=>console.log('ERROR',e.stack))
 // Drive the actual input and movement loop for a full hike without waiting for every rendered frame.
 await page.route('**/src/main.js*',async handler=>{
  const res=await handler.fetch()
  await handler.fulfill({response:res,body:await res.text()+`
  window.testTrail=(n)=>{
    for(let j=0;j<n;j++)move(1/60)
    return {speed,distance,follow,arrived,summited,summitDistance,total,off,x:p.x,z:p.z,y:p.y,progress}
  }`})
 })
 await page.goto('http://127.0.0.1:5173/')
 await page.waitForSelector('#start:enabled',{timeout:60000})
 const simulate=async(n)=>page.evaluate(x=>window.testTrail(x),n)
 await page.click('#start')
 await page.keyboard.down('w')
 const walk=await simulate(180);console.log('Walk',walk);assert.ok(Math.abs(walk.speed-4)<.01)
 await page.keyboard.down('Shift')
 const sprint=await simulate(110);console.log('Sprint',sprint);assert.ok(Math.abs(sprint.speed-14)<.01)
 await page.keyboard.up('w');await page.keyboard.up('Shift')
 await page.keyboard.press('r');await page.keyboard.press('f');await page.keyboard.down('Space')
 const boost=await simulate(300);console.log('Boost',boost);assert.ok(Math.abs(boost.speed-36)<.01&&boost.follow)
 const summit=await simulate(6200)
 console.log('Summit',summit)
 assert.ok(summit.summited&&!summit.arrived&&!summit.follow&&summit.distance===summit.summitDistance)
 await page.keyboard.press('f')
 const end=await simulate(3100);console.log('Finish',end)
 assert.ok(end.arrived&&end.distance===end.total&&end.off<.01)
 await page.keyboard.up('Space');await page.keyboard.press('h')
 await page.waitForTimeout(650)
 await page.screenshot({path:'research/finish.jpg',quality:92})
}finally{await browser.close()}
