import {clearCamp} from './montecito.js'
import {occupied,buildings,entry} from './sites.js'
import {paintDistrict,canopy,waterAt,nearestLine,biome,atlas} from './region.js'
import {sun,T,V,renderer,seed,add,material,clamp,mix} from './world.js'
import {trees,tex,height,outer,ground} from './terrain.js'
const TAU=2*Math.PI,R=seed(7147)
function canvas(w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h
 return c.getContext('2d')
}
function map(ctx){
 const m=new T.CanvasTexture(ctx.canvas);m.anisotropy=4;return m
}
// Draw a conifer spray from a branching rachis and paired, tapered needles.
function spray(needle){
 const c=canvas(512,512)
 c.lineCap='round'
 function twig(x,y,a,len,depth){
  const n=depth===2?22:depth?12:14
  for(let j=0;j<n;j++){
   const s=j/n,dx=Math.cos(a)*len/n,dy=Math.sin(a)*len/n
   c.strokeStyle=depth===2?'#644d36':depth?'#55572c':'#7e853f'
   c.lineWidth=depth===2?6-4*s:depth?2.9:1.65
   c.beginPath();c.moveTo(x,y);c.lineTo(x+=dx,y+=dy);c.stroke()
   a+=(R()-.5)*.14
   for(let d of [-1,1]){
    let b=a+d*(.38+R()*.79)*(1-s*.4)
    if(depth>0){
     if(R()<.11)continue
     twig(x,y,b,len*(.16+.27*R())*(1-.82*s),depth-1)
    }else{
     const l=(needle?12:6)*(R()+.7)
     c.lineWidth=1+R()*1.4
     c.strokeStyle='hsl('+(68+R()*31)+', '+(19+R()*30)+'%, '+(17+R()*30+15*s)+'%)'
     c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(b)*l,y+Math.sin(b)*l);c.stroke()
    }
   }
  }
 }
 twig(245,508,-1.548,460,2)
 return c.canvas
}
const vertex=`pos.x+=sin(time*1.17+pos.y+.31*pos.z)*tex.y*.035;`
const blend=new T.Vector2(52,82)
const coverage=`uniform vec2 transition;
 void treeCoverage(){
  if(rangeToRoot>0.&&threshold()<smoothstep(mix(transition.x,transition.y,.28),transition.y,rangeToRoot))discard;
 }`
const leafShader=coverage+`
 uniform sampler2D leaf;
 void main(){
  treeCoverage();
  vec4 mask=texture2D(leaf,tex);
  if(mask.a<.51)discard;
  if(pass>.5){gl_FragColor=vec4(1.);return;}
  vec3 n=normalize(nor);
  float l=visibility(pos,.64);
  float back=pow(max(dot(normalize(pos-cameraPosition),sun),0.),3.);
  vec3 c=mask.rgb*tint*(vec3(.49,.58,.62)+l*(.45+.69*max(dot(n,sun),0.)+.65*back)*vec3(1.1,.91,.49));
  gl_FragColor=vec4(air(c,pos),1.);
 }`
export function barkMat(log=false){
 return material(coverage+`
 uniform sampler2D bark,barkN;
 void main(){
  treeCoverage();
  if(pass>.5){gl_FragColor=vec4(1.);return;}
  vec3 n=normalize(nor);
  vec3 norm=texture2D(barkN,tex).rgb*2.-1.;
  vec3 t=normalize(cross(n,vec3(0.,1.,.004)));
  vec3 b=normalize(n+t*norm.x*.62+vec3(0.,1.,0.)*norm.y*.45);
  vec3 base=texture2D(bark,tex).rgb*vec3(1.16,1.02,.91)*tint;
  float scale=clamp((tex.y+.2)*1.4,0.,1.);
  float strand=noise(tex*vec2(44.,2.8)+norm.xy*.15);
  float crest=smoothstep(.18,.63,strand);
  float moss=smoothstep(.58,.76,noise(pos.xz*2.37+vec2(pos.y*.55))+.11*norm.x);
  base*=.71+.36*crest+.08*scale;
  base=mix(base,vec3(.258,.287,.143)*(.68+.5*crest),moss*(1.-.5*scale)*.65);
  gl_FragColor=vec4(air(light(base,b,.84,visibility(pos+n*.037,.49)),pos),1.);
 }`,{...tex,transition:log?new T.Vector2(37,60):blend},'',{vertexColors:!log,side:T.DoubleSide})
}
class Geo {
 p=[];n=[];u=[];c=[];i=[]
 vert(p,n,x,y,t){
  this.p.push(...p);this.n.push(...n);this.u.push(x,y);this.c.push(...t)
 }
 quad(a,b,c,d){this.i.push(a,b,d,b,c,d)}
 limb(a,b,r,s,segments,shade,v=0){
  const axis=b.clone().sub(a).normalize(),right=new V(0,0,1).cross(axis).normalize(),up=axis.clone().cross(right),start=this.p.length/3
  for(let i=0;i<=segments;i++){
   const k=i*TAU/segments,n=right.clone().multiplyScalar(Math.cos(k)).addScaledVector(up,Math.sin(k))
   const flute=segments>8?1+.048*Math.cos(k*5)+.036*Math.sin(k*7):1
   const t=new V(shade,shade,shade),u=i/segments*(segments>6?1.8:.4)
   this.vert(a.clone().addScaledVector(n,r*flute),n,u,v,t)
   this.vert(b.clone().addScaledVector(n,s*flute),n,u,v+a.distanceTo(b)*.35,t)
   let j=start+i*2;if(i)this.quad(j-2,j,j+1,j-1)
  }
 }
 card(root,end,width,col,angle){
  const t=end.clone().sub(root).normalize(),w=new V(t.z,0,-t.x).normalize()
  w.applyAxisAngle(t,angle).multiplyScalar(width*.5)
  const n=t.clone().cross(w).normalize();if(n.y<0)n.negate()
  n.multiplyScalar(.56).add(t).normalize()
  const i=this.p.length/3
  this.vert(root.clone().sub(w),n,0,0,col);this.vert(root.clone().add(w),n,1,0,col)
  this.vert(end.clone().add(w),n,1,1,col);this.vert(end.clone().sub(w),n,0,1,col)
  this.quad(i,i+1,i+2,i+3)
 }
 build(){
  const g=new T.BufferGeometry()
  for(let [key,data,size] of [['position',this.p,3],['uv',this.u,2],['normal',this.n,3],['color',this.c,3]])g.setAttribute(key,new T.Float32BufferAttribute(data,size))
  g.setIndex(this.i);return g
 }
}
const variants=[],stands=[],dummy=new T.Object3D(),color=new T.Color()
export const trunks=[]
function mesh(geo,mat,count,shadow=true){
 let m=add(new T.InstancedMesh(geo,mat,count),shadow)
 m.count=0;m.frustumCulled=false;return m
}
function instance(m,x,y,z,w,h,a,b){
 if(m.count>=m.instanceMatrix.count)return
 dummy.position.set(x,y,z);dummy.scale.set(w,h,w);dummy.rotation.y=a;dummy.updateMatrix()
 m.setMatrixAt(m.count,dummy.matrix);m.setColorAt(m.count++,color.setRGB(b,b,b))
}
function species(type,leaf,bark){
 const pine=type%2, g=new Geo(),l=new Geo(),h=28
 const crown=pine?.43+R()*.18:.085+R()*.19
 const spread=(pine?4.4:3.9)*(.8+R()*.42),rad=pine?.51:.411
 const pos=t=>new V(.34*t*Math.sin(4*t+type),t*h,.56*t*Math.cos(t*5+type))
 const radius=t=>rad*(1-t*.96)*(1+Math.pow(1-t,42)*.52)
 for(let i=0;i<16;i++){
  let t=i/16
  g.limb(pos(t),pos(t+1/16),radius(t),radius(t+1/16),12,1,t*h*.35)
 }
 g.limb(new V(0,-1.4,0),new V(),rad*1.86,radius(0),12,.58)
 for(let i=0;i<9;i++){
  const a=TAU*i/9
  g.limb(new V(0,.44,0),new V(1.68*Math.cos(a),-.21,1.68*Math.sin(a)),.25,.058,5,.72)
 }
 let a=R()
 for(let i=0;i<163;i++){
  a+=2.4+R()*.7
  const t=.055+i/172, s=(t-crown)/(1-crown),root=pos(t)
  const axis=new V(Math.cos(a),0,Math.sin(a))
  if(s<0){
   if(R()>.34)continue
   const tip=root.clone().addScaledVector(axis,.24+R()*1.56);tip.y+=R()*.7-.59
   g.limb(root,tip,.053,.009,4,.94)
   continue
  }
  const length=spread*Math.pow(1-s,pine?.42:.73)*(.46+R()*.69)
  const tip=root.clone().addScaledVector(axis,length);tip.y+=length*(-.37+s*.75+R()*.44)
  const mid=root.clone().lerp(tip,.57);mid.y-=length*.14
  g.limb(root,mid,length*.026,.029,4,.89)
  const shade=(.65+R()*.38)*(.81+.32*s)
  const col=new V((pine?.99:.84)*shade,(pine?.97:.94)*shade,(pine?.88:1.22)*shade)
  for(let k=0;k<4;k++){
   const start=root.clone().lerp(mid,k*.3)
   const end=tip.clone()
   end.addScaledVector(new V(-axis.z,0,axis.x),length*(k%2?-.33:.33)*R())
   end.y+=length*(R()-.45)*.65
   l.card(start,end,length*(.54+R()*.29),col,k===0?0:(R()-.5)*2.9)
  }

 }
 const foliage=material(leafShader,{leaf:map({canvas:leaf}),transition:blend},vertex,{vertexColors:true,side:T.DoubleSide})
 // Bake a cutout of the same 3D conifer so the canopy reads consistently across LODs.
 const stem=g.build(),branches=l.build(),model=new T.Scene()
 const ortho=new T.OrthographicCamera(-6,6,29,-1,1,55)
 ortho.position.set(0,0,23)
 const target=new T.WebGLRenderTarget(384,960,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
 model.add(new T.Mesh(stem,bark),new T.Mesh(branches,foliage))
 renderer.setRenderTarget(target);renderer.setClearColor(0,0);renderer.render(model,ortho)
 renderer.setRenderTarget(null);renderer.setClearColor(0,1)
 const far=material(`uniform sampler2D leaf;uniform vec2 transition;void main(){
 if(threshold()>=smoothstep(transition.x,mix(transition.x,transition.y,.72),rangeToRoot)||threshold()<smoothstep(1300.,1750.,rangeToRoot))discard;
 vec4 t=texture2D(leaf,tex);if(t.a<.38)discard;
 float side=dot(normalize(cameraPosition.xz-pos.xz).yx*vec2(1.,-1.),sun.xz);
 float value=.63+.44*tex.y+.22*noise(tex*vec2(21.,49.))+.68*(tex.x-.5)*side;
 vec3 c=t.rgb/max(t.a,.38)*tint*value*.83;
 gl_FragColor=vec4(air(c,pos),1.);
 }`,{leaf:target.texture,transition:blend},`vec2 dir=normalize(cameraPosition.zx-instanceMatrix[3].zx);
 pos.xz=instanceMatrix[3].xz+vec2(dir.x,-dir.y)*position.x*instanceMatrix[0].x;`,{side:T.DoubleSide})
 const plane=new T.PlaneGeometry(12,30);plane.translate(0,14,0)
 return {bark:mesh(stem,bark,450),leaf:mesh(branches,foliage,450),far:mesh(plane,far,22000,false),rad}
}
export function forest(){
 let sprays=[spray(false),spray(true)],bark=barkMat()
 for(let i=0;i<6;i++)variants.push(species(i,sprays[i%2],bark))
 function plant(x,z,h,y,near){
  let type=Math.floor(R()*6),w=Math.pow(h/28,.74)*(.76+R()*.47)
  stands.push({x,z,h:h/28,y:y-.15,w,a:R()*TAU,b:.75+R()*.41,type,near})
  if(near)trunks.push([x,z,w*variants[type].rad+.26])
 }
 for(let i=0;i<trees.length;i+=3){
  const x=trees[i],z=trees[i+1],h=trees[i+2]*.1
  if(!clearCamp(x,z)&&!occupied(x,z,1,true)&&!(nearestLine(x,z)?.gap<.92))plant(x,z,h,height(x,z),true)
 }
 for(const [x,z,name] of atlas.giants){
  if(nearestLine(x,z,2)?.gap<4)continue
  stands.push({x,z,h:(/Sherman|Grant/.test(name)?83:54+R()*21)/28,y:height(x,z)-.3,w:3.2,a:R()*TAU,b:.85,type:3,giant:true})
  trunks.push([x,z,3.6])
 }
}
const tiles=new Map()
export const forestHits=[]
function woodland(i,j){
 const random=seed(Math.imul(i,73856093)^Math.imul(j,19349663)^5843653),list=[]
 for(let n=0;n<320;n++){
  const x=(i+random())*192,z=(j+random())*192
  if(x>1&&x<1499&&z>1&&z<3999)continue
  const y=height(x,z)
  if(x>16550&&x<17600&&z>9500&&z<10400&&random()<clamp((x-16550)/360,0,1))continue
  if(y>3310||waterAt(x,z))continue
  const slope=Math.hypot(height(x+8,z)-y,height(x,z+8)-y)
  const density=(.07+.88*canopy(x,z))*(.92+.17*Math.sin(x*.017+z*.027)+.12*Math.cos(z*.071-x*.046))
  if(random()>density*clamp((y-600)/1000,.12,1)*clamp((3310-y)/600,0,1)*clamp((6-slope)/2,0,1))continue
  const zone=biome(x,z)
  if(zone===2||occupied(x,z,5,true)||entry(x,z)!==undefined||nearestLine(x,z)?.gap<2.3)continue
  const giant=zone===1&&random()<.29
  const h=giant?42+random()*32:(9+random()*27)*clamp((y-500)/915,.39,1)*clamp((3540-y)/800,.34,1)
  const w=giant?2.65:Math.pow(h/28,.74)*(.77+random()*.55)
  list.push({x,z,y:height(x,z)-.2,w,h:h/28,a:random()*TAU,b:.72+random()*.5,type:giant?5:Math.floor(random()*6),giant})
 }
 return list
}
export function refreshForest(p,r){
 blend.set(r*.67,r)
 for(let v of variants)v.far.count=v.bark.count=v.leaf.count=0
 forestHits.length=0
 const active=new Set(),lists=[stands]
 for(let i=Math.floor(p.x/192)-10;i<=Math.floor(p.x/192)+10;i++)for(let j=Math.floor(p.z/192)-10;j<=Math.floor(p.z/192)+10;j++){
  if(((i+.5)*192-p.x)**2+((j+.5)*192-p.z)**2>1920**2)continue
  const key=i*4096+j
  active.add(key)
  if(!tiles.has(key))tiles.set(key,woodland(i,j))
  lists.push(tiles.get(key))
 }
 for(const key of tiles.keys())if(!active.has(key))tiles.delete(key)
 paintDistrict(p,lists,sun,buildings)
 for(let list of lists)for(let t of list){
  const {x,z,w,h,a,b,y,type}=t,d=(x-p.x)**2+(z-p.z)**2
  if(d>1765**2)continue
  const v=variants[type]
  if(!t.near&&d<55**2)forestHits.push([x,z,w*v.rad*(t.giant?1.97:1)+.26])
  if(d<(r+10)**2&&v.leaf.count<450){
   instance(v.leaf,x,y,z,w,h,a,b);instance(v.bark,x,y,z,w*(t.giant?1.97:1),h,a,b)
  }
  if(d>(blend.x-10)**2)instance(v.far,x,y,z,w,h,0,b)
 }
 for(let v of variants)for(let m of [v.far,v.bark,v.leaf]){
  for(const attr of [m.instanceMatrix,m.instanceColor])if(attr&&m.count){
   attr.clearUpdateRanges();attr.addUpdateRange(0,m.count*attr.itemSize);attr.needsUpdate=true
  }
 }
}
