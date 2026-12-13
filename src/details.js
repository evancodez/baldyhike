import {amenities,clearCamp} from './montecito.js'
import {occupied,buildings,entry} from './sites.js'
import {biome,waterAt,nearestLine,atlas,marble} from './region.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {T,V,clock,sun,add,material,seed,clamp} from './world.js'
import {tex,route,ground,height,pt} from './terrain.js'
import {trunks,barkMat} from './forest.js'
const rand=seed(130),tau=Math.PI*2
const stone=(range=72)=>material(`
uniform sampler2D stone,stoneN;
void main(){
 float lim=mix(40.,${range.toFixed(1)},smoothstep(.05,.45,tex.x));
 if(threshold()<smoothstep(lim*.6,lim,rangeToRoot))discard;
 if(pass>.5){gl_FragColor=vec4(1.);return;}
 vec3 n=normalize(nor);
vec2 q=pos.xz*.42;
 vec3 weights=pow(abs(n),vec3(4.));
 weights/=max(.001,weights.x+weights.y+weights.z);
 vec3 b=texture2D(stone,q).rgb*weights.y+texture2D(stone,pos.xy*.42).rgb*weights.z+texture2D(stone,pos.zy*.42).rgb*weights.x;
 b*=vec3(1.08,1.11,1.19)*tint;
 vec3 norm=texture2D(stoneN,q).xyz*2.-1.;
 vec3 c=light(b,normalize(n+norm.xzy*vec3(.6,0.,.6)),.85,visibility(pos+n*.035,.7));
 gl_FragColor=vec4(air(c,pos),1.);
}`,tex,`tex.x=length(instanceMatrix[0].xyz);`)
function boulder(){
 const g=new T.IcosahedronGeometry(1,1),p=g.attributes.position
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),r=1+.105*Math.sin(6*x+3*y)*Math.sin(z*5)+.063*Math.cos(y*8-3*z)
  p.setXYZ(i,x*r,Math.min(y,.76+.13*x)*r,z*r)
 }
 g.computeVertexNormals();return g
}
let detailMeshes,plantMat
function clump(bush){
 let p=[],idx=[],c=[],uv=[],n=[]
 function vert(v,t,bright){
  p.push(...v);uv.push(0,t);n.push(0,1,0)
  let col=bush?[.39,.46,.22]:[.74,.65,.32]
  c.push(...col.map(x=>x*bright))
 }
 for(let i=0;i<(bush?21:11);i++){
  let a=rand()*tau,d=new V(Math.cos(a),0,Math.sin(a)),w=new V(-d.z,0,d.x),b=.69+rand()*.58
  let root=d.clone().multiplyScalar(rand()*.25),tip=d.clone().multiplyScalar(.15+rand()*.67);tip.y=.35+rand()*.65
  let mid=root.clone().lerp(tip,.56);mid.y+=.12
  let j=p.length/3
  if(!bush){
   vert(root.clone().addScaledVector(w,-.023),0,b*.33);vert(root.clone().addScaledVector(w,.023),0,b*.33)
   vert(mid.clone().addScaledVector(w,-.011),.55,b);vert(mid.clone().addScaledVector(w,.011),.55,b);vert(tip,1,b*1.23)
   idx.push(j,j+1,j+2,j+1,j+3,j+2,j+2,j+3,j+4)
  }else{
   vert(root,0,.39);vert(mid.clone().addScaledVector(w,.018),.5,.42);vert(tip,1,b*.73);idx.push(j,j+1,j+2)
   for(let k=0;k<8;k++){
    let t=k/9,base=root.clone().lerp(tip,t),end=base.clone().addScaledVector(w,(k%2?1:-1)*.16).addScaledVector(d,.13)
    end.y+=.16
    j=p.length/3
    let center=base.clone().lerp(end,.58)
    vert(base,t,.38);vert(center.clone().addScaledVector(d,.08),t,b*.86);vert(end,t,b*1.26);vert(center.clone().addScaledVector(d,-.08),t,b)
    idx.push(j,j+1,j+2,j,j+2,j+3)
   }
  }
 }
 let g=new T.BufferGeometry()
 for(let [k,v,s] of [['position',p,3],['normal',n,3],['color',c,3],['uv',uv,2]])g.setAttribute(k,new T.Float32BufferAttribute(v,s))
 g.setIndex(idx);return g
}
// Seeded clusters of summer wildflowers.
function blooms(){
 const pos=[],colors=[],uv=[],normals=[],indices=[]
 const palette=[[.39,.43,.87],[.60,.47,.92],[.96,.75,.32],[.95,.9,.78]]
 function vertex(v,c){
  pos.push(...v);colors.push(...c);uv.push(0,v.y);normals.push(0,1,0)
  return pos.length/3-1
 }
 for(let i=0;i<8;i++){
  let stem=new V(rand()-.5,0,rand()-.5),h=.33+rand()*.54
  let head=stem.clone().add(new V(rand()*.2-.1,h,rand()*.2-.1))
  let green=[.33,.43,.13],leaf=[.45,.55,.26],color=palette[i%4]
  let k=vertex(stem,green)
  vertex(stem.clone().add(new V(.012,0,.012)),green);vertex(head,leaf)
  indices.push(k,k+1,k+2)
  for(let j=0;j<6;j++){
   let a=j*tau/6,ray=new V(Math.cos(a),0,Math.sin(a)),v=new V(-ray.z,0,ray.x)
   let petal=head.clone().addScaledVector(ray,.049);petal.y+=rand()*.032
   k=vertex(head,[1.,.68,.16])
   vertex(petal.clone().addScaledVector(v,-.022),color)
   vertex(petal.clone().addScaledVector(v,.022),color)
   indices.push(k,k+1,k+2)
   let base=stem.clone().lerp(head,j*.12)
   k=vertex(base,green);vertex(base.clone().addScaledVector(v,.035),leaf)
   vertex(base.clone().addScaledVector(ray,.12).add(new V(0,.16,0)),leaf)
   indices.push(k,k+1,k+2)
  }
 }
 const g=new T.BufferGeometry()
 for(const [key,array,n] of [['position',pos,3],['normal',normals,3],['color',colors,3],['uv',uv,2]])g.setAttribute(key,new T.Float32BufferAttribute(array,n))
 g.setIndex(indices);return g
}
// Folded leaflets along curved fronds catch the low sun above the riverbanks.
function fern(){
 const random=seed(2405),vertices=[],uv=[],colors=[],ids=[]
 function vertex(p,t,b){
  vertices.push(...p);uv.push(0,t)
  colors.push(.32*b,.495*b,.178*b)
  return vertices.length/3-1
 }
 for(let j=0;j<8;j++){
  const angle=j*2.4,axis=new V(Math.cos(angle),0,Math.sin(angle)),side=new V(-axis.z,0,axis.x)
  const length=.39+random()*.55,h=1.16-length*.67
  const spine=t=>axis.clone().multiplyScalar(t*t*length).setY(h*t*(2.26-1.37*t))
  for(let i=0;i<12;i++){
   const t=i/12,root=spine(t),tip=spine(t+.085)
   const k=vertex(root.clone().addScaledVector(side,-.006),t,.55)
   vertex(root.clone().addScaledVector(side,.006),t,.69)
   vertex(tip.clone().addScaledVector(side,-.006),t,.59)
   vertex(tip.clone().addScaledVector(side,.006),t,.72)
   ids.push(k,k+1,k+2,k+1,k+3,k+2)
   if(i<2)continue
   for(let s of [-1,1]){
    const b=(.62+.42*t)*(.81+random()*.39)
    const end=root.clone().addScaledVector(side,s*(.159-.089*t)).addScaledVector(axis,.055+.093*t)
    end.y+=.064-.103*t
    const middle=root.clone().lerp(end,.52)
    middle.y+=.027
    const u=vertex(root,t,b*.56)
    vertex(middle.clone().addScaledVector(axis,-.025),t,b)
    vertex(middle.clone().addScaledVector(axis,.027),t,b*.86)
    vertex(end,t,b*1.18)
    ids.push(u,u+1,u+2,u+1,u+3,u+2)
   }
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(ids);g.computeVertexNormals()
 return g
}
export function debris(){
 plantMat=material(`void main(){
 if(threshold()<smoothstep(37.,65.,rangeToRoot))discard;
 if(pass>.5){gl_FragColor=vec4(1.);return;}
 float back=pow(max(dot(normalize(pos-cameraPosition),sun),0.),5.);
 float rim=.81+.28*tex.y+.6*back*tex.y;
 float lit=visibility(pos+vec3(0.,.042,0.),.55);
 vec3 c=tint*(vec3(.51,.56,.61)+vec3(.83,.72,.39)*lit*rim);
 gl_FragColor=vec4(air(c,pos),1.);}`,{},`pos.x+=tex.y*.033*sin(pos.x*.73+pos.z*.4+time*2.);`,{side:T.DoubleSide,vertexColors:true})
 const bark=barkMat(true)
 detailMeshes=[[clump(false),plantMat,33000],[clump(true),plantMat,3600],[boulder(),stone(),9500],[new T.CylinderGeometry(.82,1,1,10),bark,400],[blooms(),plantMat,1800],[fern(),plantMat,750]].map(([g,m,n])=>{
  let o=add(new T.InstancedMesh(g,m,n));o.frustumCulled=false;o.count=0;return o
 })
}
const obj=new T.Object3D(),tint=new T.Color()
// Cache immutable 10 m patches. Only new rows need terrain samples.
const patches=new Map()
function grow(i,j){
 const items=[]
 const meadow=biome(i*10+5,j*10+5)===2
 function addItem(kind,x,y,z,w,h,l,a,v,tilt=0){
  obj.position.set(x,y,z);obj.scale.set(w,h,l);obj.rotation.set(tilt,a,0,'YXZ');obj.updateMatrix()
  items.push({kind,matrix:obj.matrix.clone(),v,w})
 }
  let r=seed((i*92837111)^(j*689287499))
  for(let k=0;k<(meadow?276:205);k++){
   let x=(i+r())*10,z=(j+r())*10

   if(clearCamp(x,z)||waterAt(x,z)||occupied(x,z,1.3,true)||entry(x,z)!==undefined)continue
   let [dist,cover,rock]=ground(x,z)
   if(dist<0&&nearestLine(x,z)?.seg.kind>=2)continue
   let u=r(),v=r(),a=r()*tau,b=.6+r()*.46,s=r(),f=r(),h=height(x,z)
   if(x>1024&&x<1208&&z>110&&z<326&&h<2252.86)continue
   if(k<33){
    let size=.03+.11*u**3
    if(dist>1.2&&k<3)size+=Math.pow(v,3)*1.33
    else if(dist<0)size*=.37
    if(rock>.76&&v>.49&&k>=6)continue
    if(dist>1.8&&rock>.56&&k<6)size+=.17+.92*u**2
    if(meadow)size*=.27
    if(x>16200&&x<17450&&z>9640&&z<10200&&dist>3&&k<5)size+=u**3*2.3
    addItem(2,x,h-.25*size,z,size,size*(.48+f*.54),size*(.76+s),a,b)
   }else if(dist>.12&&rock<.66&&f>.12+.21*cover){
    let green=.5+.25*Math.sin(x*.51+Math.sin(z))+.25*Math.sin(z*.79)
    if(k===34&&dist>4&&s>.58&&cover>.15&&h<3100&&!meadow&&rock<.19){
     const half=1.7+u*1.45,dx=half*Math.sin(a),dz=half*Math.cos(a)
     const y0=height(x-dx,z-dz),y1=height(x+dx,z+dz)
     addItem(3,x,.5*(y0+y1)+.085,z,.14,Math.hypot(half*2,y1-y0),.14,a,.76,Math.atan2(2*half,y1-y0))
    }else if(k<40&&dist>.56&&rock<.34&&h<2740&&green>.47&&s>.41){
     const size=.53+.55*u
     addItem(5,x,h-.045,z,size,size*(.92+f*.3),size,a,b*1.06)
    }else if(k<49&&green>.58&&dist>.71){
     let size=.32+u*.96
     addItem(1,x,h-.08,z,size,size*.72,size,a,b)
    }else if(k>=193&&green>.61&&(dist<6||meadow)&&cover<.63){
     let size=.32+v*.48
     addItem(4,x,h-.035,z,size,size,size,a,.9+s*.25)
    }else if(green>v*.75){
     let size=meadow?.39+u*.63:.14+u*.54
     addItem(0,x,h-.036,z,size,size*(.65+s),size,a,b*(meadow?1.03:1.24))
    }
   }
  }
 return items
}
const patchOrder=Array.from({length:361},(_,i)=>[i%19-9,Math.floor(i/19)-9])
patchOrder.sort(([x,z],[a,b])=>x*x+z*z-a*a-b*b)
export const rockHits=[]
export function scatter(p,air){
 rockHits.length=0
 for(let m of detailMeshes)m.count=0
 if(air)return
 const cx=Math.floor(p.x/10),cz=Math.floor(p.z/10),active=new Set()
 // Allocate the nearest grass, flowers and boulders first in dense stands.
 for(const [di,dj] of patchOrder){
  const i=cx+di,j=cz+dj
  const d=Math.hypot((i+.5)*10-p.x,(j+.5)*10-p.z)
  if(d>90)continue
  const key=i*16384+j
  if(!patches.has(key))patches.set(key,grow(i,j))
  active.add(key)
  for(let {kind,matrix,v,w} of patches.get(key)){
   if(d>70&&kind!==2)continue
   if(kind===2&&d>57&&w<.05)continue
   const m=detailMeshes[kind]
   if(m.count>=m.instanceMatrix.count)continue
   if(d<45&&(kind===2&&w>.18||kind===3)){
    const e=matrix.elements
    if(kind===2)rockHits.push([e[12],e[14],w*.84+.16,Math.max(.03,e[5]*.76-w*.25)])
    else for(let t=-.46;t<.5;t+=.09)rockHits.push([e[12]+t*e[4],e[14]+t*e[6],.34,.23])
   }
   m.setMatrixAt(m.count,matrix);m.setColorAt(m.count++,tint.setRGB(v,v,v))
  }
 }
 for(let key of patches.keys())if(!active.has(key))patches.delete(key)
 for(let m of detailMeshes){
  for(const attr of [m.instanceMatrix,m.instanceColor])if(attr&&m.count){
   attr.clearUpdateRanges();attr.addUpdateRange(0,m.count*attr.itemSize);attr.needsUpdate=true
  }
 }
}
const wood='#68432b',dark='#33271e',cream='#f9e9bd'
function colorMat(col,map){
 let base=new T.Color(col).convertLinearToSRGB()
 return material(`uniform vec3 base;`+(map?'uniform sampler2D signMap;':'')+`
 void main(){
 if(pass>.5){gl_FragColor=vec4(1.);return;}
 vec3 c=base*`+(map?'texture2D(signMap,tex).rgb':'(.91+.12*noise(pos.xz*11.+pos.y*71.))')+`;
 gl_FragColor=vec4(air(light(c,normalize(nor),.97,visibility(pos+nor*.03,.71)),pos),1.);
 }`,{base,signMap:map},'',{side:T.DoubleSide})
}
const cube=new T.BoxGeometry(),mats={}
function block(x,y,z,w,h,l,color,a=0){
 let m=add(new T.Mesh(cube,mats[color]??=colorMat(color)))
 m.position.set(x,y,z);m.scale.set(w,h,l);m.rotation.y=a;return m
}
function poster(x,y,z,w,h,a,draw){
 let c=document.createElement('canvas');c.width=768;c.height=Math.round(768*h/w)
 draw(c.getContext('2d'),c.width,c.height)
 let map=new T.CanvasTexture(c);map.anisotropy=8
 let mesh=add(new T.Mesh(new T.PlaneGeometry(w,h),colorMat('#ffffff',map)))
 mesh.position.set(x,y,z);mesh.rotation.y=a
}
function board(x,z,a,label,width=2.2){
 let y=height(x,z)
 block(x-.12*Math.sin(a),y+.88,z-.12*Math.cos(a),.133,2.1,.13,wood,a)
 block(x,y+1.72,z,width,.48,.125,dark,a)
 poster(x+.066*Math.sin(a),y+1.72,z+.066*Math.cos(a),width,.48,a,(g,w,h)=>{
  g.fillStyle='#51321e';g.fillRect(0,0,w,h)
  for(let i=0;i<320;i++){g.fillStyle='rgba(12,5,0,.11)';g.fillRect(rand()*w,rand()*h,rand()*500,rand()*2)}
  g.fillStyle=cream;g.textAlign='center';g.textBaseline='middle';g.font='bold 68px Georgia';g.fillText(label,w/2,h*.51,w*.9)
 })
 trunks.push([x,z,.42])
}
function lodgepole(){
 // The lidar gives the elevation of the channel bottom. Carry the road at bank height.
 const angle=-.246,y=2060.88
 const place=(u,v)=>[14414.78+u*Math.cos(angle)+v*Math.sin(angle),10571.2+v*Math.cos(angle)-u*Math.sin(angle)]
 block(14414.78,y-.216,10571.2,8.3,.42,27,'#656456',angle)
 for(let side of [-1,1]){
  const [a,b]=place(side*3.79,0)
  for(let h of [.32,.95])block(a,y+h,b,.21,.19,27,wood,angle)
  for(let i=-13;i<=13;i+=2){
   const [x,z]=place(side*3.79,i)
   block(x,y+.49,z,.23,1.18,.24,dark,angle)
   trunks.push([x,z,.48])
  }
 }
 // Angular granite blocks along the edges of the channel and in the rapids.
 const random=seed(711),blocks=add(new T.InstancedMesh(boulder(),stone(410),marble.length*3))
 blocks.count=0
 for(const [a,b] of marble){
  if(a<14200||a>17500||Math.abs(a-14415)<9)continue
  for(let j=0;j<3;j++){
   const x=a+random()*2,z=b+(random()-.5)*18
   if(nearestLine(x,z,1)?.gap<2||nearestLine(x,z,2)?.gap<2)continue
   if(x>16904&&nearestLine(x,z)?.gap<.8)continue
   const size=.38+random()**3*(a>16850?2.1:1.14)
   obj.rotation.set(random()*.56,random()*tau,random()*.58)
   obj.position.set(x,height(x,z)-.21*size,z)
   obj.scale.set(size*(.72+random()*.65),size*(.62+random()*.41),size)
   obj.updateMatrix()
   blocks.setMatrixAt(blocks.count,obj.matrix)
   const c=.66+random()*.41
   blocks.setColorAt(blocks.count++,tint.setRGB(c,c,c))
   if(size>1)trunks.push([x,z,size*.87,size*.4])
  }
 }
}
function trailheads(){
 const seen=[]
 for(const [a,b,name,kind] of atlas.places){
  if(kind!=='trailhead'||name.includes('Tokopah')||name.includes('Big Baldy'))continue
  const t=nearestLine(a,b,1,1)
  if(!t||t.dist>28||seen.some(([x,z])=>Math.hypot(x-a,z-b)<45))continue
  const yaw=Math.atan2(t.seg.dx,t.seg.dz)+(t.seg.i<t.seg.line[2].length/2?Math.PI:0)
  const x=t.x+Math.cos(yaw)*2.48,z=t.z-Math.sin(yaw)*2.48
  if(nearestLine(x,z,2)?.gap<1||nearestLine(x,z,1)?.gap<.6)continue
  board(x,z,yaw,name.toUpperCase(),2.75);seen.push([x,z])
 }
}
export function camp(){
 lodgepole();trailheads();entrances()
 const [x,z]=route.way[0]
 board(14422.8,10545.7,-1.38,'TOKOPAH FALLS  →',2.8)
 board(x-1.3,z+6.3,2.74,'←  BIG BALDY')
 let [a,b]=route.way[route.turn]
 board(a+2.6,b,Math.PI,'BALDY RIDGE  →')
 let [e,f]=route.way[route.merge]
 board(e-1.6,f-1.5,1.24,'←  BIG BALDY')
 for(let i=0;i<4;i++){
  const x=922-i*1.1,z=433+i*4.1,y=height(x,z)
  block(x,y+.92,z,.16,2.5,.13,wood)
  block(x+.1,y+1.33,z,1.56,1.53,.34,'#b09056',1.31)
  poster(x+.29,y+1.33,z+.053,1.36,1.36,1.31,(g,w)=>{
   g.fillStyle='#efe7d0';g.fillRect(0,0,w,w)
   for(let j=10;j>0;j--){
    g.beginPath();g.arc(w/2,w/2,.047*w*j,0,tau)
    g.fillStyle=['#edbd38','#be3727','#2887ad','#262422','#f8f6ef'][Math.floor((j-1)/2)];g.fill();g.stroke()
   }
  })
 }
 board(932,441,1.75,'ARCHERY',1.8)
 for(let i=0;i<9;i++){
  let x=935+i*.6,z=432+i*2.9,y=height(x,z)
  if(i===4)continue
  block(x,y+.46,z,.14,1.3,.14,wood)
  if(i!==3&&i<8)for(let k of [.47,.88])block(x+.3,y+k,z+1.45,.084,.13,3.05,wood,.2)
 }
 // Oriented cabin footprints. Combine the siding, trim and glazing in batches.
 const groups=new Map()
 function cabin(x,z,w,l,a,id){
  const main=id===13,forest=id>=10&&id<=12,small=id>=1&&id<=9
  const y=main?2257.5:height(x,z),floors=[0,10,11,12,13,14,15,16,22].includes(id)?2:1
  const h=small?2.72:main?6.95:forest?5.1:floors*3.15
  const rise=main?3.42:Math.min(forest?2.4:2.75,l*.235)
  const cs=Math.cos(a),sn=Math.sin(a)
  const trim=forest?'#553728':'#d2b98d',glass='#344854'
  const roof=main?'#90796a':id===16?'#91a1ab':small?'#958773':forest?'#584a40':'#846f5f'
  function part(dx,dy,dz,u,v,d,col,tilt=0){
   const geo=cube.clone()
   geo.scale(u,v,d);geo.rotateX(tilt);geo.rotateY(a)
   geo.translate(x+dx*cs+dz*sn,y+dy,z+dz*cs-dx*sn)
   if(!groups.has(col))groups.set(col,[])
   groups.get(col).push(geo)
  }
  part(0,h/2-1.5,0,w,h+3,l,forest?'#a16b42':'#80503a')
  part(0,-.63,0,w+.13,2.12,l+.13,'#60564d')
  for(let k=0;k<12;k++){
   let fraction=(k+.5)/12
   part(0,h+fraction*rise,0,w,rise/12+.02,l*(1-fraction),'#80503a')
  }
  for(let i of [-1,1]){
   part(0,h+rise*.5,i*l*.25,w+1.35,.23,Math.hypot(l/2,rise)+1.05,roof,i*Math.atan2(rise,l/2))
   part(i*w/2,1.32,0,.18,2.66,1.43,dark)
   part(i*(w/2+.1),1.33,0,.08,2.43,1.1,'#7d4e2d')
   for(let j of [-1,1])part(i*w/2,h*.5,j*l/2,.23,h+.14,.23,dark)
   for(let level=0;level<floors;level++){
    const mid=level*3.15+1.92
    for(let j=-w/2+1.68;j<w/2-.72;j+=3.15){
     part(j,mid,i*l*.5,1.65,1.73,.16,trim)
     part(j,mid,i*(l*.5+.09),1.42,1.52,.064,glass)
     part(j,mid,i*(l*.5+.14),.07,1.52,.07,trim)
     part(j,mid-.86,i*(l*.5+.12),1.84,.11,.27,dark)
    }
    for(let j of [-1,1])if(l>6){
     part(i*w/2,mid,j*l*.29,.19,1.72,1.54,trim)
     part(i*(w/2+.1),mid,j*l*.29,.1,1.48,1.32,glass)
    }
    part(0,level*3.15+.49,i*l/2,w+.12,.21,.21,dark)
   }
  }
  if(main&&w>40){
   part(0,.21,-l/2-2.2,w,.42,4.45,'#936445')
   for(let i=-25;i<=25;i+=2.5)part(i,.85,-l/2-4.32,.13,1.22,.13,dark)
   for(let k of [.72,1.47])part(0,k,-l/2-4.32,50,.11,.13,wood)
   for(let i=-21;i<=21;i+=6){
    part(i,1.15,-l/2-2,1.8,.115,.87,wood)
    for(let side of [-1,1]){
     part(i,.82,-l/2-2+side*.71,1.84,.12,.28,wood)
     part(i+side*.63,.78,-l/2-2,.11,.73,1.41,dark)
    }
   }
  }
  if(forest){
   part(-w*.5-.1,2.7,0,.14,4.45,l*.78,glass)
   for(let k=-2;k<=2;k++)part(-w*.5-.21,2.7,k*l*.19,.14,4.5,.102,trim)
   part(-w*.5-1.4,.24,0,2.98,.33,l,wood)
  }
  part(-w*.22,h+rise-.4,-l*.21,.71,3.1,.76,'#655446')
  part(-w*.22,h+rise+1.19,-l*.21,.91,.16,.94,dark)
  part(w*.5+1,.34,0,2.2,.21,3.82,'#8d6240')
  part(w*.5+1,2.91,0,2.4,.17,3.97,roof)
  for(let s of [-1,1])part(w*.5+1.9,1.57,s*1.7,.19,2.74,.19,wood)
  for(let i=-w/2;i<=w/2;i+=1)for(let j=-l/2;j<=l/2;j+=1)trunks.push([x+i*cs+j*sn,z+j*cs-i*sn,.93])
 }
 for(const [id,building] of route.buildings.entries()){
  if(id===13){
   // The 55 m lodge bar and perpendicular central wing share the same base.
   cabin(1217.07,362.04,55.2,13.86,-.886,id)
   cabin(1215.43,362.4,28.1,13.6,.685,id)
   continue
  }
  let area=Infinity,best
  for(let i=1;i<building.length;i++){
   let [x,z]=building[i-1],a=Math.atan2(z-building[i][1],building[i][0]-x)
   let cs=Math.cos(a),sn=Math.sin(a)
   let xs=building.map(([u,v])=>u*cs-v*sn),zs=building.map(([u,v])=>v*cs+u*sn)
   let w=Math.max(...xs)-Math.min(...xs),l=Math.max(...zs)-Math.min(...zs)
   if(w*l>=area||w<l)continue
   area=w*l
   let u=Math.min(...xs)+w/2,v=Math.min(...zs)+l/2
   best=[u*cs+v*sn,v*cs-u*sn,w,l,a]
  }
  if(best)cabin(...best,id)
 }
 amenities((x,y,z,w,h,l,col,a)=>{
  const geo=cube.clone()
  geo.scale(w,h,l);geo.rotateY(a);geo.translate(x,y,z)
  if(!groups.has(col))groups.set(col,[])
  groups.get(col).push(geo)
 },trunks,height)
 for(let [col,geos] of groups){
  const m=colorMat(col)
  if(col==='#80503a')m.fragmentShader=m.fragmentShader.replace('(.91+.12*noise(pos.xz*11.+pos.y*71.))','(.76+.27*noise(vec2((pos.x+pos.z)*.29,floor(pos.y*5.)))+.14*noise(vec2((pos.x+pos.z)*.39,pos.y*91.))-.33*step(.953,fract(pos.y*5.)))')
  add(new T.Mesh(mergeGeometries(geos),m))
 }
 let lake=new T.Shape(route.lake.map(([x,z])=>new T.Vector2(x,-z)))
 let water=add(new T.Mesh(new T.ShapeGeometry(lake),material(`void main(){
 vec3 dir=normalize(pos-cameraPosition);
 float wave=noise(pos.xz*vec2(2.,9.)+time*.46)*.66+noise(pos.zx*vec2(1.,6.)-time*.32)*.34;
 float angle=clamp(-dir.y+.18*(wave-.5),0.,1.);
 vec3 reflection=mix(vec3(.12,.25,.21),vec3(.62,.74,.79),smoothstep(.05,.14,angle+noise(dir.xz*40.)*.08));
 vec3 c=mix(reflection,vec3(.079,.32,.31),smoothstep(.1,.63,angle));
 c+=vec3(1.,.77,.44)*pow(max(dot(reflect(dir,vec3(0.,1.,0.)),sun),0.),23.)*smoothstep(.58,.78,wave);
 gl_FragColor=vec4(air(c,pos),1.);
 }`)),false);water.rotation.x=-Math.PI/2;water.position.y=height(1105,220)+.25
 let summit=route.way[route.summit]
 let disc=add(new T.Mesh(new T.CylinderGeometry(.099,.103,.042,36),colorMat('#af894a')))
 disc.position.copy(pt(...summit));disc.position.y+=.04
}

// Airborne pollen is visible mainly against shade, looking toward the afternoon sun.
export function pollen(){
 const r=seed(8743),g=new T.BufferGeometry(),points=[]
 for(let i=0;i<950;i++)points.push(r()*26,r()*12,r()*26)
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 const m=new T.ShaderMaterial({
  uniforms:{time:clock,sun:{value:sun}},transparent:true,depthWrite:false,
  vertexShader:`
  uniform vec3 sun;
  uniform float time;
  varying float opacity;
  void main(){
   vec3 p=position+vec3(time*.31,.28*sin(position.x+time*.63),.16*time+.4*sin(time*.32+position.y));
   vec3 period=vec3(26.,12.,26.);
   vec3 delta=mod(p-cameraPosition+period*.5,period)-period*.5;
   float d=length(delta);
   float glow=pow(max(dot(normalize(delta),sun),0.),6.);
   opacity=(.105+.51*glow)*(1.-smoothstep(5.,12.,d))*smoothstep(.6,2.,d)*(1.-smoothstep(4.,6.,abs(delta.y)));
   gl_PointSize=clamp(8./d,1.,4.);
   gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+delta,1.);
  }`,
  fragmentShader:`
  varying float opacity;
  void main(){gl_FragColor=vec4(1.,.9,.62,opacity*(1.-smoothstep(.12,.5,length(gl_PointCoord-.5))));}`
 })
 const dust=add(new T.Points(g,m),false);dust.frustumCulled=false
}

// Timber entry porches, fascia lettering and benches at named visitor buildings.
function entrances(){
 const trim='#936441',rail='#4a3020',granite='#897969'
 for(const {door,level,name,kind,path} of buildings){
  if(kind==='roof'){
   for(let j=0;j<path.length;j++){
    const [x,z]=path[j],[a,b]=path[(j+1)%path.length]
    const y=height(x,z)
    block(x,(level+3.51+y)/2,z,.34,level+3.56-y,.34,rail)
    block(x,y+.43,z,.63,1,.63,granite)
    block((x+a)/2,level+3.39,(z+b)/2,.28,.36,Math.hypot(a-x,b-z),rail,Math.atan2(a-x,b-z))
    trunks.push([x,z,.58])
   }
   continue
  }
  if(!door)continue
  const {x,z,angle,length}=door
  const cs=Math.cos(angle),sn=Math.sin(angle)
  const w=Math.min(length*.43,5.8)
  const local=(u,v)=>[x+u*cs+v*sn,z-u*sn+v*cs]
  const groups=new Map()
  function part(u,y,v,b,h,l,c,roll=0){
   const [a,d]=local(u,v)
   const g=cube.clone()
   g.scale(b,h,l);g.rotateZ(roll);g.rotateY(angle);g.translate(a,level+y,d)
   if(!groups.has(c))groups.set(c,[])
   groups.get(c).push(g)
  }
  part(0,-.36,1.77,2*w,.97,3.56,granite)
  part(0,.148,1.77,2*w+.04,.082,3.59,trim)
  part(0,-.34,3.77,3.54,.82,.55,granite)
  part(0,2.88,3.22,w*2+.24,.32,.28,rail)
  part(0,3.06,1.82,2*w+.6,.18,3.91,'#393c36')
  for(const sign of [-1,1]){
   const u=(w-.32)*sign
   for(const v of [.24,3.19]){
    part(u,.53,v,.58,.86,.58,granite)
    part(u,1.82,v,.29,2.23,.29,rail)
    part(u-sign*.52,2.37,v,.15,1.46,.15,trim,-sign*.77)
    trunks.push([...local(u,v),.52])
   }
   part(u,2.85,1.69,.26,.23,3.8,rail)
   part(u,1.02,1.76,.14,.13,3,trim)
   for(let v=.65;v<3;v+=.24)part(u,.58,v,.068,.82,.068,rail)
   if(w>4){
    part(sign*3.12,.64,.63,2.12,.14,.5,trim)
    part(sign*3.12,.92,.39,2.12,.44,.105,trim)
    for(const leg of [-.78,.78])part(sign*3.12+leg,.39,.63,.17,.48,.46,rail)
   }
   part(sign*.85,1.34,.077,.14,2.45,.17,rail)
  }
  for(let u=-w;u<=w;u+=.78)part(u,2.927,1.9,.116,.176,4,trim)
  const sw=Math.min(2*w,Math.max(4,name.length*.246))
  part(0,2.89,3.834,sw+.18,.654,.22,rail)
  const [a,b]=local(0,3.954)
  poster(a,level+2.89,b,sw,.536,angle,(g,W,H)=>{
   g.fillStyle='#483120';g.fillRect(0,0,W,H)
   g.strokeStyle='#cbab72';g.lineWidth=2;g.strokeRect(3,3,W-6,H-6)
   g.fillStyle=cream;g.font='bold '+H*.55+'px Georgia'
   g.textAlign='center';g.textBaseline='middle'
   g.fillText(name.toUpperCase(),W/2,H*.53,W*.94)
  })
  for(const [color,parts] of groups){
   const mesh=add(new T.Mesh(mergeGeometries(parts),mats[color]??=colorMat(color)))
   for(const g of parts)g.dispose()
  }
 }
}
