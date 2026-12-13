import assert from 'node:assert/strict'
import {chromium} from '@playwright/test'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist']})
try{
 const page=await browser.newPage({viewport:{width:1024,height:660}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,500))})
 await page.addInitScript(()=>{
  const pad={mapping:'standard',connected:true,index:0,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}
  window.testPad=pad
  Object.defineProperty(navigator,'getGamepads',{value:()=>pad.connected?[pad]:[]})
 })
 await page.route('**/src/main.js*',async route=>{
  const res=await route.fetch()
  await route.fulfill({response:res,body:await res.text()+`
  window.current=()=>({playing,mode,speed,localTrail,controller,follow,yaw,hood:auto.hood,clear:flight.clear,menu:panel.open,focus:document.activeElement.id})
  `})
 })
 await page.goto('http://127.0.0.1:5173/')
 await page.waitForSelector('#start:enabled',{timeout:60000})
 const state=async(buttons=[],axes=[0,0,0,0],frames=3)=>page.evaluate(async ([buttons,axes,frames])=>{
  window.testPad.axes=axes
  window.testPad.buttons.forEach((b,i)=>{b.value=buttons.includes(i)?1:0;b.pressed=!!b.value})
  for(let j=0;j<frames;j++)await new Promise(requestAnimationFrame)
  return window.current()
 },[buttons,axes,frames])
 const press=async i=>{await state([i]);return state()}
 const nav=await press(13)
 console.log(nav)
 assert.equal(nav.focus,'tok')
 const hike=await press(0)
 assert.equal(hike.localTrail,'Tokopah Falls')
 const dead=await state([],[.05,.1,.01,-.03])
 assert.equal(dead.speed,0)
 const walking=await state([7],[0,-1,.6,.1],12)
 assert.ok(walking.speed>1&&walking.yaw!==dead.yaw)
 await state()
 assert.equal((await press(0)).follow,true)
 assert.equal((await press(2)).mode,'drive')
 assert.equal((await press(0)).hood,true)
 const car=await state([7],[.4,0,0,0],12)
 console.log('Driving',car)
 assert.ok(car.speed>0)
 assert.equal((await press(3)).mode,'fly')
 assert.equal((await press(0)).clear,true)
 assert.equal((await press(0)).clear,false)
 assert.equal((await press(1)).mode,'walk')
 assert.equal((await press(8)).menu,true)
 await press(5)
 assert.equal((await press(0)).mode,'drive')
 assert.equal((await press(9)).menu,true)
 assert.equal((await press(1)).menu,false)
 await page.evaluate(()=>window.testPad.connected=false)
 assert.equal((await state()).menu,true)
 assert.deepEqual(errors,[])
 console.log('Standard pad bindings and disconnect pause passed')
}finally{await browser.close()}
