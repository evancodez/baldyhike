import {parking} from './montecito.js'
import {prepareSites,foundation,paintParking} from './sites.js'
import {T,bytes,src,clamp,mix} from './world.js'
export let atlas
export const inside=(x,z)=>x>-24320&&x<73472&&z>-61184&&z<48896
const cells=new Map(),bios=new Map()
let base,dem,cover,sites
export let landscape,marble,tokopah,reliefHeight
function cell(x,z){
 return (clamp(Math.round((x+24576)/24),0,4096)+4097*clamp(Math.round((z+61440)/24),0,4608))*4
}
export const canopy=(x,z)=>cover[cell(x,z)]/255
export const waterAt=(x,z)=>cover[cell(x,z)+2]===255
const key=(x,z)=>Math.floor(x/32)*8192+Math.floor(z/32)
export async function unpack(name){
 const data=await bytes(name)
 const a=new Uint8Array(data)
 if(a[0]!==31||a[1]!==139)return data
 return new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
}
export function regionalHeight(x,z){
 const u=clamp((x+24576)/24,0,4095.999),v=clamp((z+61440)/24,0,4607.999)
 const i=Math.floor(u)+Math.floor(v)*4097
 return .5*mix(mix(dem[i],dem[i+1],u%1),mix(dem[i+4097],dem[i+4098],u%1),v%1)
}
export async function readAtlas(){
 const [h,a,data,falls,stream,basins,footprints]=await Promise.all([unpack('sierra.gz'),unpack('atlas.gz'),unpack('cover.gz'),unpack('tokopah.gz'),fetch(src('marble.json')).then(r=>r.json()),unpack('basins.gz'),unpack('sites.gz')])
 sites=JSON.parse(new TextDecoder().decode(footprints))
 tokopah=new Int16Array(falls)
 for(let j=0;j<tokopah.length;j+=3900)for(let i=j+1;i<j+3900;i++)tokopah[i]+=tokopah[i-1]
 marble=stream
 cover=new Uint8Array(data)
 landscape=new T.DataTexture(cover,4097,4609)
 landscape.minFilter=T.LinearMipmapLinearFilter;landscape.magFilter=T.LinearFilter
 landscape.generateMipmaps=true;landscape.needsUpdate=true
 dem=new Int16Array(h)
 for(let j=0;j<dem.length;j+=4097)for(let i=j+1;i<j+4097;i++)dem[i]+=dem[i-1]
 const levels=new Uint16Array(basins)
 for(let i=0;i<levels.length;i+=3){
  const k=levels[i]+4097*levels[i+1]
  dem[k]=levels[i+2];cover[k*4+2]=255
 }
 const rg=new Uint8Array(dem.length*2)
 for(let k=0;k<dem.length;k++){rg[2*k]=dem[k]>>8;rg[2*k+1]=dem[k]&255}
 reliefHeight=new T.DataTexture(rg,4097,4609,T.RGFormat)
 reliefHeight.magFilter=reliefHeight.minFilter=T.LinearFilter;reliefHeight.needsUpdate=true
 atlas=JSON.parse(new TextDecoder().decode(a))
 const river=atlas.lines.find(l=>l[3]==='4-3-9')
 river[2]=[...river[2].filter(q=>q[0]<marble[0][0]),...marble,...river[2].filter(q=>q[0]>marble.at(-1)[0])]
 for(const line of atlas.lines)if(line[3]==='2-13-216')line[1]='Tokopah Falls'
}
function index(map,obj,x0,z0,x1,z1){
 for(let i=Math.floor(x0/32);i<=Math.floor(x1/32);i++)for(let j=Math.floor(z0/32);j<=Math.floor(z1/32);j++){
  const id=i*8192+j
  if(!map.has(id))map.set(id,[])
  map.get(id).push(obj)
 }
}
export function prepare(getHeight){
 base=getHeight
 prepareSites([...sites,['lot','Montecito parking','','',parking]],base)
 for(const [kind,list] of [[2,atlas.meadows],[1,atlas.groves]]){
  for(const poly of list){
   let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity
   for(const [x,z] of poly){x0=Math.min(x,x0);z0=Math.min(z,z0);x1=Math.max(x,x1);z1=Math.max(z,z1)}
   index(bios,{kind,poly},x0,z0,x1,z1)
  }
 }
 for(const line of atlas.lines){
  const [kind,name,path,id]=line
  const width=kind===3?(/Generals Highway|Hwy 1/.test(name)?4.05:3.1):kind===2?2.25:kind===4?8:.95
  const points=[path[0]]
  for(let i=1;i<path.length;i++){
   const [x,z]=path[i-1],[a,b]=path[i],n=Math.ceil(Math.hypot(a-x,b-z)/(kind===1?4:10))
   for(let j=1;j<=n;j++)points.push([mix(x,a,j/n),mix(z,b,j/n)])
  }
  line[2]=points
  const pathH=points.map(([x,z])=>id==='1-7-545'&&z>10549&&z<10589?2060.87:base(x,z))
  if(kind===2||kind===3){
   for(let pass=0;pass<3;pass++){
    const h=pathH.slice()
    for(let j=1;j<points.length-1;j++)pathH[j]=(2*h[j]+h[j-1]+h[j+1])*.25
   }
  }
  for(let i=1;i<points.length;i++){
   const [x,z]=points[i-1],[x2,z2]=points[i],dx=x2-x,dz=z2-z,L=dx*dx+dz*dz
   if(!L)continue
   const pad=width+10
   const seg={x,z,dx,dz,L,y:pathH[i-1],dy:pathH[i]-pathH[i-1],width:id==='4-3-9'&&x>14100&&x<17750?3.3:width,kind,name,id,i,line}
   index(cells,seg,Math.min(x,x2)-pad,Math.min(z,z2)-pad,Math.max(x,x2)+pad,Math.max(z,z2)+pad)
  }
 }
}
export function biome(x,z){
 const l=bios.get(key(x,z));if(!l)return 0
 for(const {kind,poly} of l){
  let yes=false
  for(let i=1;i<poly.length;i++){
   let [a,b]=poly[i-1],[u,v]=poly[i]
   if((b>z)!==(v>z)&&x<a+(u-a)*(z-b)/(v-b))yes=!yes
  }
  if(yes)return kind
 }
 return 0
}
export function nearestLine(x,z,mode=0,r=0){
 let best=Infinity,s,t
 for(let u=-r;u<=r;u++)for(let v=-r;v<=r;v++){
  const l=cells.get(key(x,z)+8192*u+v);if(!l)continue
  for(let b of l){
   if(mode===1&&b.kind!==1||mode===2&&(b.kind<2||b.kind>3))continue
   const f=clamp(((x-b.x)*b.dx+(z-b.z)*b.dz)/b.L,0,1)
   const d=(x-b.x-b.dx*f)**2+(z-b.z-b.dz*f)**2
   const score=Math.sqrt(d)-b.width
   if(score<best){best=score;s=b;t=f}
  }
 }
 return s?{seg:s,x:s.x+s.dx*t,z:s.z+s.dz*t,gap:best,dist:best+s.width,y:s.y+s.dy*t,t}:null
}
export function contour(x,z,h){
 h=foundation(x,z,h)
 if(!cells.has(key(x,z)))return h
 const road=nearestLine(x,z,2)
 const q=road?.gap<1?road:nearestLine(x,z)
 if(!q||q.gap>=8)return h
 const k=q.seg.kind
 if(k===1)return mix(h,q.y,clamp(1-q.gap/1.6,0,1)*.64)
 if(k===4)return mix(h,q.y-.6,clamp(1-q.gap/3,0,1))
 const a=clamp(1-q.gap/7,0,1)
 return mix(h,q.y,a*a*(3-2*a))
}
export function nearby(x,z,range){
 const found=new Set()
 for(let i=-range;i<=range;i+=32)for(let j=-range;j<=range;j+=32){
  const l=cells.get(key(x+i,z+j));if(l)for(let b of l)found.add(b)
 }
 return [...found]
}
const canvas=document.createElement('canvas')
canvas.width=canvas.height=2048
const ctx=canvas.getContext('2d')
export const ink=new T.CanvasTexture(canvas),origin=new T.Vector2(1e6,1e6)
ink.flipY=false;ink.anisotropy=4
export function paintRoutes(x,z){
 if(Math.abs(origin.x-x)<96&&Math.abs(origin.y-z)<96)return
 x=Math.round(x);z=Math.round(z)
 origin.set(x,z)
 ctx.setTransform(4,0,0,4,1024-4*x,1024-4*z)
 ctx.fillStyle='black';ctx.fillRect(x-256,z-256,512,512)
 ctx.lineCap='round';ctx.lineJoin='round'
 paintParking(ctx,x,z)
 const lines=nearby(x,z,288)
 for(let kind of [4,1,2,3]){
  if(kind===4){
   const fork=new Path2D()
   for(const l of lines)if(l.kind===4&&l.width===3.3){fork.moveTo(l.x,l.z);fork.lineTo(l.x+l.dx,l.z+l.dz)}
   ctx.lineWidth=6.6;ctx.strokeStyle="#00f";ctx.stroke(fork)
  }
  const roads=[[new Path2D(),false],[new Path2D(),true]]
  for(const s of lines)if(s.kind===kind&&s.width!==3.3){
   const path=roads[s.width>4?1:0][0]
   path.moveTo(s.x,s.z);path.lineTo(s.x+s.dx,s.z+s.dz)
  }
  for(const [path,main] of roads){
   ctx.strokeStyle=['','#f00','#f00','#0f0','#00f'][kind]
   ctx.lineWidth=[0,1.87,4.5,main?8.1:6.2,16][kind];ctx.stroke(path)
  }
  if(kind===3)for(const [path,main] of roads)if(main){
   ctx.lineWidth=7.48;ctx.strokeStyle='#0ff';ctx.stroke(path)
   ctx.lineWidth=7.05;ctx.strokeStyle='#0f0';ctx.stroke(path)
   ctx.lineWidth=.58;ctx.strokeStyle='#ff0';ctx.stroke(path)
   ctx.lineWidth=.16;ctx.strokeStyle='#0f0';ctx.stroke(path)
  }
 }
 ink.needsUpdate=true
}

// A second, lower resolution route layer keeps roadbeds, rivers and parking
// connected from the air. Red stores projected woodland and building shade.
const district=document.createElement('canvas')
district.width=district.height=2048
export const overview=new T.CanvasTexture(district),center=new T.Vector2(1e6,1e6)
overview.flipY=false
let lastSun=0
export function paintDistrict(p,lists,sun,buildings){
 if(Math.abs(center.x-p.x)<280&&Math.abs(center.y-p.z)<280&&lastSun===sun.y)return
 lastSun=sun.y
 const x=Math.round(p.x/48)*48,z=Math.round(p.z/48)*48
 center.set(x,z)
 const g=district.getContext('2d')
 g.setTransform(2/3,0,0,2/3,1024-x*2/3,1024-z*2/3)
 g.globalCompositeOperation='source-over'
 g.fillStyle='black';g.fillRect(x-1536,z-1536,3072,3072)
 const sx=-sun.x/Math.max(.24,sun.y),sz=-sun.z/Math.max(.24,sun.y)
 g.fillStyle='#f00'
 // Taper each projected canopy and stop the shade before the outer stand fades.
 for(const list of lists){
  g.beginPath()
  for(const t of list){
   const a=t.x,b=t.z
   if((a-x)**2+(b-z)**2>1540**2)continue
   const h=t.h*28,w=t.w*4.6
   const u=a+sx*h*.35,v=b+sz*h*.35
   g.moveTo(a,b);g.lineTo(u+w*sun.z,v-w*sun.x);g.lineTo(a+sx*h,b+sz*h);g.lineTo(u-w*sun.z,v+w*sun.x);g.closePath()
  }
  g.fill()
 }
 for(const s of buildings){
  if(Math.abs(s.x-x)>1600||Math.abs(s.z-z)>1600)continue
  const h=s.floors*3.42+1
  g.beginPath()
  for(const [a,b] of s.path)g.lineTo(a+h*sx,b+h*sz)
  g.fill()
 }
 g.globalCompositeOperation='lighten'
 paintParking(g,x,z,1800)
 const lines=nearby(x,z,1568)
 g.lineCap='round'
 for(const k of [4,2,3]){
  g.strokeStyle=k===4?'#00a':k===3?'#0f0':'#070'
  g.beginPath()
  for(const s of lines)if(s.kind===k){
   g.moveTo(s.x,s.z);g.lineTo(s.x+s.dx,s.z+s.dz)
  }
  g.lineWidth=k===4?13:k===3?7:4
  g.stroke()
 }
 overview.needsUpdate=true
}
