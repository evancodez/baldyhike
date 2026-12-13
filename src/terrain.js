import {tokopah,landscape,readAtlas,regionalHeight,prepare,nearestLine,contour,ink,origin,paintRoutes,biome} from './region.js'
import {scene} from './world.js'
import {T,V,bytes,src,texture,clamp,mix,add,material} from './world.js'
export let route,heights,mask,trees,tex={},lands={}
export const pt=(x,z)=>new V(x,height(x,z),z)
function talus(x,z){
 return clamp((x-16440)/510,0,1)*clamp((17900-x)/400,0,1)*clamp((z-9270)/500,0,1)*clamp((10980-z)/500,0,1)
}
function sample(arr,n,x,y){
 x=clamp(x,0,n-1.001);y=clamp(y,0,arr.length/n-1.001)
 let i=Math.floor(x)+n*Math.floor(y),u=x%1,v=y%1
 return mix(mix(arr[i],arr[i+1],u),mix(arr[i+n],arr[i+n+1],u),v)
}
export function outer(x,z){
 const r=Math.max(Math.abs(x-700),Math.abs(z-1500))
 const h=regionalHeight(x,z)
 if(r<3550)return sample(lands[16],577,(x-700)/16+288,(z-1500)/16+288)/4
 if(r<4500)return mix(sample(lands[16],577,(x-700)/16+288,(z-1500)/16+288)/4,h,(r-3550)/950)
 const edge=Math.min(x+24576,73728-x,z+61440,49152-z)
 if(edge>0)return h
 return mix(h,sample(lands[256],577,(x-700)/256+288,(z-1500)/256+288)/4,clamp(-edge/2000,0,1))
}
export function height(x,z){return contour(x,z,base(x,z))}
function base(x,z){
 const valley=Math.min(x-14000,z-9000,17899-x,11099-z)
 if(valley>0){
  const y=sample(tokopah,3900,x-14000,z-9000)*.1
  return valley>66?y:mix(outer(x,z),y,valley/66)
 }
 const edge=Math.min(x,z,1499-x,3999-z)
 if(edge<0)return outer(x,z)
 let v=sample(heights,1500,x,z)/50+1650
 return edge>42?v:mix(outer(x,z),v,edge/42)
}
export function ground(x,z){
 const q=nearestLine(x,z),gap=q?q.gap:20
 if(x<0||x>1499||z<0||z>3999){
  const y=base(x,z),rock=clamp((y-2830)/460+Math.abs(base(x+4,z)-y)*.2,0,1)
  return [gap,biome(x,z)===2?.02:.43,Math.max(rock,talus(x,z))]
 }
 let i=(Math.round(z)*1500+Math.round(x))*4;return [Math.min(gap,mask[i]*9/255-3),mask[i+1]/255,mask[i+3]/127.5-1]}
export async function load(){
 const data=['pine_bark','forest_ground_04','rocky_trail','rock_boulder_dry']
 await Promise.all([readAtlas(),
  ...data.flatMap((n,i)=>['Diffuse','nor_gl'].map(async(k,j)=>tex[['bark','duff','path','stone'][i]+(j?'N':'')]=await texture(n+'_'+k+'.jpg'))),
  ...[16,64,256].map(async n=>lands[n]=new Int16Array(await bytes('land'+n+'.bin'))),
  bytes('height.bin').then(b=>heights=new Uint16Array(b)),bytes('trees.bin').then(b=>trees=new Uint16Array(b)),
  fetch(src('route.json')).then(r=>r.json()).then(r=>route=r),
  texture('surface.png').then(t=>{
   tex.mask=t;t.flipY=false;t.wrapS=t.wrapT=T.ClampToEdgeWrapping
   let c=document.createElement('canvas');c.width=1500;c.height=4000
   let g=c.getContext('2d');g.drawImage(t.image,0,0);mask=g.getImageData(0,0,c.width,c.height).data
  })
 ])
 prepare(base)
}
const hills=`
uniform sampler2D landscape;
vec4 land(vec3 p){
 return texture2D(landscape,((p.xz+vec2(24576.,61440.))/24.+.5)/vec2(4097.,4609.));
}
vec3 hills(vec3 p, vec3 n){
 vec4 zone=land(p);
 float height=p.y+noise(p.xz*.008)*170.+noise(p.xz*.056)*80.;
 float granite=smoothstep(2890.,3550.,height)+smoothstep(.2,.63,1.-n.y);
 float d=length(p-cameraPosition);
 float v=.30*noise(p.xz*.011)+.34*noise(p.xz*.038)+.22*noise(p.xz*.11)+.14*noise(p.xz*.39);
 float crowns=noise(p.xz*.25);
 v+=.47*(crowns-.5)*(1.-smoothstep(1600.,6800.,d));
 granite+=.8*smoothstep(.18,.37,1.-n.y+.09*(noise(p.xz*.016)-.5));
 vec3 trees=mix(vec3(.083,.139,.116),vec3(.327,.363,.236),v);
 vec3 rocks=mix(vec3(.32,.32,.33),vec3(.74,.71,.64),v);
 float valley=smoothstep(16440.,16950.,p.x)*(1.-smoothstep(17500.,17900.,p.x))*smoothstep(9270.,9770.,p.z)*(1.-smoothstep(10480.,10980.,p.z));
 granite=max(granite,valley);
 float ridges=noise(p.xz*.023+p.y*.065);
 rocks*=.78+.36*ridges+.13*noise(p.xz*.31);
 float canopy=smoothstep(.095,.85,zone.r+.17*(v-.5));
 vec3 openLand=mix(rocks,vec3(.52,.462,.276)*(.74+.55*v),smoothstep(.074,.31,zone.r)*(1.-valley));
 vec3 c=mix(openLand,trees,canopy*(1.-clamp(granite,0.,1.)));
 c=mix(c,vec3(.32,.305,.276),zone.a);
 c=mix(c,vec3(.064,.265,.297)+vec3(.16,.23,.27)*v,smoothstep(.09,.71,zone.b));
 c=mix(c,vec3(.98,.98,1.),smoothstep(3740.,4140.,height)*smoothstep(.48,.88,n.y));
 float shade=smoothstep(-.12,.28,dot(n,sun));
 return light(c,n,.68+.24*shade,.94-.87*zone.g);
}`
const groundShader=`
uniform vec2 origin;
uniform sampler2D ink,duff,duffN,path,pathN,stone,stoneN,mask;
`+hills+`
void main(){
 if(pass>.5){gl_FragColor=vec4(1.);return;}
 float d=length(pos-cameraPosition);
 vec3 n=normalize(nor);
 vec3 c=hills(pos,n);
 if(d<450.){
 vec4 m=texture2D(mask,(pos.xz+.5)/vec2(1500.,4000.));
 vec2 q=pos.xz;
 vec4 zone=land(pos);
 if(min(min(q.x,q.y),min(1499.-q.x,3999.-q.y))<0.){
  float rock=clamp((pos.y-2780.)/560.+(1.-n.y)*2.4,0.,1.);
  float valley=smoothstep(16440.,16950.,q.x)*(1.-smoothstep(17500.,17900.,q.x))*smoothstep(9270.,9770.,q.y)*(1.-smoothstep(10480.,10980.,q.y));
  rock=max(max(rock,valley),1.-smoothstep(.035,.31,zone.r));
  m=vec4(1.,zone.r*.57,1.,rock*.5+.5);
 }
 vec3 roads=texture2D(ink,(q-origin)/512.+.5).rgb*(1.-smoothstep(126.,154.,d));

 float a=noise(q*.37)*.54+noise(q*2.)*.28+noise(q*9.)*.18;
 float b=noise(q*.098);
 float gravel=1.-smoothstep(-.45,.59,m.r*9.-3.+(a-.5)*1.7);
 float granite=smoothstep(.16,.8,m.a*2.-1.+(a-.5)*1.2+(b-.5)*.5);
 vec2 uv1=q*.34+vec2(.09*a,.08*b),uv2=q*.255+.05*b;
 vec2 uv3=(q+vec2(.29,.47)*pos.y)*.145;
 vec3 leaf=texture2D(duff,uv1).rgb*vec3(1.04,.953,.86);
 leaf*=mix(vec3(.7,.77,.52),vec3(1.14,1.08,1.02),smoothstep(.22,.58,b+m.g*.19));
 vec3 soil=texture2D(path,uv2).rgb*vec3(1.08,1.01,.93);
 vec3 slab=texture2D(stone,uv3).rgb*vec3(.91,.92,.96);
 // Granite exfoliation seams follow the hillside and break up the surface at two scales.
 float layer=dot(pos,normalize(vec3(.23,1.,-.35)))+.44*noise(q*.81)+.09*noise(q*4.8);
 float seam=abs(fract(layer*.36+.19*b)-.5);
 float fissure=(1.-smoothstep(.001,.014+fwidth(seam),seam))*smoothstep(.26,.55,b);
 float fleck=noise(q*36.);
 float lichen=smoothstep(.56,.69,a*.4+noise(q*1.2)*.37+fleck*.23)*smoothstep(.34,.69,b);
 vec3 patina=texture2D(stone,vec2(-q.y,q.x)*.51).rgb;
 slab=mix(slab,slab*(.63+.58*patina),.8);
 slab*=1.-.58*fissure;
 vec3 high=texture2D(stone,(q+pos.y*vec2(.4,.28))*.035).rgb;
 slab=mix(slab,slab*vec3(.88,.97,1.06)*(.62+.91*high),.86);
 float streak=noise(vec2(q.x+q.y*.7,pos.y*.09)*1.1);
 slab*=.79+.33*streak;

 slab=mix(slab,vec3(.34,.345,.215)*(.6+fleck),.55*lichen);
 float wear=1.-smoothstep(.04,.31,abs(m.r*9.-2.05));
 soil*=.95+.1*wear+.065*(fleck-.5);
 leaf=mix(leaf,leaf*vec3(.84,1.24,.71),smoothstep(.18,.42,zone.r)*(1.-smoothstep(.45,.72,zone.r)));
 vec3 base=mix(mix(leaf,soil,gravel),slab,granite);
 base=mix(base,soil,roads.r*(1.-roads.g)*(.93-.31*granite));

 base*=.72+.32*a+.24*b;
 vec3 nm=mix(mix(texture2D(duffN,uv1).rgb,texture2D(pathN,uv2).rgb,gravel),texture2D(stoneN,uv3).rgb,granite)*2.-1.;
 vec3 bumped=normalize(n+vec3(nm.x,0.,-nm.y)*.52);
 float ao=(.99-.22*m.g)*(.46+.54*smoothstep(.05,.88,m.b));
 float lit=visibility(pos+n*.055,1.-.9*m.g)*(1.-zone.g*.92);
 vec3 surf=light(base,bumped,ao,lit);
 vec3 view=normalize(cameraPosition-pos);
 float glint=pow(max(0.,dot(bumped,normalize(view+sun))),36.);
 surf+=vec3(.12,.101,.071)*granite*glint*lit;
 vec3 pavement=vec3(.255,.264,.266)*(.71+.32*a+.19*b+.13*fleck);
 pavement*=.91+.23*texture2D(stone,q*1.19).r;
 pavement=mix(pavement,vec3(.94,.74,.31),roads.r);
 pavement=mix(pavement,vec3(.9,.88,.83),roads.b);
 surf=mix(surf,light(pavement,n,.94,lit),roads.g);
 float wave=noise(q*vec2(2.,7.)+time*.67);
 float water=max(roads.b*(1.-roads.g),smoothstep(.73,.89,zone.b)*(1.-roads.g));
 if(q.x>14000.&&q.x<17899.&&q.y>9000.&&q.y<11100.)water=roads.b*(1.-roads.g);
 if(q.x>1010.&&q.x<1220.&&q.y>90.&&q.y<350.)water=0.;
 float sparkle=pow(max(0.,dot(normalize(view+sun),normalize(vec3((wave-.5)*.42,1.,(a-.5)*.44)))),65.);
 vec3 lake=mix(vec3(.056,.218,.221),vec3(.37,.55,.622),.27*wave+.6*pow(1.-abs(view.y),4.));
 surf=mix(surf,lake*(.71+.29*lit)+sparkle*vec3(.86,.69,.43),water);
 surf=mix(surf,vec3(.245,.24,.229),zone.a*smoothstep(127.,152.,d));
 c=mix(surf,c,smoothstep(165.,450.,d));
 }
 gl_FragColor=vec4(air(c,pos),1.);
}`
// Adaptive terrain patches. Each level converges on its parent's triangle surface.
const cache=new Map(),N=32
let mat,far,stamp=0
function tile(x,z,step){
 const span=N*step
 const g=new T.PlaneGeometry(span,span,N,N);g.rotateX(-Math.PI/2)
 const p=g.attributes.position,uv=g.attributes.uv
 for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){
  const a=x+i*step,b=z+j*step
  const y=step<=4?height(a,b):base(a,b)
  p.setXYZ(j*(N+1)+i,a,y,b)
 }
 for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){
  const k=j*(N+1)+i
  const v=(j%2)*(N+1)-(i%2)
  let coarse=.5*(p.getY(k-v)+p.getY(k+v))
  if(step===4){
   const a=x+(i-i%2)*step,b=z+(j+j%2)*step
   coarse=(base(a,b)+base(x+(i+i%2)*step,z+(j-j%2)*step))*.5
  }
  uv.setXY(k,coarse-p.getY(k),step)
 }
 g.computeVertexNormals()
 return add(new T.Mesh(g,step<=8?mat:far),step<=4)
}
export function terrain(){
 const morph=`float weight=smoothstep(58.,96.,length(eye-pos)/uv.y);pos.y+=uv.x*weight;`
 mat=material(groundShader,{...tex,landscape,ink,origin},morph)
 far=material(hills+`void main(){gl_FragColor=vec4(air(hills(pos,normalize(nor)),pos),1.);}`,{landscape},morph)
}
function select(x,z,step,p,alt){
 const width=N*step
 let dx=Math.max(0,x-p.x,p.x-x-width),dz=Math.max(0,z-p.z,p.z-z-width)
 if(step>1&&Math.hypot(dx,dz,alt)<step*58){
  const half=width/2
  for(let i=0;i<2;i++)for(let j=0;j<2;j++)select(x+i*half,z+j*half,step/2,p,alt)
  return
 }
 const id=x+'_'+z+'_'+step
 let t=cache.get(id)
 if(!t){t=tile(x,z,step);cache.set(id,t)}
 t.visible=true;t.userData.stamp=stamp
}
export function detail(p){
 stamp++
 const alt=Math.max(0,p.y-height(p.x,p.z))
 if(alt<550)paintRoutes(p.x,p.z)
 for(let i=-4;i<5;i++)for(let j=-5;j<5;j++){
  const x=i*32768,z=j*32768
  if(Math.hypot(x+16384-p.x,z+16384-p.z)<106000)select(x,z,1024,p,alt)
 }
 for(const [id,t] of cache){
  if(t.userData.stamp===stamp)continue
  t.visible=false
  if(stamp-t.userData.stamp>12){scene.remove(t);t.geometry.dispose();cache.delete(id)}
 }
}
