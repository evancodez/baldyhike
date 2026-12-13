import {T,V,scene,camera,clock,renderer,draw,sky,src,quality,clamp,mix} from './world.js'
import {load,terrain,detail,route,pt,height,ground} from './terrain.js'
import {forest,refreshForest,trunks} from './forest.js'
import {camp,debris,scatter,pollen} from './details.js'
import {sound,audible,ambience,footVolume,setFootVolume} from './audio.js'
const $=id=>document.getElementById(id),panel=$('panel'),canvas=$('view')
document.querySelectorAll('svg:not([viewBox])').forEach(el=>el.setAttribute('viewBox','0 0 24 24'))
const p=new V(),last=new V(-5000,0,0),temp=new V()
let ready=false,playing=false,follow=false,arrived=false,drag=false,freeLook=0,yaw=0,pitch=0,speed=0,sensitivity=.0021,bob=true,steps=0,qualityMode='High',hidden=false
let keys={},distance=0,off=0,total,progress=0,trail=[],cumulative=[],stops=[],lastT,noticeTimer,now=0
const mapImg=new Image()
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
 if(total-distance<20){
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
 quality(qualityMode==='Ultra');resize();last.x=-5000
}
function refresh(){
 if(camera.position.distanceTo(last)<7)return
 last.copy(camera.position);detail(last);refreshForest(last,qualityMode==='Ultra'?112:qualityMode==='High'?86:62);scatter(last)
}
function move(dt){
 let input=keys.KeyW||keys.KeyS||keys.KeyA||keys.KeyD
 if(input)follow=false
 let fast=keys.Space,run=keys.ShiftLeft||keys.ShiftRight
 let pace=fast?32:run?7.4:1.72
 let side=(keys.KeyD?1:0)-(keys.KeyA?1:0),fwd=(keys.KeyW?1:0)-(keys.KeyS?1:0)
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
   if(x>52&&z>52&&x<1448&&z<3949&&Math.abs(height(x,z)-height(p.x,p.z))<.75&&!inLake(x,z)){p.x=x;p.z=z}
  }
 }
 ;[progress,off]=nearest()
 if(!follow)distance=cumulative[progress]
 let y=height(p.x,p.z)
 if(Math.abs(p.x-1110)<1.23&&p.z>291&&p.z<318)y=Math.max(y,2253.05)
 p.y=follow?y:mix(p.y,y,1-Math.exp(-dt*23))
 if(speed>0)steps+=dt*Math.min(15,5.85*speed)
 camera.position.copy(p);camera.position.y+=1.68+(bob?.023*Math.sin(steps)*Math.min(1,speed):0)
 camera.rotation.set(pitch,yaw+Math.PI,0,'YXZ')
 if(!summited&&p.distanceTo(trail[route.summit])<(follow?.1:3)){
  summited=true;show('<strong>Big Baldy</strong>8,209 ft &nbsp; · &nbsp; Press F at the summit to continue to Baldy Extreme',7800)
 }
 if(!arrived&&p.distanceTo(trail.at(-1))<5){
  arrived=true;show('<strong>Baldy Extreme</strong>South ridge &nbsp; · &nbsp; End of the trail',7000)
 }
 ambience(now,input||follow?speed:0,ground(p.x,p.z)[2]>.55)
 updateHUD()
}
function inLake(x,z){
 if(x<1020||x>1210||z<110||z>328)return false
 if(Math.abs(x-1110)<1.22&&z>292)return false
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
 let deg=(180-yaw*180/Math.PI%360+360)%360,dir=['N','NE','E','SE','S','SW','W','NW'][Math.round(deg/45)%8]
 const state=[zone,Math.round(p.y*3.28084),Math.round(deg),Math.round(off*3.281),Math.round(distance/16.0934),follow].join()
 if(lastHUD===state)return
 lastHUD=state
 $('place').innerHTML='<small>'+Math.round(p.y*3.28084).toLocaleString('en-US')+' FT</small>'+zone
 $('compass').textContent=dir+'  ·  '+Math.round(deg)+'°'
 $('info').innerHTML='<small>'+(off>9?'Off trail':south?'Baldy Extreme':'To summit')+'</small>'+(off>9?Math.round(off*3.281)+' ft to trail':(((south?total:summitDistance)-distance)/1609.34).toFixed(2)+' mi')
 $('hints').innerHTML='<kbd>F</kbd>'+(follow?'Stop':'Follow')+'<kbd>Shift</kbd>Sprint<kbd>Space</kbd>Boost<kbd>M</kbd>Map<kbd>Esc</kbd>Menu'
}
function animate(t){
 let dt=Math.min(.1,(t-(lastT||t))/1000);lastT=t;now=t/1000;clock.value=now
 if(!panel.open){
  if(playing)move(dt)
  else titleCamera()
  if(camera.position.distanceTo(last)>7)obstacles=trunks.filter(([x,z])=>Math.abs(p.x-x)<22&&Math.abs(p.z-z)<22)
  refresh();draw()
 }
 requestAnimationFrame(animate)
}
function lock(){
 try{canvas.requestPointerLock()?.catch(()=>{})}catch{}
}
function resume(){
 if(panel.open)panel.close()
 sound(audible);keys={}
 if(playing)lock()
}
function start(i){
 clearTimeout(noticeTimer);$('notice').style.opacity=0
 playing=true;$('frame').classList.add('play');$('hud').hidden=false;hidden=false;$('notice').hidden=false;$('frame').hidden=false
 position(i);resume();if(!i)show('W A S D &nbsp; to walk &nbsp; · &nbsp; Mouse to look &nbsp; · &nbsp; F to follow the trail',6500)
}
function dialog(name,body){
 keys={};drag=false;if(document.pointerLockElement)document.exitPointerLock()
 panel.innerHTML='<button class="close" aria-label="Close">×</button><h2>'+name+'</h2>'+body
 panel.querySelector('.close').onclick=resume
 if(!panel.open)panel.showModal()
}
function toggleSound(){
 sound(!audible);$('waves').setAttribute('d',audible?'M15.5 8q4 4 0 8M18 5q7 7 0 14':'M16 9l6 6m0-6-6 6')
 if($('toggleSound'))$('toggleSound').textContent=audible?'On':'Off'
}
function settings(){
 dialog(playing?'Hike paused':'Settings',`
 <div class="row">Graphics<select id="quality" aria-label="Graphics"><option>Balanced</option><option>High</option><option>Ultra</option></select></div>
 <div class="row">Sound<button id="toggleSound">${audible?'On':'Off'}</button></div>
 <label class="row">Footsteps<input id="steps" type="range" min="0" max="100" value="${footVolume}"></label>
 <label class="row">Mouse sensitivity<input type="range" min="5" max="50" value="${sensitivity*10000}" id="sensitivity"></label>
 <label class="row">Walking motion<input type="checkbox" id="motion" ${bob?'checked':''}></label>
 <p>Walk with WASD. Look with the mouse or arrow keys. Hold Shift to sprint or Space to go much faster. Press F to follow or stop, R to return to the trail, M for the map and H to hide the display.</p>
 <details><summary>Landscape credits</summary><p>USGS 3DEP lidar and Terrain Tiles on AWS. Route and buildings © <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap contributors</a> (ODbL). Surface scans by <a href="https://polyhaven.com" target="_blank">Poly Haven</a> (CC0). Camp features, vegetation and trail details are approximations.</p></details><button class="primary" id="resume">${playing?'Resume hike':'Done'}</button>${playing?'<button class="secondary" id="showMap">Trail map</button><button class="secondary" id="back">Return to title</button>':''}`)
 $('quality').value=qualityMode;$('quality').onchange=e=>{qualityMode=e.target.value;qualityChange()}
 $('steps').oninput=e=>setFootVolume(Number(e.target.value))
 $('motion').onchange=e=>bob=e.target.checked;$('sensitivity').oninput=e=>sensitivity=e.target.value/10000
 $('toggleSound').onclick=toggleSound;$('resume').onclick=resume
 if(playing){
  $('showMap').onclick=map
  $('back').onclick=()=>{playing=false;keys={};panel.close();$('frame').classList.remove('play');$('frame').hidden=false;$('hud').hidden=true;show('');last.x=-5000}
 }
}
function map(){
 dialog('Trail map','<canvas id="chart" width="700" height="940"></canvas><p>Follow the gold line to Big Baldy. The blue line continues to Baldy Extreme.</p><div class="stops"></div><button class="secondary" id="camp">Visit camp</button>')
 $('camp').onclick=visitCamp
 const g=$('chart').getContext('2d');g.drawImage(mapImg,0,0,700,940)
 g.fillStyle='#162d2a88';g.fillRect(0,0,700,940)
 const path=(start,end)=>{g.beginPath();for(let v of trail.slice(start,end))g.lineTo(v.x*700/1500,v.z*940/4000)}
 path(0);g.strokeStyle='#152b1e';g.lineWidth=12;g.stroke();path(0,route.summit+1);g.strokeStyle='#ffd18c';g.lineWidth=6;g.stroke()
 path(route.summit);g.strokeStyle='#9ae6df';g.lineWidth=6;g.stroke()
 let label=['Archery range','Forest road','Baldy Ridge','Summit','Baldy Extreme','South overlook']
 for(let [k,i] of stops.entries()){
  let v=trail[i],x=v.x*700/1500,y=v.z*940/4000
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
 yaw-=e.movementX*sensitivity;pitch=clamp(pitch-e.movementY*sensitivity,-1.47,1.47);freeLook=now+3
}
document.onpointerlockchange=()=>{if(!document.pointerLockElement&&playing&&!panel.open)settings()}
window.onblur=()=>{keys={};if(playing&&!panel.open)settings()}
window.onkeyup=e=>{keys[e.code]=false}
window.onkeydown=e=>{
 if(panel.open){if(e.code==='KeyM'&&$('chart'))resume();return}
 if(!ready||e.repeat||e.metaKey||e.ctrlKey)return
 if(e.code==='KeyM')return map()
 if(e.code==='KeyB')return toggleSound()
 if(!playing){if(e.code==='Enter')start(0);return}
 e.preventDefault()
 keys[e.code]=true
 if(e.code==='KeyH'){$('frame').hidden=hidden=!hidden;$('notice').hidden=hidden}
 if(e.code==='Escape')settings()
 if(e.code==='KeyR'){position(progress);show('Back on the trail')}
 if(e.code==='KeyF'){
  if(!follow&&off>3){position(progress);show('Following the trail')}
  if(progress===route.summit&&!follow){show('Baldy Extreme &nbsp; · &nbsp; Following the south ridge')}
  if(progress===trail.length-1&&!follow){show('At the south overlook · Open the map to hike again');return}
  follow=!follow;freeLook=0
 }
}
async function init(){
 await load();mapImg.src=src('map.jpg');await mapImg.decode()
 trail=route.way.map(q=>pt(...q));total=0
 trail.forEach((v,i)=>{if(i)total+=v.distanceTo(trail[i-1]);cumulative.push(total)})
 summitDistance=cumulative[route.summit]
 stops=[0,Math.floor(route.turn*.57),route.merge,route.summit,route.summit+Math.round((trail.length-1-route.summit)*.45),trail.length-1]
 $('miles').textContent=(total/1609.344).toFixed(1)+' mi with Baldy Extreme'
 qualityChange();sky();terrain();forest();camp();debris();pollen();titleCamera();refresh();draw()
 ready=true;$('start').disabled=$('map').disabled=false;$('start').querySelector('span').textContent='Begin hike'
 console.log('Trail ready',total,trail[0],trail.at(-1),renderer.info.render)
 requestAnimationFrame(animate)
}
init().catch(e=>{console.error(e);show('Could not load the hike. Please reopen it in Chrome with graphics acceleration enabled.',60000)})
