import {occupied} from './sites.js'
import {T,V,add,material,clamp,mix} from './world.js'
import {height} from './terrain.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
const shell='#f8edd4',red='#bf3420',dark='#20272c',glass='#304957',silver='#abb3b1',tyre='#181b1b'
const paints={}
function part(group,g,color,x,y,z){
 if(!paints[color])paints[color]=material(`
 uniform vec3 paint;
 void main(){
 if(pass>.5){gl_FragColor=vec4(1.);return;}
 vec3 n=normalize(nor),view=normalize(cameraPosition-pos);
 vec3 c=light(paint,n,.96,1.);
 c+=vec3(.85,.72,.52)*pow(max(dot(reflect(-sun,n),view),0.),48.)*.68;
 c+=vec3(.18,.24,.31)*pow(1.-abs(dot(n,view)),3.);
 if(paint.b>paint.r+.12){
  vec3 r=reflect(-view,n);
  float ridge=.19*noise(r.xz*12.)+.06*noise(r.xz*63.);
  c=mix(c,mix(vec3(.04,.088,.073),vec3(.66,.756,.8),smoothstep(ridge,ridge+.032,r.y)),.43);
 }
 c*=.69+.31*visibility(pos+n*.025,1.);
 gl_FragColor=vec4(c,1.);
 }`,{paint:new T.Color(color).convertLinearToSRGB()},'',{defines:{LOCAL_MESH:1}})
 const m=new T.Mesh(g,paints[color]);m.layers.enable(1)
 m.position.set(x,y,z);group.add(m);return m
}
function box(g,c,x,y,z,w,h,d,r=.025){return part(g,r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),c,x,y,z)}
function rod(g,c,a,b,r){
 const s=new V(...a),t=new V(...b),p=s.clone().lerp(t,.5)
 const m=part(g,new T.CylinderGeometry(r,r,s.distanceTo(t),10),c,...p)
 m.quaternion.setFromUnitVectors(new V(0,1,0),t.sub(s).normalize());return m
}
function wheel(g,x,y,z,r){
 const group=new T.Group();group.position.set(x,y,z);g.add(group)
 const rim=part(group,new T.CylinderGeometry(r*.67,r*.67,r*.53,22),silver,0,0,0)
 rim.rotation.z=Math.PI/2
 part(group,new T.TorusGeometry(r*.72,r*.29,10,32),tyre,0,0,0).rotation.y=Math.PI/2
 rod(group,dark,[-r*.3,0,0],[r*.3,0,0],r*.24)
 return group
}
export const plane=add(new T.Group()),prop=new T.Group()
plane.visible=false
function aircraft(){
 const g=plane
 box(g,shell,0,0,.75,1.35,1.23,3.74,.37)
 box(g,red,0,-.28,.76,1.39,.51,3.71,.18)
 const tail=part(g,new T.CylinderGeometry(.695,.154,4.6,24),shell,0,.03,-2.42)
 tail.rotation.x=Math.PI/2
 box(g,glass,0,.67,.68,1.32,1.12,2.04,.25)
 box(g,shell,0,1.18,.7,1.36,.16,2,.08)
 for(let s of [-1,1]){
  for(let z of [-.13,.72,1.53])box(g,shell,s*.646,.73,z,.07,.9,.062)
  box(g,shell,s*2.94,1.28,.69,5.96,.206,1.63,.10)
  box(g,red,s*5.76,1.28,.69,.53,.215,1.65,.097)
  box(g,shell,s*3.68,1.24,-.175,4.14,.096,.26)
  rod(g,silver,[s*.58,-.33,.85],[s*3.78,1.19,1.14],.045)
  rod(g,silver,[s*.52,-.33,.85],[s*3.68,1.19,.34],.035)
  rod(g,dark,[s*.52,-.31,.15],[s*1.07,-1.1,.03],.067)
  wheel(g,s*1.07,-1.17,.03,.31)
  box(g,shell,s*1,-.016,-4.28,2.25,.13,1.02,.06)
  box(g,red,s*1.98,-.016,-4.28,.34,.136,1.03,.055)
  rod(g,red,[s*.65,.14,-.24],[s*.155,.13,-4.54],.057)
  box(g,s===1?'#f54330':'#29e396',s*6.014,1.3,.82,.062,.09,.18)
 }
 box(g,red,0,.78,-4.36,.15,1.81,1.08,.07).rotation.x=-.27
 box(g,shell,0,1.44,-4.56,.16,.19,1.08).rotation.x=-.27
 rod(g,silver,[0,-.52,1.97],[0,-1.2,2.14],.05)
 wheel(g,0,-1.22,2.14,.25)
 g.add(prop);prop.position.z=2.7
 box(prop,dark,0,0,0,.13,2.62,.08)
 rod(g,red,[0,0,2.51],[0,0,2.86],.23)
}
aircraft()
export const flight={speed:74,bank:0,pitch:0,yaw:1.75}
export function launchFlight(p,heading=1.75){
 Object.assign(flight,{clear:false,speed:80,bank:0,pitch:0,yaw:heading})
 plane.visible=true;p.y=Math.max(height(p.x,p.z)+580,p.y+60)
}
export function fly(dt,p,k,camera,orbit,look){
 const f=flight
 const pitch=-(k.pad?.y||0)+(k.ArrowUp||k.KeyE?1:0)-(k.ArrowDown||k.KeyQ?1:0)
 const roll=(k.pad?.x||0)+(k.KeyD||k.ArrowRight?1:0)-(k.KeyA||k.ArrowLeft?1:0)
 f.speed=clamp(f.speed+dt*40*((k.KeyW?1:k.pad?.gas||0)-(k.KeyS?1:k.pad?.reverse||0)),28,148)
 const v=k.Space?315:f.speed
 f.bank=mix(f.bank,roll*.98,1-Math.exp(-dt*2.6))
 f.pitch=mix(f.pitch,pitch*.65,1-Math.exp(-dt*1.8))
 f.yaw-=dt*Math.sin(f.bank)*.82
 const forward=new V(Math.sin(f.yaw),0,Math.cos(f.yaw))
 p.addScaledVector(forward,v*Math.cos(f.pitch)*dt);p.y+=v*Math.sin(f.pitch)*dt
 const floor=height(p.x,p.z)
 p.y=clamp(p.y,floor+108,7500)
 if(p.x<-24100||p.x>73100||p.z<-60900||p.z>48600){
  p.x=clamp(p.x,-24090,73090);p.z=clamp(p.z,-60890,48590)
  f.yaw+=Math.PI
 }
 plane.position.copy(p);plane.rotation.set(-f.pitch,f.yaw,f.bank,'YXZ');prop.rotation.z+=dt*67
 const yaw=f.yaw+orbit,angle=.27+look-f.pitch*.54
 camera.position.copy(p).addScaledVector(new V(Math.sin(yaw)*Math.cos(angle),-Math.sin(angle),Math.cos(yaw)*Math.cos(angle)),-19)
 camera.position.y=Math.max(camera.position.y,height(camera.position.x,camera.position.z)+8)
 camera.lookAt(p.x,p.y+1.38,p.z)
 plane.visible=!f.clear
 if(f.clear){
  camera.position.copy(p)
  camera.rotation.set(f.pitch-look-.14,yaw+Math.PI,0,'YXZ')
 }
 camera.rotateZ(-f.bank*.16)
 return v
}

import {inside,nearestLine,waterAt} from './region.js'
export const car=add(new T.Group()),auto={yaw:0,speed:0,steer:0,hood:false}
const wheels=[],brakes=[]
car.visible=false
function wagon(){
 const c='#cf692a',g=car
 box(g,dark,0,.54,0,1.83,.41,4.23,.12)
 box(g,c,0,.945,0,1.94,.7,4.31,.14)
 box(g,glass,0,1.54,-.42,1.81,.76,3.24,.15)
 box(g,shell,0,1.928,-.46,1.91,.15,3.35,.07)
 box(g,c,0,1.26,1.61,1.88,.1,1.04)
 box(g,dark,0,1,2.15,1.74,.36,.064)
 for(let i=-4;i<=4;i++)box(g,silver,i*.124,1,2.19,.044,.28,.035)
 for(let s of [-1,1]){
  box(g,dark,0,.532,s*2.146,2.03,.24,.24,.055)
  box(g,silver,0,.56,s*2.255,1.39,.12,.048)
  box(g,shell,s*.715,1,2.192,.29,.257,.056,.026)
  box(g,c,s*.86,1.563,-1.979,.131,.63,.129)
  box(g,c,s*.871,1.555,1.11,.108,.68,.081).rotation.x=-.19
  for(let z of [-1.07,.031])box(g,dark,s*.902,1.56,z,.045,.65,.086)
  for(let z of [-.9,.23])box(g,dark,s*.977,1.15,z,.048,.048,.216)
  box(g,shell,s*.97,.87,0,.02,.08,4.04)
  box(g,dark,s*1.018,1.45,.973,.294,.168,.14)
  for(let z of [-1.366,1.366]){
   box(g,dark,s*.953,.786,z,.192,.182,1.07,.085)
   wheels.push(wheel(g,s*.931,.394,z,.403))
  }
  box(g,dark,s*.76,.944,-2.157,.326,.483,.08)
  brakes.push(box(g,'#a61e12',s*.76,1.025,-2.206,.266,.227,.038))
  box(g,shell,s*.76,.839,-2.206,.266,.091,.047)
  rod(g,dark,[s*.723,2,-1.863],[s*.723,2,.765],.047)
  rod(g,dark,[-.89,2.054,s*.845-.57],[.89,2.054,s*.845-.57],.04)
 }
 box(g,shell,-.359,.967,-2.182,.413,.172,.05)
 wheel(g,.174,1.035,-2.276,.439).rotation.y=Math.PI/2
 box(g,'#52645a',.076,2.243,-.57,1.13,.339,1.93,.15)
 for(let z of [-1.14,.042])box(g,'#6e4936',.076,2.26,z,1.15,.353,.068)
 box(g,'#ff4925',0,1.867,-2.058,.522,.053,.057)
}
wagon()
export function park(p,q){
 const len=Math.hypot(q.seg.dx,q.seg.dz)
 const offset=q.seg.width>=4?1.75:0
 const x=q.x-offset*q.seg.dz/len,z=q.z+offset*q.seg.dx/len
 p.set(x,height(x,z),z)
 Object.assign(auto,{yaw:Math.atan2(q.seg.dx,q.seg.dz),speed:0,steer:0,hood:false})
 car.visible=true
}
// An absent height denotes a rigid obstacle (standing tree, building or post).
const climb=1.32
// Sample the tops of climbable rocks under each tyre and the ground around its contact patch.
export function contact(x,z,hits){
 let lift=0
 for(const [a,b,r,h] of hits){
  if(!h||h>climb||Math.abs(x-a)>r+.16||Math.abs(z-b)>r+.16)continue
  const t=((x-a)**2+(z-b)**2)/(r+.16)**2
  if(t<1)lift=Math.max(lift,h*Math.sqrt(1-t))
 }
 return height(x,z)+lift
}
export function blocked(x,z,yaw,hits,lake){
 const fx=Math.sin(yaw),fz=Math.cos(yaw)
 for(let offset of [-1.36,0,1.36]){
  const a=x+fx*offset,b=z+fz*offset
  if(!inside(a,b)||lake(a,b)||occupied(a,b,1))return true
  for(let [u,v,r,h] of hits)if(!(h<=climb)&&(a-u)**2+(b-v)**2<(r+.88)**2)return true
  const water=nearestLine(a,b)
  const camp=a>1000&&a<1250&&b>60&&b<340
  if((!camp&&waterAt(a,b)||water?.seg.kind===4&&water.gap<0)&&!(nearestLine(a,b,2)?.gap<0))return true
 }
 return false
}
export function drive(dt,p,k,camera,orbit,look,hits,lake){
 const c=auto,s=k.KeyS||k.ArrowDown?1:k.pad?.reverse||0,w=k.KeyW||k.ArrowUp?1:k.pad?.gas||0
 const turn=-(k.pad?.x||0)+Number(!!(k.KeyA||k.ArrowLeft))-Number(!!(k.KeyD||k.ArrowRight))
 c.steer=mix(c.steer,turn,1-Math.exp(-dt*8))
 const off=!(nearestLine(p.x,p.z,2)?.gap<0)
 const boost=k.ShiftLeft||k.ShiftRight
 const limit=off?(boost?26:k.KeyX?4.5:14):k.ShiftLeft||k.ShiftRight?52:31
 const brake=k.Space||c.speed>0&&s||c.speed<0&&w
 const target=k.Space?0:w?limit*w:s?-8*s:0
 const dv=(brake?22:off&&c.speed>limit?12:w?8:s?5:3)*dt
 c.speed+=clamp(target-c.speed,-dv,dv)
 c.hit=false
 const count=Math.max(1,Math.ceil(Math.abs(c.speed*dt)/.28))
 for(let i=0;i<count;i++){
  const step=c.speed*dt/count
  const yaw=c.yaw+step*c.steer*(off?.286:.218)/(1+.005*c.speed*c.speed)
  const dx=Math.sin(yaw)*step,dz=Math.cos(yaw)*step
  let x=p.x+dx,z=p.z+dz
  if(blocked(x,z,yaw,hits,lake)){
   // Slide along a glancing contact. Never accept a position that intersects
   // a trunk, and keep head-on impacts solid even at boost speed.
   let clear=false
   for(const side of [turn||1,turn?-turn:-1]){
    const u=p.x+dx*.48+dz*.5*side,v=p.z+dz*.48-dx*.5*side
    if(!blocked(u,v,yaw,hits,lake)){x=u;z=v;clear=true;break}
   }
   if(!clear){c.hit=Math.abs(c.speed)>2;c.speed=0;break}
   c.speed*=.96
  }
  const y=height(x,z)
  // Evaluate the grade across the wheelbase. A sharp lip under one tyre
  // should move the suspension without acting like a cliff.
  if(Math.abs(y-p.y)>Math.abs(step)*1.05+.07&&!(nearestLine(x,z,2)?.gap<0)){
   const a=Math.sin(yaw)*1.36,b=Math.cos(yaw)*1.36
   const grade=Math.abs(height(x+a,z+b)-height(x-a,z-b))/2.72
   if(grade>(k.KeyX?2.2:1.7)&&Math.abs(y-p.y)>Math.abs(step)*1.6+.025){c.hit=Math.abs(c.speed)>2;c.speed=0;break}
  }
  c.yaw=yaw;p.set(x,y,z)
 }
 const fx=Math.sin(c.yaw),fz=Math.cos(c.yaw)
 const levels=wheels.map(m=>{
  const {x,z}=m.position
  return contact(p.x+fx*z+fz*x,p.z+fz*z-fx*x,hits)
 })
 const [lr,lf,rr,rf]=levels
 const pitch=Math.atan((lf+rf-lr-rr)/5.464),bank=Math.atan((rr+rf-lr-lf)/3.724)
 const alpha=dt?1-Math.exp(-dt*12):1
 const body=Math.max(p.y-.15,(lr+lf+rr+rf)*.25,contact(p.x,p.z,hits)-.29)
 c.lift=mix(c.lift||0,body-p.y,alpha)
 c.pitch=mix(c.pitch||0,pitch,alpha)
 c.bank=mix(c.bank||0,bank,alpha)
 car.position.copy(p);car.position.y+=c.lift
 car.rotation.set(-c.pitch,c.yaw,c.bank,'YXZ')
 for(let [i,m] of wheels.entries()){
  const offset=levels[i]-car.position.y-m.position.z*Math.tan(c.pitch)-m.position.x*Math.tan(c.bank)
  m.position.y=.399+clamp(offset,-.24,.22)
  m.rotation.order='YXZ'
  m.rotation.x+=c.speed*dt/.403
  m.rotation.y=m.position.z>0?.42*c.steer:0
 }
 for(let m of brakes)m.material.uniforms.paint.value.setRGB(brake?1.8:.68,brake?.15:.07,.038)
 const a=c.yaw+orbit,dx=Math.sin(a),dz=Math.cos(a)
 if(c.hood){
  camera.position.copy(p);camera.position.y+=1.83+c.pitch*1.38+c.lift
  camera.position.x+=fx*1.38;camera.position.z+=fz*1.38
  camera.rotation.set(c.pitch*.82-.085-look,a+Math.PI,0,'YXZ')
 }else{
  let dist=7.8+Math.abs(c.speed)*.058
  for(const [x,z,r,h] of hits){
   if(h!==undefined)continue
   const a=p.x-x,b=p.z-z,d=a*dx+b*dz
   if(d>3&&d<dist+r+1&&Math.abs(a*dz-b*dx)<r+.3)dist=Math.min(dist,Math.max(3.6,d-r-.4))
  }
  const angle=clamp(.346+look-c.pitch*.79,.072,1.33)
  camera.position.set(p.x-dist*dx*Math.cos(angle),p.y+1.4+dist*Math.sin(angle),p.z-dist*dz*Math.cos(angle))
  camera.position.y=Math.max(camera.position.y,height(camera.position.x,camera.position.z)+1.16)
  camera.lookAt(p.x+dx*2,car.position.y+1.56+c.pitch*2,p.z+dz*2)
 }
 return c.speed
}
