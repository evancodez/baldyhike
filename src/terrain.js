import {overview,center,unpack,waterAt,canopy,reliefHeight,tokopah,landscape,readAtlas,regionalHeight,prepare,nearestLine,contour,ink,origin,paintRoutes,biome} from './region.js'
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
 return mix(h,sample(lands.horizon,1153,(x-24576)/256+576,(z+6144)/256+576)/4,clamp(-edge/2000,0,1))
}
// Sub-grid rock outcrops on unsurveyed slopes. Every terrain level and
// the wheel/foot contact queries sample the same world-space relief.
function brokenRock(x,z,y){
 if(y<1050||waterAt(x,z))return 0
 const scale=clamp((y-2140)/1170+.54-canopy(x,z),0,1)
 if(!scale)return 0
 const a=x*.094+z*.051,b=z*.165-x*.049
 const shelves=Math.sin(a+1.32*Math.sin(b*.51))+.53*Math.cos(b*1.91)
 const stone=Math.sin(x*.63+Math.cos(z*.31))*Math.cos(z*.79+x*.18)
 return scale*(1.36*(Math.abs(shelves)-.72)+.31*stone+.07*Math.sin(x*2.43+z*1.4))
}
export function height(x,z){return contour(x,z,base(x,z))}
function base(x,z){
 const valley=Math.min(x-14000,z-9000,17899-x,11099-z)
 if(valley>0){
  const y=sample(tokopah,3900,x-14000,z-9000)*.1
  return valley>66?y:mix(outer(x,z),y,valley/66)
 }
 const edge=Math.min(x,z,1499-x,3999-z)
 if(edge<0){
  const y=outer(x,z)
  return y+brokenRock(x,z,y)*Math.min(1,-edge/40,Math.max(0,-valley/40))
 }
 let v=sample(heights,1500,x,z)/50+1650
 return edge>42?v:mix(outer(x,z),v,edge/42)
}
export function ground(x,z){
 const q=nearestLine(x,z),gap=q?q.gap:20
 if(x<0||x>1499||z<0||z>3999){
  const y=base(x,z),rise=Math.hypot(base(x+4,z)-y,base(x,z+4)-y)
  const rock=clamp(Math.max((y-2830)/460+rise*.14,(rise-1.3)*.43),0,1)
  return [gap,biome(x,z)===2?.02:.43,Math.max(rock,talus(x,z))]
 }
 let i=(Math.round(z)*1500+Math.round(x))*4;return [Math.min(gap,mask[i]*9/255-3),mask[i+1]/255,mask[i+3]/127.5-1]}
export async function load(){
 const data=['pine_bark','forest_ground_04','rocky_trail','rock_boulder_dry']
 await Promise.all([readAtlas(),
  ...data.flatMap((n,i)=>['Diffuse','nor_gl'].map(async(k,j)=>tex[['bark','duff','path','stone'][i]+(j?'N':'')]=await texture(n+'_'+k+'.jpg'))),
  bytes('land16.bin').then(b=>lands[16]=new Int16Array(b)),
  bytes('horizon.bin').then(b=>lands.horizon=new Int16Array(b)),
  texture('exposure.jpg').then(t=>{
   t.wrapS=t.wrapT=T.ClampToEdgeWrapping;t.flipY=false;tex.exposure=t
  }),
  window.assets?.['height-delta.gz']?unpack('height-delta.gz').then(b=>{
   heights=new Uint16Array(b)
   for(let i=1;i<heights.length;i++)heights[i]+=heights[i-1]
  }):bytes('height.bin').then(b=>heights=new Uint16Array(b)),
  bytes('trees.bin').then(b=>trees=new Uint16Array(b)),
  fetch(src('route.json')).then(r=>r.json()).then(r=>route=r),
  texture('ortho.jpg').then(t=>{
   t.wrapS=t.wrapT=T.ClampToEdgeWrapping;t.flipY=false;t.anisotropy=4;tex.ortho=t
  }),
  texture('surface.png').then(t=>{
   tex.mask=t;t.flipY=false;t.wrapS=t.wrapT=T.ClampToEdgeWrapping
   let c=document.createElement('canvas');c.width=1500;c.height=4000
   let g=c.getContext('2d');g.drawImage(t.image,0,0);mask=g.getImageData(0,0,c.width,c.height).data
  })
 ])
 prepare(base)
}
const hills=`
uniform sampler2D landscape,ortho,reliefHeight,exposure,overview;
uniform vec2 center;
vec3 district(vec3 p){
 vec2 coord=(p.xz-center)/3072.;
 return texture2D(overview,coord+.5).rgb*(1.-smoothstep(.38,.49,length(coord)));
}
vec2 regionalUV(vec2 p){return ((p+vec2(24576.,61440.))/24.+.5)/vec2(4097.,4609.);}
// Intersect the reflected sightline with the elevation grid. The first
// ridge hit supplies the colour of the reflected slope and tree line.
vec3 reservoir(vec3 p,vec3 view,vec3 deep,float distanceToEye){
 vec2 q=p.xz;
 float t=time*.68;
 float w0=noise(q*vec2(.74,3.6)+t*vec2(.31,.59));
 float w1=mix(noise(q*vec2(2.4,10.8)-t*vec2(.53,.78)),.5,smoothstep(7.,36.,distanceToEye));
 float w2=noise(q.yx*vec2(2.5,.83)+t*.39);
 float smoothWater=1.-.94*smoothstep(8.,88.,distanceToEye);
 vec3 N=normalize(vec3((w2-.5)*.05*smoothWater,1.,((w0-.5)*.066+(w1-.5)*.014)*smoothWater));
 vec3 ray=reflect(-view,N);ray.y=max(.006,ray.y);
 vec3 reflection=mix(vec3(.88,.835,.705),vec3(.26,.47,.68),smoothstep(-.02,.51,ray.y));
 float range=16.;
 for(int i=0;i<32;i++){
  vec3 at=p+ray*range;
  vec2 uv=regionalUV(at.xz);
  float h=dot(textureLod(reliefHeight,uv,0.).rg,vec2(32640.,127.5));
  if(at.y<h-1.15&&textureLod(landscape,uv,0.).b<.78){
   vec3 sampleColor=textureLod(ortho,uv,1.).rgb;
   float grove=textureLod(landscape,uv,0.).r;
   reflection=mix(sampleColor*.77+vec3(.024,.066,.103),vec3(.112,.19,.177),grove*.69);
   reflection=mix(reflection,vec3(.57,.638,.69),.42*smoothstep(150.,4900.,range));
   break;
  }
  range=range*1.19+2.;
 }
 float fresnel=.11+.88*pow(1.-clamp(dot(N,view),0.,1.),3.);
 vec3 c=mix(deep,reflection,.83*fresnel)+vec3(.03,.074,.093);
 float s=max(0.,dot(ray,sun));
 c+=vec3(1.,.824,.551)*(pow(s,700.)*.68+pow(s,55.)*.17);
 return c+vec3(.033,.056,.066)*(w1-.48)*smoothWater;
}

vec4 land(vec3 p){
 return texture2D(landscape,regionalUV(p.xz));
}
float meters(vec2 uv){
 return dot(textureLod(reliefHeight,uv,0.).rg,vec2(32640.,127.5));
}
float shadowAt(vec3 sky,float evening){
 return sun.y<.25?sky.r:(sun.y>.6?sky.b:evening);
}
vec3 hills(vec3 p, vec3 n){
 vec2 uv=regionalUV(p.xz);
 float edge=min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y));
 float inside=smoothstep(.0,.01,edge);
 float range=length(p-cameraPosition);
 // Shade the full elevation grid even on the coarse triangles at the skyline.
 if(range>520.&&inside>0.){
  vec2 stepUV=vec2(.7)/vec2(4097.,4609.);
  vec3 slope=vec3(meters(uv-vec2(stepUV.x,0.))-meters(uv+vec2(stepUV.x,0.)),
                  33.6,meters(uv-vec2(0.,stepUV.y))-meters(uv+vec2(0.,stepUV.y)));
  n=normalize(mix(n,normalize(slope),inside*.89*smoothstep(520.,2850.,range)));
 }
 vec4 zone=mix(vec4(.38,0.,0.,0.),land(p),inside);
 float height=p.y+noise(p.xz*.008)*170.+noise(p.xz*.056)*80.;
 float granite=smoothstep(2890.,3550.,height)+smoothstep(.2,.63,1.-n.y);
 float d=length(p-cameraPosition);
 float v=.30*noise(p.xz*.011)+.34*noise(p.xz*.038)+.22*noise(p.xz*.11)+.14*noise(p.xz*.39);
 float fine=1.-smoothstep(320.,3600.,d);
 v=mix(.47+.18*(noise(p.xz*.008)-.5),v,fine);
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
 vec3 aerial=texture2D(ortho,uv,-.42).rgb;
 vec3 sky=texture2D(exposure,uv).rgb;

 float lum=dot(aerial,vec3(.22,.65,.13));
 vec3 balanced=mix(aerial,vec3(lum),.28)*vec3(.91,.97,1.04);
 balanced=balanced*(.7+.46*v+.13*ridges)+.034;
 c=mix(c,balanced,smoothstep(.0,.01,edge)*(.39+.45*smoothstep(200.,2000.,d)));
 // A layer of forest floor shadow and sunlit crowns bridges the last silhouettes.
 float cover=canopy*(1.-smoothstep(2780.,3350.,p.y))*(1.-smoothstep(.15,.54,1.-n.y));
 float crownsFar=noise(p.xz*.096+.32*noise(p.xz*.037));
 float crownsLight=smoothstep(.28,.77,crownsFar);
 float grain=1.-smoothstep(5600.,18000.,d);
 vec3 understory=mix(c,vec3(.13,.177,.112),.57);
 c=mix(c,understory*(.92+.64*(crownsLight-.5)*grain),cover*.92);
 vec3 layer=district(p);
 float nearLayer=1.-smoothstep(640.,1030.,length(p.xz-eye.xz));
 c=mix(c,vec3(.32,.305,.276),zone.a*(1.-nearLayer));
 c=mix(c,vec3(.261,.27,.268),layer.g*nearLayer);
 c=mix(c,vec3(.064,.265,.297)+vec3(.16,.23,.27)*v,mix(smoothstep(.09,.71,zone.b),layer.b,nearLayer*(1.-smoothstep(.71,.89,zone.b))));
 float snowline=height+216.*(ridges-.6)+130.*(v-.5)-n.z*255.;
 c=mix(c,vec3(.943,.955,.98)*(.90+.15*v),smoothstep(4060.,4340.,snowline)*smoothstep(.46,.87,n.y)*.84);
 float shade=smoothstep(-.12,.28,dot(n,sun));
 float strata=noise(vec2(p.x+p.z*.6,p.y*3.)*.026);
 float cracks=1.-smoothstep(.014,.042,abs(strata-.46));
 c*=1.-.32*cracks*smoothstep(.09,.41,1.-n.y)*fine;
 float cloud=.33*smoothstep(.54,.72,noise(p.xz*.00048+time*.0009)*.68+noise(p.xz*.0014)*.32);
 float occlusion=clamp(.99-shadowAt(sky,zone.g)*inside*.95-cloud,.035,1.);
 occlusion*=1.-layer.r*.83*nearLayer;
 float ambient=(.81+.12*shade)*(1.-.52*sky.g*inside);
 vec3 diffuse=light(c,n,ambient,occlusion);
 if(zone.b>.82&&d>160.&&d<3800.){
  vec3 lake=reservoir(p,normalize(cameraPosition-p),vec3(.04,.182,.193),d);
  diffuse=mix(diffuse,lake,smoothstep(.82,.98,zone.b)*(1.-smoothstep(2200.,3800.,d)));
 }
 return diffuse;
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
 vec3 projection=pow(abs(n),vec3(4.));
 projection/=max(.001,projection.x+projection.y+projection.z);
 vec3 slab=texture2D(stone,uv3).rgb*projection.y;
 slab+=texture2D(stone,pos.zy*.124).rgb*projection.x+texture2D(stone,pos.xy*.153).rgb*projection.z;
 slab*=vec3(.91,.94,.97);
 // Granite exfoliation seams follow the hillside and break up the surface at two scales.
 float layer=dot(pos,normalize(vec3(.23,1.,-.35)))+.44*noise(q*.81)+.09*noise(q*4.8);
 float seam=abs(fract(layer*.36+.19*b)-.5);
 float fissure=(1.-smoothstep(.001,.014+fwidth(seam),seam))*smoothstep(.26,.55,b);
 fissure*=1.-smoothstep(12.,67.,d);
 float fleck=mix(noise(q*36.),.5,smoothstep(8.,30.,d));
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
 vec3 variation=texture2D(ortho,regionalUV(q)).rgb;
 float warm=smoothstep(-.047,.063,variation.r-variation.g);
 leaf*=mix(vec3(.72,.94,.63),vec3(1.1,.953,.864),warm);
 vec3 base=mix(mix(leaf,soil,gravel),slab,granite);
 base*=.831+.21*noise(q*.048)+.18*noise(q*.127);

 float beach=length(vec2((q.x-1110.)*.032,(q.y-315.+.37*(q.x-1110.))*.119));
 base=mix(base,soil*vec3(1.37,1.28,1.15),1.-smoothstep(.58,1.16,beach+.18*(b-.5)));
 base=mix(base,soil,roads.r*(1.-roads.g)*(.93-.31*granite));

 base*=.72+.32*a+.24*b;
 vec3 nm=mix(mix(texture2D(duffN,uv1).rgb,texture2D(pathN,uv2).rgb,gravel),texture2D(stoneN,uv3).rgb,granite)*2.-1.;
 vec3 bumped=normalize(n+vec3(nm.x,0.,-nm.y)*.52);
 float ao=(.99-.22*m.g)*(.46+.54*smoothstep(.05,.88,m.b));
 float lit=visibility(pos+n*.055,1.-.9*m.g)*(1.-.93*shadowAt(texture2D(exposure,regionalUV(q)).rgb,zone.g));
  vec3 wide=district(pos);
 lit*=1.-wide.r*.83*smoothstep(42.,83.,d);
 vec3 surf=light(base,bumped,ao,lit);
 float dryCrag=smoothstep(.05,.4,1.-n.y);
 surf*=mix(vec3(1.),vec3(.76,.8,.87),dryCrag*.69);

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
 if(water>.01&&zone.b>.73&&roads.b<.1){
  lake=reservoir(pos,view,mix(vec3(.082,.29,.273),vec3(.027,.138,.161),smoothstep(.7,1.,zone.b)),d);
  sparkle=0.;
 }
 surf=mix(surf,lake*(.71+.29*lit)+sparkle*vec3(.86,.69,.43),water);
 surf=mix(surf,light(vec3(.261,.27,.268),n,.86,lit),wide.g*smoothstep(126.,154.,d));
 surf=mix(surf,vec3(.067,.214,.244),wide.b*smoothstep(126.,154.,d));
 c=mix(surf,c,smoothstep(165.,450.,d));
 }
 gl_FragColor=vec4(air(c,pos),1.);
}`
// Adaptive terrain patches. Each level converges on its parent's triangle surface.
const cache=new Map(),N=32
let mat,far,stamp=0
const lod=new T.Vector2()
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
 const morph=`float weight=smoothstep(58.,96.,length(vec3(eye.xz-pos.xz,lod.x))*lod.y/uv.y);pos.y+=uv.x*weight;`
 mat=material(groundShader,{...tex,landscape,reliefHeight,ink,origin,overview,center,lod},morph)
 far=material(hills+`void main(){gl_FragColor=vec4(air(hills(pos,normalize(nor)),pos),1.);}`,{landscape,reliefHeight,ortho:tex.ortho,exposure:tex.exposure,overview,center,lod},morph)
 for(const m of [mat,far])m.vertexShader='uniform vec2 lod;\n'+m.vertexShader
}
function select(x,z,step,p,alt){
 const width=N*step
 let dx=Math.max(0,x-p.x,p.x-x-width),dz=Math.max(0,z-p.z,p.z-z-width)
 if(step>1&&Math.hypot(dx,dz,alt)*lod.y<step*58){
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
 lod.set(Math.min(alt,1650),alt>90?.73:1)
 if(alt<550)paintRoutes(p.x,p.z)
 for(let i=-4;i<5;i++)for(let j=-5;j<5;j++){
  const x=i*32768,z=j*32768
  if(Math.hypot(x+16384-p.x,z+16384-p.z)<106000)select(x,z,1024,p,lod.x)
 }
 for(const [id,t] of cache){
  if(t.userData.stamp===stamp)continue
  t.visible=false
  if(stamp-t.userData.stamp>12){scene.remove(t);t.geometry.dispose();cache.delete(id)}
 }
}
