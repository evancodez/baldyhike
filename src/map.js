import {buildings,lots} from './sites.js'
import {atlas} from './region.js'
import {src,clamp} from './world.js'
const relief=new Image(),paths=[],catalog=[[],[],[],[]]
const colors=['#f4e9bf','#ecc394','#ffd27d','#87d7eb','#b2d692']
const $=id=>document.getElementById(id)
const makePath=points=>{
 const line=new Path2D()
 line.moveTo(...points[0])
 for(let i=1;i<points.length;i++)line.lineTo(...points[i])
 return line
}
const miles=m=>(m/1609.34).toFixed(2)+' mi'
const names=['Grant Grove','Cedar Grove','Mount Whitney','Mineral King','Moro Rock','Giant Forest','Little Baldy','Tokopah Falls','Kings Canyon','General Sherman Tree','Lodgepole','Hume Lake','Kearsarge Pass','Mount Brewer','Mount Kaweah','Rae Lakes','Redwood Mountain Grove','Mount Goddard']
let labels=[]
export function prepareMap(){
 relief.src=src('relief.jpg')
 const top=['2-13-216','2-13-445','2-13-676','2-13-369','2-13-403','2-13-289','2-13-265','2-13-510','2-13-677','2-13-230','2-13-318','2-13-461','2-13-365','1-7-488','1-7-656','1-7-280','1-7-431','1-7-459','1-7-602','2-14-2109','2-14-1651','2-14-585','osm1434228118']
 for(let i=0;i<5;i++)paths.push(new Path2D())
 for(const [kind,name,path,id] of atlas.lines){
  // Densification for grading the terrain adds many collinear vertices.
  const line=makePath(path.filter(([x,z],j)=>{
   if(!j||j===path.length-1)return true
   const [a,b]=path[j-1],[u,v]=path[j+1]
   return Math.abs((a-x)*(v-z)-(b-z)*(u-x))>.0001
  }))
  paths[kind-1].addPath(line)
  if(kind===4)continue
  let length=0
  for(let i=1;i<path.length;i++)length+=Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1])
  const rank=top.indexOf(id)
  const [x,z]=path[0]
  catalog[kind===1?0:1].push({name:name||(kind===1?'Unnamed trail':'Unnamed road'),x,z,line,path,kind,id,length,rank:rank<0?100:rank,info:miles(length)})
 }
 for(const poly of atlas.parks)paths[4].addPath(makePath(poly))
 catalog[3]=catalog[1].filter(i=>i.kind===2)
 for(let list of catalog)list.sort((a,b)=>a.rank-b.rank||a.name.localeCompare(b.name)||b.length-a.length)
 labels=names.map(n=>atlas.places.find(p=>p[2]===n)).filter(Boolean)
 labels.unshift([1046,482,'Montecito'],[276,2860,'Big Baldy'])
 const seen=new Set()
 for(let [x,z,name,type] of [...labels,...atlas.places,...atlas.giants]){
  if(seen.has(name))continue
  seen.add(name)
  catalog[2].push({x,z,name,info:type||'Vista'})
 }
 return relief.decode()
}
function draw(g,x,z,s,mini=false,chosen=null){
 const {width:w,height:h}=g.canvas
 g.setTransform(1,0,0,1,0,0);g.fillStyle='#273731';g.fillRect(0,0,w,h)
 g.setTransform(s,0,0,s,w/2-s*x,h/2-s*z)
 g.drawImage(relief,-24576,-61440,98304,110592)
 for(let i of [3,4,0,1,2]){
  g.lineWidth=[s<.02?.97:1.9,2.3,3.4,2,1.8][i]/s
  g.strokeStyle=colors[i];g.globalAlpha=i===0&&s<.032?.48:.89
  if(i===1)g.setLineDash([6/s,5/s])
  g.stroke(paths[i]);g.setLineDash([])
 }
 g.globalAlpha=1
 if(s>.22){
  for(const site of [...lots,...buildings]){
   if(Math.abs(site.x-x)>w/(2*s)+150||Math.abs(site.z-z)>h/(2*s)+150)continue
   g.fillStyle=site.lot?'#c7b8886b':'#f5ce97'
   g.fill(makePath(site.path))
  }
 }
 if(chosen?.line){
  g.strokeStyle='#fff7ac';g.lineWidth=6/s;g.stroke(chosen.line)
 }
 if(!mini){
  g.setTransform(1,0,0,1,0,0)
  g.font='600 21px -apple-system, sans-serif'
  const placed=[]
  for(let [a,b,name] of labels){
   const u=w/2+(a-x)*s,v=h/2+(b-z)*s
   if(u<0||u>w||v<16||v>h-16||placed.some(([i,j])=>Math.abs(u-i)<180&&Math.abs(v-j)<33))continue
   placed.push([u,v])
   g.fillStyle='#fff5dc';g.strokeStyle='#16291f';g.lineWidth=5;g.lineJoin='round'
   const left=u>w-180?u-g.measureText(name).width-12:u+11
   g.strokeText(name,left,v+7);g.fillText(name,left,v+7)
   g.beginPath();g.arc(u,v,5,0,7);g.fill()
  }
 }
}
function marker(g,x,z,angle){
 g.save();g.translate(x,z);g.rotate(Math.PI-angle)
 g.beginPath();g.moveTo(0,-17);g.lineTo(12,13);g.lineTo(0,8);g.lineTo(-12,13);g.closePath()
 g.fillStyle='#faf5da';g.strokeStyle='#253029';g.lineWidth=4;g.stroke();g.fill();g.restore()
}
let last=-1,originX,originZ,radarScale
const radar=document.createElement('canvas')
radar.width=radar.height=600
export function navigatorMap(p,yaw,mode,time){
 const c=$('radar')
 c.hidden=mode==='walk'
 if(c.hidden||time-last<.16)return
 last=time
 const g=c.getContext('2d')
 const scale=mode==='fly'?.022:.39
 if(scale!==radarScale||Math.abs(p.x-originX)*scale>145||Math.abs(p.z-originZ)*scale>145){
  draw(radar.getContext('2d'),p.x,p.z,scale,true)
  originX=p.x;originZ=p.z;radarScale=scale
 }
 g.drawImage(radar,150+(p.x-originX)*scale,150+(p.z-originZ)*scale,300,300,0,0,300,300)
 g.resetTransform();marker(g,150,150,yaw)
}
export function worldMap(dialog,p,yaw,mode,playing,travel,baldy,closest){
 dialog('Explore the parks',`
 <div id="atlas"><div class="sheet"><canvas id="relief"></canvas>
 <div class="zoom"><button id="plus" aria-label="Zoom in">+</button><button id="minus" aria-label="Zoom out">−</button><button id="fit">All</button><button id="here">Locate</button></div>
 <div class="legend"><span>Trails</span><span>Roads</span><span>Rivers</span></div></div>
 <div class="catalog"><div class="tabs"><button>Hike</button><button>Drive</button><button>Fly</button><button>4×4</button></div>
 <input type="search" placeholder="Search by name" aria-label="Search by name" id="query">
 <button id="baldy">Big Baldy &amp; camp stops ↗</button>
 <div id="results"></div><div id="choice"></div><button class="primary" id="go">Go</button></div></div>
 <div class="tip">Drag to pan · Scroll to zoom · Click the map to choose a starting point. Select 4×4 to drive on open terrain. Distances cover individual sections.</div>`)
 const canvas=$('relief'),g=canvas.getContext('2d')
 const w=canvas.width=canvas.clientWidth*2,h=canvas.height=canvas.clientHeight*2
 const scale=Math.min(w/98304,h/110592)
 let x=24576,z=-6144,s=scale,chosen=null,tab=0
 function paint(){
  draw(g,x,z,s,false,chosen)
  if(playing)marker(g,w/2+(p.x-x)*s,h/2+(p.z-z)*s,yaw)
  if(!chosen)return
  const u=w/2+(chosen.x-x)*s,v=h/2+(chosen.z-z)*s
  g.beginPath();g.arc(u,v,12,0,7);g.strokeStyle='#512a16';g.lineWidth=4;g.fillStyle='#ffb258';g.fill();g.stroke()
 }
 function select(item,focus=false){
  chosen=item;$('go').disabled=false
  $('choice').textContent=item.name+' · '+item.info
  $('go').textContent=['Start hike','Start drive','Fly here','Go off road'][tab]
  if(focus){
   x=item.x;z=item.z
   s=Math.max(scale,Math.min(w,h)/Math.max(2500,(item.length||6100)*1.2))
   if(item.path){
    const mid=item.path[item.path.length>>1];x=mid[0];z=mid[1]
   }
  }
  paint()
 }
 function list(){
  const target=$('results');target.replaceChildren()
  let first
  for(const item of catalog[tab]){
   if(!item.name.toLowerCase().includes($('query').value.toLowerCase().trim()))continue
   first??=item
   const row=document.createElement('button'),label=document.createElement('span')
   label.textContent=item.info
   row.append(item.name,label);target.append(row)
   row.onclick=()=>select(item,true)
  }
  $('go').disabled=!first
  if(first)select(first)
  else target.textContent='No matching sections'
  target.scrollTop=0
 }
 const tabs=[...document.querySelectorAll('.tabs button')]
 function change(i){
  tab=i;tabs.forEach((b,j)=>b.setAttribute('aria-pressed',j===i))
  $('query').value='';list()
 }
 tabs.forEach((b,i)=>b.onclick=()=>change(i))
 $('query').oninput=list
 $('baldy').onclick=baldy
 $('go').onclick=()=>travel(tab,chosen)
 $('here').onclick=()=>{x=playing?p.x:1046;z=playing?p.z:482;s=w/4500;paint()}
 $('fit').onclick=()=>{x=24576;z=-6144;s=scale;paint()}
 function zoom(f,u=0,v=0){
  const k=clamp(s*f,scale,5)
  x+=u*(1/s-1/k);z+=v*(1/s-1/k);s=k;paint()
 }
 $('plus').onclick=()=>zoom(2);$('minus').onclick=()=>zoom(.5)
 canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.004),e.offsetX*2-w/2,e.offsetY*2-h/2)}
 let drag
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,x,z]}
 canvas.onpointermove=e=>{if(drag){x=drag[2]-2*(e.clientX-drag[0])/s;z=drag[3]-2*(e.clientY-drag[1])/s;paint()}}
 canvas.onpointerup=e=>{
  if(!drag)return
  const d=Math.hypot(e.clientX-drag[0],e.clientY-drag[1]);drag=null
  if(d>4)return
  let a=clamp(x+(2*e.offsetX-w/2)/s,-24100,73100),b=clamp(z+(2*e.offsetY-h/2)/s,-60900,48600)
  if(tab===3)return select({x:a,z:b,name:'Custom terrain',info:'Off road'})
  if(tab===2)return select({x:a,z:b,name:'Custom flight',info:'Free flight'})
  const q=closest(a,b,tab+1)
  const item=catalog[tab].find(t=>t.path===q.seg.line[2])
  select({...item,x:q.x,z:q.z,q,info:'Selected point'})
 }
 canvas.onpointercancel=()=>drag=null
 change(mode==='fly'?2:mode==='drive'?1:0)
}
