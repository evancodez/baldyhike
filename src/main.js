import {dock,pool,poolDeck} from './montecito.js'
import {village,occupied,entry} from './sites.js'
import {treeLine,distantTrees} from './highcountry.js'
import {wildlife,animateDeer,updrafts,soar} from './wildlife.js'
import {sights,guide,viewpoint,takePhoto} from './guide.js'
import {readPad,controller,rumble} from './pad.js'
import {cascades} from './falls.js'
import {prepareMap,navigatorMap,worldMap} from './map.js'
import {car,auto,drive,blocked,park,plane,flight,launchFlight,fly} from './vehicles.js'
import {inside,atlas,nearestLine} from './region.js'
let mode='walk',orbit=0,look=0,photo=false,zoom=false
import {lighting,timeOfDay,period,T,V,scene,camera,clock,renderer,draw,sky,src,quality,clamp,mix} from './world.js'
import {load,terrain,detail,route,pt,height,ground} from './terrain.js'
import {forest,refreshForest,trunks,forestHits} from './forest.js'
import {camp,debris,scatter,rockHits,pollen} from './details.js'
import {motor,sound,audible,ambience,footVolume,setFootVolume} from './audio.js'
const $=id=>document.getElementById(id),panel=$('panel'),canvas=$('view')
document.querySelectorAll('svg:not([viewBox])').forEach(el=>el.setAttribute('viewBox','0 0 24 24'))
const p=new V(),last=new V(-5000,0,0),temp=new V()
let ready=false,playing=false,follow=false,arrived=false,drag=false,freeLook=0,yaw=0,pitch=0,speed=0,sensitivity=.0021,bob=true,steps=0,qualityMode='High',hidden=false
let pad={},keys={},distance=0,off=0,total,progress=0,trail=[],cumulative=[],stops=[],lastT,noticeTimer,now=0
const mapImg=new Image()
let returning=false,localTrail="",original=[]
let summited=false,summitDistance=0
let lastHUD=''
function visitCamp(){
 start(0)
 p.copy(pt(1136,310));yaw=-2.74;pitch=-.105
 show('Montecito Sequoia &nbsp; · &nbsp; R to return to the trail')
}
const titleCamera=()=>{
 camera.position.set(278,height(278,2852)+5,2852)
 camera.lookAt(148,camera.position.y-28,2917)
}
const nearest=()=>{
 let best=Infinity,index=0
 for(let i=0;i<trail.length;i++){
  let d=(trail[i].x-p.x)**2+(trail[i].z-p.z)**2
  if(d<best){best=d;index=i}
 }
 return [index,Math.sqrt(best)]
}
function along(d,target=new V()){
 d=clamp(d,0,total);let low=0,high=trail.length-1
 while(high-low>1){
  let mid=(low+high)>>1
  if(cumulative[mid]<d)low=mid;else high=mid
 }
 return target.lerpVectors(trail[low],trail[high],(d-cumulative[low])/(cumulative[high]-cumulative[low]||1))
}
function turn(){
 let q=along(distance+7),a=along(distance-2)
 if(localTrail==='Tokopah Falls'&&!returning&&total-distance<34){
  const k=1-(total-distance)/34
  q.x+=k*27;q.z+=k*29
 }
 if(!localTrail&&total-distance<20){
  const look=1-(total-distance)/20
  q.x-=Math.sin(.75)*14*look;q.z+=Math.cos(.75)*14*look
 }
 return Math.atan2(q.x-a.x,q.z-a.z)
}
function show(s,ms=3500){
 $('notice').innerHTML=s;$('notice').style.opacity=1;clearTimeout(noticeTimer)
 noticeTimer=setTimeout(()=>$('notice').style.opacity=0,ms)
}
function position(i){
 distance=cumulative[i];progress=i;p.copy(trail[i]);off=0;speed=0
 summited=i>route.summit
 yaw=i===trail.length-1?-.75:i===route.summit?Math.PI/2:turn();pitch=i===trail.length-1?-.15:-.06;follow=false;arrived=false;freeLook=0
 last.x=-5000
}
function resize(){
 let scale=Math.min(devicePixelRatio,qualityMode==='Ultra'?2:1.4,Math.sqrt((qualityMode==='Ultra'?5.2e6:qualityMode==='High'?2.5e6:1.25e6)/(innerWidth*innerHeight)))
 renderer.setSize(innerWidth*scale,innerHeight*scale,false)
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
}
function qualityChange(){
 quality(qualityMode);resize();last.x=-5000
}
function refresh(){
 if(camera.position.distanceTo(last)<(mode==='fly'?48:7))return
 last.copy(camera.position);detail(last);distantTrees(last,qualityMode);refreshForest(last,qualityMode==='Ultra'?112:qualityMode==='High'?86:62);scatter(last,mode==='fly')
 obstacles=forestHits.concat(rockHits,trunks.filter(([x,z])=>Math.abs(p.x-x)<48&&Math.abs(p.z-z)<48))
}
function closest(x,z,kind){
 let q=nearestLine(x,z,kind,2)
 if(q&&q.dist<55)return q
 let d=Infinity,best
 for(let [k,,path] of atlas.lines){
  if(kind===2?k!==2&&k!==3:k!==1)continue
  for(let v of path){
   const r=(v[0]-x)**2+(v[1]-z)**2
   if(r<d){d=r;best=v}
  }
 }
 return nearestLine(...best,kind)
}
function offroad(x,z,heading){
 // Find a clear patch in concentric rings around the selected ground point.
 p.copy(pt(x,z));mode='drive';camera.position.copy(p);last.x=Infinity;refresh()
 for(let r=0;r<=26;r+=2)for(let i=0;i<Math.max(1,r*3);i++){
  const a=i*2.4,u=x+r*Math.cos(a),v=z+r*Math.sin(a)
  if(blocked(u,v,heading,obstacles,inLake))continue
  if(Math.abs(height(u+1,v)-height(u-1,v))>1.5||Math.abs(height(u,v+1)-height(u,v-1))>1.5)continue
  beginDrive({x:u,z:v,seg:{dx:Math.sin(heading),dz:Math.cos(heading)}})
  show('4×4 &nbsp; · &nbsp; Hold X to crawl, Shift to boost or R to find a road',5000)
  return
 }
 beginDrive(closest(x,z,2));show('No clear ground nearby &nbsp; · &nbsp; Starting on the nearest road')
}
function beginDrive(q){
 if(!q)q=playing?closest(p.x,p.z,2):nearestLine(1640,219,2)
 playing=true;mode='drive';orbit=look=0
 follow=false;plane.visible=false;speed=0;last.x=Infinity
 $('frame').classList.add('play');$('hud').hidden=false;$('frame').hidden=hidden=false;$('notice').hidden=false
 park(p,q);refreshCar()
 if(panel.open||controller||navigator.userActivation.isActive)resume()
 show(controller?'Left stick to steer · RT to accelerate · LT to reverse · Press a stick to crawl':'W / S to drive or reverse &nbsp; · &nbsp; A / D to steer &nbsp; · &nbsp; Space to brake &nbsp; · &nbsp; Shift to boost &nbsp; · &nbsp; X to crawl',5100)
}
function refreshCar(){
 drive(0,p,{},camera,0,0,[],inLake)
 refresh()
}
function beginFlight(){
 car.visible=false
 if(!playing)p.copy(pt(17960,-10290))
 playing=true;mode='fly';orbit=look=0
 follow=false;plane.visible=true;speed=0;last.x=-5000
 $('frame').classList.add('play');$('hud').hidden=false;$('frame').hidden=hidden=false;$('notice').hidden=false
 launchFlight(p);if(panel.open||controller||navigator.userActivation.isActive)resume();show(controller?'Left stick to bank and pitch · RT / LT for throttle · Right stick to look':'A / D to bank &nbsp; · &nbsp; ↑ / ↓ to climb or descend &nbsp; · &nbsp; W / S to adjust speed',5400)
}
function onFoot(){
 if(mode==='fly'){
  const q=nearestLine(p.x,p.z,1,1)
  if(q&&Math.hypot(q.x-p.x,q.z-p.z)<35){p.x=q.x;p.z=q.z}
 }
 if(occupied(p.x,p.z,.4)){
  for(let r=1;r<100;r++)if(!occupied(p.x+r,p.z,.4)){p.x+=r;break}
 }
 plane.visible=car.visible=false;mode='walk';p.y=height(p.x,p.z)
 pitch=-.08;speed=0;follow=false;last.x=-5000;lastHUD=''
}
function move(dt){
 if(pad.rx||pad.ry){
  const rate=dt*1050*sensitivity
  if(mode==='walk'){
   yaw-=rate*pad.rx;pitch=clamp(pitch-rate*.75*pad.ry,-1.47,1.47);freeLook=now+3
  }else{
   orbit-=rate*pad.rx;look=clamp(look+rate*.76*pad.ry,-.85,1.17)
  }
 }
 if(mode!=='walk'){
  const air=mode==='fly'
  const controls={...keys,pad,Space:keys.Space||(air?pad.boost:pad.brake),ShiftLeft:keys.ShiftLeft||pad.boost,KeyX:keys.KeyX||pad.crawl}
  speed=air?fly(dt,p,controls,camera,orbit,look):drive(dt,p,controls,camera,orbit,look,obstacles,inLake)
  yaw=air?flight.yaw:auto.yaw
  if(!air&&auto.hit)rumble()
  if(!air&&auto.hit)show(controller?'Blocked · Reverse with LT or recover with D-pad up':'Blocked &nbsp; · &nbsp; Reverse or press R to recover',1800)
  const road=air?null:nearestLine(p.x,p.z,2)
  const name=air?'Scenic flight':road?.gap<0?road.seg.name||'Forest road':'Off road'
  const mph=Math.round(Math.abs(speed)*2.237),deg=Math.round((180-yaw*180/Math.PI%360+360)%360)
  const state=[mode,name,mph,deg,Math.round(p.y*3.281),speed<0].join()
  if(lastHUD!==state){
   lastHUD=state
   $('place').innerHTML='<small>SIERRA NEVADA</small>'+name
   $('info').innerHTML='<small>'+Math.round(p.y*3.281)+' FT</small>'+(speed<0?'R · ':'')+mph+' mph'
   $('compass').textContent=deg+'°'
   $('hints').innerHTML=(air?'<kbd>C</kbd>Camera<kbd>Space</kbd>Boost<kbd>V</kbd>Walk here':'<kbd>X</kbd>Crawl<kbd>C</kbd>Camera<kbd>R</kbd>Recover<kbd>G</kbd>Walk<kbd>V</kbd>Fly')+'<kbd>M</kbd>Map<kbd>Esc</kbd>Menu'
  }
  return
 }
 let input=pad.x||pad.y||keys.KeyW||keys.KeyS||keys.KeyA||keys.KeyD
 if(input)follow=false
 let fast=keys.Space||pad.boost,run=keys.ShiftLeft||keys.ShiftRight||pad.gas
 let pace=fast?36:run?14:4
 let side=(keys.KeyD?1:0)-(keys.KeyA?1:0),fwd=(keys.KeyW?1:0)-(keys.KeyS?1:0)
 if(pad.x||pad.y){side=pad.x;fwd=-pad.y;pace*=Math.hypot(side,fwd)}
 if(keys.ArrowRight||keys.ArrowLeft){yaw+=dt*(keys.ArrowRight?-1.55:1.55);freeLook=now+3}
 if(keys.ArrowUp||keys.ArrowDown)pitch=clamp(pitch+(keys.ArrowUp?1:-1)*dt,-1.42,1.42)
 speed=mix(speed,input||follow?pace:0,1-Math.exp(-dt*9))
 if(follow){
  // Keep the original summit as a rest stop. A second F continues down the south ridge.
  const goal=distance<summitDistance?summitDistance:total
  distance=Math.min(goal,distance+speed*dt)
  along(distance,p)
  if(freeLook<now){
   let diff=turn()-yaw
   yaw+=Math.atan2(Math.sin(diff),Math.cos(diff))*(1-Math.exp(-dt*(fast?9:4)))
  }
  if(distance===goal){follow=false;speed=0}
 }else if(input){
  let dir=yaw+Math.atan2(-side,fwd),sub=Math.ceil(speed*dt/.38)
  for(let k=0;k<sub;k++){
   let x=p.x+Math.sin(dir)*speed*dt/sub,z=p.z+Math.cos(dir)*speed*dt/sub
   for(const [a,b,r] of obstacles){
    if(Math.abs(x-a)>r||Math.abs(z-b)>r)continue
    let d=Math.hypot(a-x,b-z)
    if(d<r&&d>0){x+=(x-a)*(r-d)/d;z+=(z-b)*(r-d)/d}
   }
   if(inside(x,z)&&!occupied(x,z,.28)&&Math.abs(height(x,z)-height(p.x,p.z))<.75&&!inLake(x,z)){p.x=x;p.z=z}
  }
 }
 ;[progress,off]=nearest()
 if(!follow)distance=cumulative[progress]
 let y=entry(p.x,p.z,true)??height(p.x,p.z)
 if(poolDeck(p.x,p.z))y=Math.max(y,2256.15)
 if(dock(p.x,p.z))y=Math.max(y,2253.05)
 p.y=follow?y:mix(p.y,y,1-Math.exp(-dt*23))
 // Keep the original walking cadence for camera motion and quiet footfalls.
 const strideSpeed=speed*(1.72/4)
 if(speed>0)steps+=dt*Math.min(15,5.85*strideSpeed)
 camera.position.copy(p);camera.position.y+=1.68+(bob?.023*Math.sin(steps)*Math.min(1,speed):0)
 camera.rotation.set(pitch,yaw+Math.PI,0,'YXZ')
 if(!localTrail&&!summited&&p.distanceTo(trail[route.summit])<(follow?.1:3)){
  summited=true;show('<strong>Big Baldy</strong>8,209 ft &nbsp; · &nbsp; Press F at the summit to continue to Baldy Extreme',7800)
 }
 if(localTrail&&!arrived&&!follow&&p.distanceTo(trail.at(-1))<2){
  arrived=true
  if(localTrail==='Tokopah Falls'&&!returning){yaw=.775;pitch=.285}
  show('<strong>'+localTrail+'</strong>End of section &nbsp; · &nbsp; '+(controller?'A':'F')+' to hike back',6000)
 }
 if(!localTrail&&!arrived&&p.distanceTo(trail.at(-1))<5){
  arrived=true;show('<strong>Baldy Extreme</strong>South ridge &nbsp; · &nbsp; End of the trail',7000)
 }
 ambience(now,input||follow?strideSpeed:0,ground(p.x,p.z)[2]>.55)
 updateHUD()
}
function inLake(x,z){
 if(pool(x,z))return true
 if(x<1020||x>1210||z<110||z>328)return false
 if(dock(x,z))return false
 let inside=false
 for(let i=1;i<route.lake.length;i++){
  let [a,b]=route.lake[i-1],[u,v]=route.lake[i]
  if((b>z)!==(v>z)&&x<a+(u-a)*(z-b)/(v-b))inside=!inside
 }
 return inside
}
let obstacles=[]
function updateHUD(){
 let south=distance>=summitDistance
 let zone=distance>summitDistance+12?'Baldy Extreme':distance>summitDistance-30?'Big Baldy':p.z<420||p.x>1090?'Montecito Sequoia':distance<118?'Archery Range':progress<route.turn?'Montecito Camp Road':progress<route.merge?'Ridge Approach':'Big Baldy Ridge'
 if(localTrail)zone=localTrail
 if(off>180)zone=nearestLine(p.x,p.z)?.seg.name||'Sierra Nevada'
 let deg=(180-yaw*180/Math.PI%360+360)%360,dir=['N','NE','E','SE','S','SW','W','NW'][Math.round(deg/45)%8]
 const vista=viewpoint(p)
 if(vista&&off>9)zone=vista.name
 const state=[vista?.name,zone,Math.round(p.y*3.28084),Math.round(deg),Math.round(off*3.281),Math.round(distance/16.0934),follow].join()
 if(lastHUD===state)return
 lastHUD=state
 $('place').innerHTML='<small>'+Math.round(p.y*3.28084).toLocaleString('en-US')+' FT</small>'+zone
 $('compass').textContent=dir+'  ·  '+Math.round(deg)+'°'
 $('info').innerHTML='<small>'+(off>9?'Off trail':localTrail?'To end':south?'Baldy Extreme':'To summit')+'</small>'+(off>9?Math.round(off*3.281)+' ft to trail':(((south?total:summitDistance)-distance)/1609.34).toFixed(2)+' mi')
 if(vista&&off>9)$('info').innerHTML='<small>'+vista.area+'</small>'+(controller?'Right stick':'P')+' · Photograph view'
 $('hints').innerHTML='<kbd>F</kbd>'+(follow?'Stop':'Follow')+'<kbd>Shift</kbd>Sprint<kbd>G</kbd>Drive<kbd>V</kbd>Fly<kbd>M</kbd>Map<kbd>Esc</kbd>Menu'
}
function animate(t){
 let dt=Math.min(.1,(t-(lastT||t))/1000);lastT=t;now=t/1000;clock.value=now
 const before=controller
 pad=readPad(t,playing,mode,panel,action)
 if(controller!==before)lastHUD=''
 if(controller&&playing&&document.pointerLockElement&&!panel.open){
  releasing=true;document.exitPointerLock()
 }
 if(!panel.open){
  if(playing){move(dt);navigatorMap(p,yaw,mode,now)}
  else titleCamera()

  if(controller&&playing){
   const hint=mode==='walk'?'A  Follow · B  Guide · RT  Sprint · RB  Boost · X  Drive · Y  Fly':mode==='drive'?'RT / LT  Drive · LB  Brake · A  Camera · B  Walk':'Left stick  Fly · RT / LT  Throttle · A  Camera · B  Walk'
   if($('hints').textContent!==hint+' · View  Map')$('hints').textContent=hint+' · View  Map'
  }
  const target=zoom?24:65
  if(Math.abs(camera.fov-target)>.04){
   camera.fov=mix(camera.fov,target,1-Math.exp(-dt*15))
   camera.updateProjectionMatrix()
  }
  refresh();animateDeer(dt,now,camera.position,mode);soar(now,camera.position);draw(mode);motor(mode,speed,p)
  if(photo){
   photo=false
   takePhoto(canvas,p,localTrail,show)
  }
 }
 requestAnimationFrame(animate)
}
function lock(){
 try{canvas.requestPointerLock()?.catch(()=>{})}catch{}
}
function resume(){
 if(panel.open)panel.close()
 sound(audible);keys={}
 if(playing&&!controller)lock()
}
function selectTrail(points,name){
 returning=false;localTrail=name;trail=points;total=0;cumulative=[]
 trail.forEach((v,i)=>{if(i)total+=v.distanceTo(trail[i-1]);cumulative.push(total)})
 summitDistance=name?total:cumulative[route.summit]
}
function start(i,custom=false){
 zoom=false
 if(!custom)selectTrail(original,'')
 mode="walk";onFoot()
 clearTimeout(noticeTimer);$('notice').style.opacity=0
 playing=true;$('frame').classList.add('play');$('hud').hidden=false;hidden=false;$('notice').hidden=false;$('frame').hidden=false
 position(i);resume();if(!i||custom)show(controller?'Left stick to walk · Right stick to look · A to follow the trail':'W A S D &nbsp; to walk &nbsp; · &nbsp; Mouse to look &nbsp; · &nbsp; F to follow the trail',6500)
}
function dialog(name,body){
 motor('walk',0);keys={};drag=false;if(document.pointerLockElement)document.exitPointerLock()
 panel.innerHTML='<button class="close" aria-label="Close">×</button><h2>'+name+'</h2>'+body
 panel.querySelector('.close').onclick=resume
 if(!panel.open)panel.showModal()
}
function toggleSound(){
 sound(!audible);$('waves').setAttribute('d',audible?'M15.5 8q4 4 0 8M18 5q7 7 0 14':'M16 9l6 6m0-6-6 6')
 if($('toggleSound'))$('toggleSound').textContent=audible?'On':'Off'
}
function travel(s){
 const q=closest(s.x,s.z,1)
 const i=hikeLine(q.seg.line[2],q.seg.name,q)
 start(i,true);p.copy(pt(s.x,s.z));yaw=s.yaw;pitch=s.pitch
 if(s.index===3){
  const t=atlas.lines.find(l=>l[3]==='2-13-216')
  hikeLine(t[2],t[1]);arrived=true
 }
 if(s.index===7){selectTrail(original,'');summited=true;arrived=false}
 if(s.index===11)selectTrail(original,'')
 lastHUD='';last.x=Infinity
 show('<strong>'+s.name+'</strong>'+s.area+' &nbsp; · &nbsp; Z to zoom &nbsp; · &nbsp; P to photograph',3700)
}
function fieldGuide(){guide(dialog,travel)}
function lightingChange(i){
 timeOfDay(i);last.x=Infinity;$('lighting').textContent=lighting[i]
 if(playing)show(lighting[i],1400)
}
function settings(){
 dialog(playing?'Paused':'Settings',`
 <div class="row">Graphics<select id="quality" aria-label="Graphics"><option>Balanced</option><option>High</option><option>Ultra</option></select></div>
 <div class="row">Light<select id="light" aria-label="Light"><option>Afternoon</option><option>Golden hour</option><option>Sunset</option></select></div>
 <div class="row">Sound<button id="toggleSound">${audible?'On':'Off'}</button></div>
 <label class="row">Footsteps<input id="steps" type="range" min="0" max="100" value="${footVolume}"></label>
 <label class="row">Mouse sensitivity<input type="range" min="5" max="50" value="${sensitivity*10000}" id="sensitivity"></label>
 <label class="row">Walking motion<input type="checkbox" id="motion" ${bob?'checked':''}></label>
 <button class="secondary" id="openGuide">Field guide</button>
 <p>J opens the field guide. T changes the light. Z zooms in and out. P saves a clean photo and updates the guide when nearby.</p>
 <p>M opens the park map. G drives the nearest road, X places the 4×4 nearby and V takes flight. Press the same key again to walk.<br><br>Drive with WASD, brake with Space, hold X for rock crawling, boost with Shift, change camera with C and recover with R. In flight use A/D to bank, ↑/↓ to climb or dive, W/S for speed, Space to boost, C to toggle the unobstructed view and R to center the camera.<br><br>Walk with WASD. Look with the mouse or arrow keys. Hold Shift to sprint or Space to go much faster. Press F to follow or stop, R to return to the trail, M for the map and H to hide the display.</p>
 <details><summary>Controller controls</summary><p>Left stick moves, steers or banks and pitches. Right stick looks around. RT sprints or accelerates. LT reverses or reduces throttle. RB boosts. LB brakes. Press a stick to crawl in the SUV. A follows a trail or changes camera. X drives, Y flies, B returns to foot. On foot, B opens the field guide, pressing the left stick zooms and pressing the right stick takes a photo. D-pad up recovers, right brings the SUV to you, down hides the display and left toggles sound. View opens the map. Menu pauses. PlayStation equivalents for A, B, X, Y are cross, circle, square and triangle.</p></details>
 <details><summary>Landscape credits</summary><p>© ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium (<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank">CC BY 4.0</a>, resampled). USDA NAIP 2022 orthoimagery via California Department of Fish and Wildlife. NPS park atlases, USGS 3DEP lidar and Terrain Tiles on AWS. Route and buildings © <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap contributors</a> (ODbL). Surface scans by <a href="https://polyhaven.com" target="_blank">Poly Haven</a> (CC0). Camp features, vegetation and trail details are approximations.</p></details><button class="primary" id="resume">${playing?'Resume':'Done'}</button>${playing?'<button class="secondary" id="showMap">Park map</button><button class="secondary" id="back">Return to title</button>':''}`)
 $('light').value=lighting[period];$('light').onchange=e=>lightingChange(e.target.selectedIndex)
 $('openGuide').onclick=fieldGuide
 $('quality').value=qualityMode;$('quality').onchange=e=>{qualityMode=e.target.value;qualityChange()}
 $('steps').oninput=e=>setFootVolume(Number(e.target.value))
 $('motion').onchange=e=>bob=e.target.checked;$('sensitivity').oninput=e=>sensitivity=e.target.value/10000
 $('toggleSound').onclick=toggleSound;$('resume').onclick=resume
 if(playing){
  $('showMap').onclick=map
  $('back').onclick=()=>{onFoot();playing=false;zoom=false;keys={};panel.close();$('frame').classList.remove('play');$('frame').hidden=false;$('hud').hidden=true;show('');last.x=-5000}
 }
}
function hikeLine(path,name,q){
 selectTrail(path.map(v=>pt(...v)),name||'Forest trail')
 if(q){
  const i=q.seg.i-(q.t<.5?1:0)
  if(i>trail.length/2){selectTrail(trail.reverse(),localTrail);return trail.length-1-i}
  return i
 }
 return 0
}
function map(){
 worldMap(dialog,p,yaw,mode,playing,(tab,item)=>{
  if(tab===0)start(hikeLine(item.path,item.name,item.q),true)
  if(tab===3&&!item.path)return offroad(item.x,item.z,yaw)
  if(tab===1||tab===3){
   const q=item.q||nearestLine(...item.path[0],2)
   if(!item.q){
    const [x,z]=item.path[0],[a,b]=item.path[1]
    q.seg={dx:a-x,dz:b-z,width:item.kind===3?3.5:2.25};q.x=x;q.z=z
   }
   beginDrive(q)
  }
  if(tab===2){
   playing=true;p.copy(pt(item.x,item.z));beginFlight()
  }
 },baldyMap,closest)
}
function baldyMap(){
 dialog('Trail map','<canvas id="chart" width="700" height="940"></canvas><p>Follow the gold line to Big Baldy. The blue line continues to Baldy Extreme.</p><div class="stops"></div><button class="secondary" id="camp">Visit camp</button>')
 $('camp').onclick=visitCamp
 const g=$('chart').getContext('2d');g.drawImage(mapImg,0,0,700,940)
 g.fillStyle='#162d2a88';g.fillRect(0,0,700,940)
 const path=(start,end)=>{g.beginPath();for(let v of original.slice(start,end))g.lineTo(v.x*700/1500,v.z*940/4000)}
 path(0);g.strokeStyle='#152b1e';g.lineWidth=12;g.stroke();path(0,route.summit+1);g.strokeStyle='#ffd18c';g.lineWidth=6;g.stroke()
 path(route.summit);g.strokeStyle='#9ae6df';g.lineWidth=6;g.stroke()
 let label=['Archery range','Forest road','Baldy Ridge','Summit','Baldy Extreme','South overlook']
 for(let [k,i] of stops.entries()){
  let v=original[i],x=v.x*700/1500,y=v.z*940/4000
  g.fillStyle=k>3?'#9ae6df':'#ffdf99';g.beginPath();g.arc(x,y,10,0,6.29);g.fill()
  g.font='bold 28px sans-serif';g.shadowBlur=6;g.shadowColor='#000';g.fillStyle='#fff';g.fillText(label[k],x+(k?-0:-200)+20,y+(k?-8:-22))
  let b=document.createElement('button');b.textContent=label[k];b.onclick=()=>start(i);panel.querySelector('.stops').append(b)
 }
 if(playing){
  g.beginPath();g.arc(p.x*700/1500,p.z*940/4000,12,0,6.29);g.fillStyle='#147eb0';g.fill();g.strokeStyle='white';g.lineWidth=5;g.stroke()
 }
}
$('start').onclick=()=>start(0);$('settings').onclick=settings;$('map').onclick=map
$('audio').onclick=toggleSound;$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
panel.oncancel=e=>{e.preventDefault();resume()}
window.onresize=resize
canvas.onmousedown=()=>{if(playing&&!panel.open){drag=true;lock()}}
window.onmouseup=()=>drag=false
window.onmousemove=e=>{
 if(!playing||panel.open||(!drag&&!document.pointerLockElement))return
 if(mode!=='walk'){orbit-=e.movementX*sensitivity;look=clamp(look+e.movementY*sensitivity,-.85,1.17);return}
 yaw-=e.movementX*sensitivity;pitch=clamp(pitch-e.movementY*sensitivity,-1.47,1.47);freeLook=now+3
}
let releasing=false
document.onpointerlockchange=()=>{if(releasing&&!document.pointerLockElement){releasing=false;return}if(!document.pointerLockElement&&playing&&!panel.open)settings()}
window.onblur=()=>{keys={};if(playing&&!panel.open)settings()}
window.onkeyup=e=>{keys[e.code]=false}
window.onkeydown=e=>{
 if(panel.open){
  if(e.code==='KeyJ'&&$('sights'))resume()
  if(e.code==='KeyM'&&($('chart')||$('atlas'))&&e.target.tagName!=='INPUT')resume()
  return
 }
 if(!ready||e.repeat||e.metaKey||e.ctrlKey)return
 if(playing){e.preventDefault();keys[e.code]=true}
 action(e.code)
}
function action(code){
 if(code==='KeyJ')return fieldGuide()
 if(code==='KeyT')return lightingChange((period+1)%lighting.length)
 if(playing&&code==='KeyP'){photo=true;return}
 if(playing&&code==='KeyZ'){zoom=!zoom;return}
 if(code==='KeyM')return map()
 if(code==='KeyB')return toggleSound()
 if(!playing){if(code==='Enter')start(0);return}
 if(code==='KeyH'){$('frame').hidden=hidden=!hidden;$('notice').hidden=hidden}
 if(code==='Escape')settings()
 if(code==='KeyV'){if(mode==='fly')onFoot();else beginFlight();return}
 if(code==='KeyX'&&mode==='walk'){offroad(p.x,p.z,yaw);return}
 if(code==='KeyG'){if(mode==='drive')onFoot();else beginDrive();return}
 if(mode==='drive'){
  if(code==='KeyC'){auto.hood=!auto.hood;orbit=look=0}
  if(code==='KeyR')beginDrive()
  return
 }
 if(mode==='fly'){if(code==='KeyR')orbit=look=0
  if(code==='KeyC'){flight.clear=!flight.clear;orbit=look=0;show(flight.clear?'Scenic camera':'Chase camera',1250)}
  return}
 if((code==='KeyR'||code==='KeyF')&&off>85){
  const q=closest(p.x,p.z,1)
  if(Math.hypot(q.x-p.x,q.z-p.z)<off)progress=hikeLine(q.seg.line[2],q.seg.name,q)
 }
 if(code==='KeyR'){position(progress);show('Back on the trail')}
 if(code==='KeyF'){
  if(!follow&&off>3){position(progress);show('Following the trail')}
  if(!localTrail&&progress===route.summit&&!follow){show('Baldy Extreme &nbsp; · &nbsp; Following the south ridge')}
  if(localTrail&&progress===trail.length-1&&!follow){
   const back=!returning
   selectTrail(trail.reverse(),localTrail);returning=back;position(0);follow=true;show("Following the return trail");return
  }
  if(progress===trail.length-1&&!follow){show(localTrail?'End of section · Open the map to choose another hike':'At the south overlook · Open the map to hike again');return}
  follow=!follow;freeLook=0
 }
}
async function init(){
 await load();mapImg.src=src('map.jpg');await mapImg.decode()
 await prepareMap()
 original=route.way.map(q=>pt(...q))
 selectTrail(original,'')
 stops=[0,Math.floor(route.turn*.57),route.merge,route.summit,route.summit+Math.round((trail.length-1-route.summit)*.45),trail.length-1]
 const miles=k=>Math.floor(atlas.lines.reduce((sum,[kind,,path])=>k.includes(kind)?sum+path.reduce((d,[x,z],i)=>i?d+Math.hypot(x-path[i-1][0],z-path[i-1][1]):d,0):sum,0)/1609.344)
 $('miles').textContent=miles([1]).toLocaleString('en-US')+' mi of trail sections'
 $('roads').textContent=miles([2,3])+' mi of roads'
 qualityChange();sky();terrain();cascades();forest();treeLine();village();camp();wildlife();updrafts();debris();pollen();titleCamera();refresh();draw(mode);motor(mode,speed,p)
 $('guide').disabled=false;$('guide').onclick=fieldGuide
 ready=true;$('start').disabled=$('map').disabled=false;$('start').querySelector('span').textContent='Hike Big Baldy'
 $('tok').disabled=false;$('tok').onclick=()=>{const l=atlas.lines.find(t=>t[3]==='2-13-216');start(hikeLine(l[2],l[1]),true)}
 $('fly').disabled=false;$('fly').onclick=()=>beginFlight()
 $('drive').disabled=false;$('drive').onclick=()=>beginDrive()
 const args=new URLSearchParams(location.search)
 if(args.has('vista')&&sights[args.get('vista')])travel(sights[args.get('vista')])
 if(location.search.includes('four')){
  const l=atlas.lines.find(t=>t[3]==='2-14-2109')
  const [x,z]=l[2][Math.floor(l[2].length*.62)]
  beginDrive(nearestLine(x,z,2))
 }
 if(location.search.includes('falls')){
  const line=atlas.lines.find(t=>t[3]==='2-13-216')
  hikeLine(line[2],line[1])
  playing=true;$('frame').classList.add('play');$('hud').hidden=false
  position(trail.length-1)
 }
 if(location.search.includes('atlas'))map()
 if(location.search.includes('drive'))beginDrive()
 if(location.search.includes('flight')){beginFlight();document.exitPointerLock?.()}
 console.log('Trail ready',total,trail[0],trail.at(-1),renderer.info.render)
 requestAnimationFrame(animate)
}
init().catch(e=>{console.error(e);show('Could not load the hike. Please reopen it in Chrome with graphics acceleration enabled.',60000)})
