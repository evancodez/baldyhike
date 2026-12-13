import assert from 'node:assert/strict'
import {chromium} from '@playwright/test'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist']})
try{
 const page=await browser.newPage({viewport:{width:1100,height:700}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,500))})
 await page.route('**/src/main.js*',async handler=>{
  const res=await handler.fetch()
  await handler.fulfill({response:res,body:await res.text()+`
   import {contact} from './vehicles.js'
   window.state=(steps=0)=>{
    for(let j=0;j<steps;j++)move(1/60)
    return {mode,speed,y:p.y,ground:height(p.x,p.z),distance,total,localTrail,follow,arrived,returning}
   }
   window.checkCamp=()=>{
    const [kind,name,path]=atlas.lines.find(l=>l[3]==='osm1434228118')
    const collisions=[]
    for(let i=1;i<path.length;i++){
     const [x,z]=path[i-1],[a,b]=path[i],dir=Math.atan2(a-x,b-z)
     if(i===1||Math.hypot(x-p.x,z-p.z)>19){
      p.copy(pt(x,z));camera.position.copy(p);last.x=Infinity;refresh()
     }
     for(let j=0;j<10;j++){
      const u=x+(a-x)*j/10,v=z+(b-z)*j/10
      if(blocked(u,v,dir,obstacles,inLake)){
       collisions.push([u,v,obstacles.filter(([X,Z,r])=>Math.hypot(X-u,Z-v)<r+2.4).slice(0,2)])
       break
      }
     }
    }
    // Drive the shoreline under power with a fallen log and a tall rock in the way.
    beginDrive(nearestLine(1211,179,2))
    const start=p.clone(),dir=new V(Math.sin(auto.yaw),0,Math.cos(auto.yaw))
    const bumps=[.23,1.18].map((h,i)=>{
     const q=start.clone().addScaledVector(dir,6+12*i)
     return [q.x,q.z,i?1.2:1,h]
    })
    let lift=0
    for(let step=0;step<180;step++){
     drive(1/60,p,{KeyW:true},camera,0,0,[...obstacles,...bumps],inLake)
     lift=Math.max(lift,auto.lift)
    }
    const travelled=p.distanceTo(start)
    beginDrive(nearestLine(1211,179,2))
    return {kind,name,count:path.length,collisions,lift,travelled}
   }
   window.physics=()=>{
    const t=forestHits.find(([x,z])=>Math.hypot(p.x-x,p.z-z)<35)
    const [a,b]=t
    const tree=blocked(a,b,0,obstacles,inLake)
    const rock=rockHits.find(v=>v[3]>.1&&v[3]<.55)
    const lift=contact(rock[0],rock[1],[rock])-height(rock[0],rock[1])
    const f=new V(Math.sin(auto.yaw),0,Math.cos(auto.yaw))
    const origin=p.clone(),barrier=origin.clone().addScaledVector(f,4.5)
    auto.speed=52
    drive(.1,p,{KeyW:true,ShiftLeft:true},camera,0,0,[[barrier.x,barrier.z,.3]],inLake)
    const impact=auto.hit&&auto.speed===0&&p.distanceTo(origin)<3
    const stop=p.clone()
    drive(.1,p,{KeyS:true},camera,0,0,[[barrier.x,barrier.z,.3]],inLake)
    const reverse=p.distanceTo(stop)>0&&auto.speed<0
    park(p,nearestLine(origin.x,origin.z,2))
    const block=blocked(p.x,p.z,auto.yaw,[[p.x,p.z,1,1.7]],inLake)
    const crawl=!blocked(p.x,p.z,auto.yaw,[[p.x,p.z,1,.38]],inLake)
    const roll=[.23,.86,1.2].every(h=>{
     const bump=[[p.x,p.z,.6,h]]
     return !blocked(p.x,p.z,auto.yaw,bump,inLake)&&contact(p.x,p.z,bump)>p.y+h-.02
    })
    return {tree,lift,impact,reverse,block,crawl,roll}
   }
  `})
 })
 await page.goto('http://127.0.0.1:5173/')
 const state=(n=0)=>page.evaluate(x=>window.state(x),n)
 const shot=async name=>page.screenshot({path:'research/'+name+'.jpg',quality:88})
 await page.click('#tok',{timeout:60000})
 await shot('lodgepole')
 const hike=async()=>{
  await page.keyboard.press('f');await page.keyboard.down('Space')
  const result=await state(6100)
  await page.keyboard.up('Space')
  assert.ok(result.arrived&&!result.follow&&result.distance===result.total)
  return result
 }
 const falls=await hike()
 assert.equal(falls.localTrail,'Tokopah Falls')
 assert.ok(falls.y>2200&&falls.y<2250)
 await shot('falls')
 const back=await hike()
 assert.ok(back.returning&&back.y<2100)
 console.log('Tokopah out and back',falls.total,falls.y,back.y)
 await page.keyboard.press('m')
 await page.getByRole('button',{name:'Drive',exact:true}).click()
 await page.click('#go')
 await shot('drive')
 const physics=await page.evaluate(()=>window.physics())
 console.log(physics)
 assert.ok(Object.values(physics).every(Boolean))
 await page.keyboard.press('c');await page.keyboard.press('r')
 await page.keyboard.press('v');await page.keyboard.down('Space')
 const flight=await state(30)
 await page.keyboard.up('Space')
 assert.ok(flight.mode==='fly'&&flight.speed>300&&flight.y-flight.ground>=108)
 await shot('plane')
 await page.keyboard.press('v')
 assert.equal((await state()).mode,'walk')
 await page.keyboard.press('x')
 assert.equal((await state()).mode,'drive')
 await page.keyboard.press('m')
 await page.getByRole('button',{name:'4×4',exact:true}).click()
 await page.click('#go')
 await shot('rock')
 console.log('Flight, walk, off-road',await state())
 await page.keyboard.press('m')
 await page.getByRole('button',{name:'Hike',exact:true}).click()
 await page.fill('#query','Mist Falls')
 await page.click('#go')
 assert.equal((await state()).localTrail,'Mist Falls')
 await shot('mist-trail')
 const camp=await page.evaluate(()=>window.checkCamp())
 console.log(JSON.stringify(camp).slice(0,1200))
 await shot('shore-road')
 assert.equal(camp.kind,3)
 assert.ok(camp.travelled>30&&camp.lift>.2)
 assert.deepEqual(camp.collisions,[])
 assert.deepEqual(errors,[])
}finally{await browser.close()}
