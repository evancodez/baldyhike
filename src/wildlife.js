import {T,V,material,add,seed,clamp,mix} from './world.js'
import {atlas,biome,nearestLine,waterAt} from './region.js'
import {height} from './terrain.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const animals=[],clearings=[]
const tawny=[.528,.364,.226],cream=[.83,.742,.589],black=[.098,.074,.054],brown=[.38,.249,.151]
const coat=material(`
void main(){
 if(pass>.5){gl_FragColor=vec4(1.);return;}
 vec3 n=normalize(nor);
 float fur=noise(pos.xz*111.+pos.y*47.);
 vec3 c=tint*(.91+.165*fur);
 float rim=pow(1.-abs(dot(normalize(pos-cameraPosition),n)),3.);
 float sunlit=visibility(pos+n*.018,.78);
 c=light(c,n,.94,sunlit)+vec3(.28,.186,.091)*rim*sunlit;
 gl_FragColor=vec4(air(c,pos),1.);
}`,{},'',{vertexColors:true,defines:{LOCAL_MESH:1}})

// Merge the curved sections of each rigid part before attaching them to the skeleton.
function ellipsoid(color,x,y,z,w,h,d,a=0,b=0){
 const geo=new T.SphereGeometry(1,16,12)
 geo.scale(w,h,d);geo.rotateX(a);geo.rotateZ(b);geo.translate(x,y,z)
 const attr=geo.attributes.position,c=[]
 for(let i=0;i<attr.count;i++)c.push(...color)
 geo.setAttribute('color',new T.Float32BufferAttribute(c,3))
 return geo
}
function anatomy(){
 const body=mergeGeometries([
  ellipsoid(tawny,0,.919,0,.201,.242,.593),
  ellipsoid(cream,0,.782,-.016,.149,.121,.43),
  ellipsoid(tawny,0,.933,.377,.193,.263,.26),
  ellipsoid(tawny,0,.951,-.409,.224,.246,.278),
  ellipsoid(cream,0,.949,-.601,.179,.209,.102),
  ellipsoid(cream,0,.978,-.704,.052,.151,.042,.29),
  ellipsoid(black,0,.863,-.74,.037,.054,.034,.29)
 ])
 const neck=mergeGeometries([
  ellipsoid(tawny,0,.24,.148,.12,.368,.135,.53),
  ellipsoid(cream,0,.29,.272,.073,.204,.054,.48)
 ])
 const head=mergeGeometries([
  ellipsoid(tawny,0,.026,.061,.109,.129,.141),
  ellipsoid(cream,0,-.057,.157,.069,.066,.132,.33),
  ellipsoid(tawny,0,-.003,.176,.08,.067,.134,.315),
  ellipsoid(black,0,-.042,.294,.052,.039,.035,.24),
  ...[-1,1].flatMap(s=>[ellipsoid(black,s*.093,.052,.12,.019,.02,.026),
   ellipsoid(cream,s*.107,.061,.129,.005,.005,.005)])
 ])
 const ear=mergeGeometries([
  ellipsoid(brown,0,.122,0,.058,.149,.027,-.11),
  ellipsoid(cream,0,.118,.014,.044,.115,.018,-.11)
 ])
 const thigh=ellipsoid(tawny,0,-.141,0,.091,.247,.111)
 const shin=mergeGeometries([ellipsoid(brown,0,-.127,0,.039,.195,.042),ellipsoid(brown,0,-.286,0,.034,.049,.04)])
 const foot=mergeGeometries([ellipsoid(brown,0,-.091,0,.026,.122,.028),ellipsoid(black,0,-.201,.018,.039,.047,.062)])
 return {body,neck,head,ear,thigh,shin,foot}
}
function deer(g,phase){
 const root=add(new T.Group());root.visible=false
 function part(parent,geo,x,y,z){
  const mesh=new T.Mesh(geo,coat)
  mesh.layers.enable(1);mesh.position.set(x,y,z);parent.add(mesh);return mesh
 }
 part(root,g.body,0,0,0)
 const neck=part(root,g.neck,0,1.014,.456)
 const head=part(neck,g.head,0,.478,.28)
 const ears=[-1,1].map(s=>part(head,g.ear,.064*s,.106,.009))
 const legs=[]
 for(let side of [-1,1])for(let end of [-1,1]){
  const thigh=part(root,g.thigh,side*.121,.903,.403*end)
  const shin=part(thigh,g.shin,0,-.36,0)
  const foot=part(shin,g.foot,0,-.304,0)
  legs.push({thigh,shin,foot,side,end})
 }
 return {root,head,neck,ears,legs,phase,stride:0,speed:0,alert:0}
}
export function wildlife(){
 const model=anatomy(),random=seed(80541)
 for(let i=0;i<3;i++)animals.push(deer(model,i*2.29))
 clearings.push([12023,15655])
 for(const polygon of atlas.meadows){
  if(polygon.length<11||random()>.44)continue
  const [x,z]=polygon.reduce(([a,b],[u,v])=>[a+u/polygon.length,b+v/polygon.length],[0,0])
  if(height(x,z)>2990||biome(x,z)!==2||waterAt(x,z)||nearestLine(x,z)?.gap<12)continue
  if(clearings.some(([a,b])=>(x-a)**2+(z-b)**2<130**2))continue
  clearings.push([x,z])
 }
}
let current=null,check=0
export function animateDeer(dt,t,p,mode){
 if(t>check||current&&Math.hypot(p.x-current[0],p.z-current[1])>156){
  check=t+.5
  const active=clearings.find(([x,z])=>(x-p.x)**2+(z-p.z)**2<135**2)
  if(active!==current){
   current=active
   animals.forEach((a,i)=>{
    const root=a.root
    root.visible=Boolean(current)
    if(!current)return
    const x=current[0]+[0,-4.4,4.2][i],z=current[1]+[0,4,6.4][i]
    a.home=new V(x,height(x,z),z)
    root.position.copy(a.home);root.scale.setScalar([1,.79,.94][i])
    root.rotation.y=[1.72,-1.33,2.24][i];a.speed=a.alert=0
   })
  }
 }
 if(!current)return
 for(const a of animals){
  const {root,head,neck,ears,phase,home}=a,m=root.position
  const dx=m.x-p.x,dz=m.z-p.z,d=Math.hypot(dx,dz),clock=t+phase
  const flee=mode==='drive'?22:7
  const danger=d<flee
  a.alert=mix(a.alert,d<flee+4?1:0,1-Math.exp(-dt*3))
  const roaming=Math.hypot(m.x-home.x,m.z-home.z)>7
  let target=danger?Math.atan2(dx,dz):roaming?Math.atan2(home.x-m.x,home.z-m.z):root.rotation.y
  const turn=target-root.rotation.y
  root.rotation.y+=clamp(Math.atan2(Math.sin(turn),Math.cos(turn)),-dt*3.1,dt*3.1)
  const speed=danger?4.4:roaming&&d>flee+5?.7:0
  a.speed=mix(a.speed,speed,1-Math.exp(-dt*4.5))
  const step=a.speed*dt,fx=Math.sin(root.rotation.y),fz=Math.cos(root.rotation.y)
  const x=m.x+fx*step,z=m.z+fz*step
  if(!waterAt(x,z)&&!(nearestLine(x,z,2)?.gap<2)&&biome(x,z)===2){m.x=x;m.z=z}
  else if(step>0)root.rotation.y+=dt*2.8
  a.stride+=step*5.64
  const motion=Math.min(1,a.speed*.54)
  m.y=height(m.x,m.z)+motion*.047*Math.sin(a.stride*2)
  root.rotation.order='YXZ'
  root.rotation.x=-Math.atan(height(m.x+fx*.5,m.z+fz*.5)-height(m.x-fx*.5,m.z-fz*.5))
  const graze=clamp(.42+1.1*Math.sin(clock*.58),0,1)*(1-a.alert)
  neck.rotation.x=graze*1.69-.09+.07*Math.sin(clock*1.68)
  neck.rotation.y=.19*Math.sin(clock*.94)
  head.rotation.x=graze*.035+.09*Math.sin(clock*1.92)
  head.rotation.y=.28*Math.sin(clock*.62)+a.alert*.31
  ears.forEach((ear,i)=>{ear.rotation.z=(1-2*i)*(.61-.25*a.alert+.14*Math.sin(clock*2+i));ear.rotation.y=.36*Math.sin(clock*2.3+i)})
  for(const {thigh,shin,foot,side,end} of a.legs){
   const q=a.stride+(side*end===1?Math.PI:0)
   const angle=.46*motion*Math.sin(q)
   thigh.rotation.x=angle-.15*end
   shin.rotation.x=.31*end-motion*Math.max(0,Math.cos(q))*.49
   foot.rotation.x=-.17*end-angle*.43
  }
 }
}

// A bird banks around each updraft. Only nearby updrafts have live geometry.
const birds=[]
function raptor(){
 const root=add(new T.Group(),false);root.visible=false
 const body=new T.Mesh(mergeGeometries([
  ellipsoid(brown,0,0,0,.099,.102,.313),
  ellipsoid(tawny,0,.03,.236,.081,.085,.125),
  ellipsoid(black,0,.02,.357,.031,.043,.049),
  ellipsoid(brown,0,.002,-.32,.151,.032,.215)
 ]),coat)
 root.add(body)
 const wings=[]
 for(const s of [-1,1]){
  const sections=[
   ellipsoid(brown,.35*s,.04,-.016,.415,.048,.187,0,.094*s),
   ellipsoid(brown,.725*s,.065,-.035,.289,.032,.147,0,-.026*s)
  ]
  for(let i=0;i<7;i++){
   const plume=ellipsoid(black,0,0,0,.203-i*.008,.015,.031)
   plume.rotateY((i*.105-.23)*s)
   plume.translate(s*(.843-.008*i),.058,.046-.037*i)
   sections.push(plume)
  }
  const wing=new T.Mesh(mergeGeometries(sections),coat)
  wings.push(wing);root.add(wing)
 }
 return {root,wings}
}
export function updrafts(){
 for(let i=0;i<9;i++)birds.push(raptor())
}
export function soar(t,p){
 const px=Math.floor(p.x/168),pz=Math.floor(p.z/168)
 for(let x=px-1;x<=px+1;x++)for(let z=pz-1;z<=pz+1;z++){
  const {root,wings}=birds[((x%3+3)%3)*3+(z%3+3)%3]
  const hash=Math.sin(x*724+z*251)
  const a=t*(.19+.055*hash)+hash*98,radius=42+hash*12
  const u=x*168+84+radius*Math.cos(a),v=z*168+84+radius*Math.sin(a)
  const distance=Math.hypot(p.x-u,p.z-v)
  const y=height(u,v)
  if(distance>213||p.y-y>235){root.visible=false;continue}
  root.visible=true
  const c=height(x*168+84,z*168+84)
  root.position.set(u,Math.max(y+44,c+61+14*hash)+3*Math.sin(a),v)
  root.scale.setScalar(clamp((212-distance)/54,0,1))
  root.rotation.set(.07*Math.cos(a),-a,.23+.06*Math.sin(a*2),'YXZ')
  const stroke=.42*Math.sin(t*15+hash*33)*Math.pow(Math.max(0,Math.cos(t*.65+hash*8)),13)
  wings[0].rotation.z=-stroke;wings[1].rotation.z=stroke
 }
}
