// Sparse outer stands. Each tile reuses one buffer of crown offsets. The vertex
// shader places roots on the DEM so flight never needs to stream tree matrices.
import {T,add,material,seed} from './world.js'
import {reliefHeight,landscape} from './region.js'
import {tex} from './terrain.js'
const span=1024
const batches=[]
export function treeLine(){
 const rng=seed(172384)
 const g=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1))
 const roots=new Float32Array(2600*4)
 for(let i=0;i<roots.length;i++)roots[i]=rng()
 g.setAttribute('root',new T.InstancedBufferAttribute(roots,4))
 g.instanceCount=2600
 g.boundingSphere=new T.Sphere(new T.Vector3(512,2270,512),2400)
 const limit={value:7800}
 const mat=material(`
 void main(){
  float crown=1.-tex.y;
  float branch=.77+.23*sin(tex.y*37.+tex.x*4.);
  float edge=abs(tex.x-.5)*2.;
  if(edge>min(1.,crown*1.37)*branch||tex.y<.12+.14*edge)discard;
  float rim=dot(normalize(eye.zx-pos.zx)*vec2(1.,-1.),sun.xz);
  float l=.51+.56*tex.y+.36*(tex.x-.5)*rim;
  gl_FragColor=vec4(air(tint*l,pos),1.);
 }`,{reliefHeight,landscape,exposure:tex.exposure,limit},`
 vec2 xz=modelMatrix[3].xz+root.xy*1024.;
 float r=length(eye.xz-xz);
 vec2 st=((xz+vec2(24576.,61440.))/24.+.5)/vec2(4097.,4609.);
 vec4 cover=textureLod(landscape,st,0.);
 float y=dot(textureLod(reliefHeight,st,0.).rg,vec2(32640.,127.5));
 float density=smoothstep(.23,.9,cover.r)*(1.-smoothstep(2760.,3310.,y))*smoothstep(450.,1650.,y);
 float fade=smoothstep(940.,1800.,r)*(1.-smoothstep(limit*.58,limit,r));
 float growth=smoothstep(root.z,root.z+.13,density*fade);
 if(growth<=0.||cover.b>.34||cover.a>.16||any(notEqual(clamp(st,0.,1.),st))){
  pos=vec3(eye.x,eye.y-100000.,eye.z);
 }else{
  float h=(16.+27.*root.w)*growth;
  vec2 right=normalize(eye.zx-xz.yx)*vec2(1.,-1.);
  pos.xz=xz+right*position.x*(7.+root.w*8.)*growth;
  pos.y=y-6.+tex.y*h;
  vec3 shade=textureLod(exposure,st,0.).rgb;
  float shadow=sun.y<.25?shade.r:(sun.y>.6?shade.b:cover.g);
  tint=mix(vec3(.092,.123,.102),vec3(.215,.258,.147),root.w)*(.98-.45*shadow);
 }`,{side:T.DoubleSide})
 mat.vertexShader='attribute vec4 root; uniform sampler2D landscape,reliefHeight,exposure; uniform float limit;\n'+mat.vertexShader
 for(let i=0;i<240;i++){
  const m=add(new T.Mesh(g,mat),false)
  m.visible=false;batches.push(m)
 }
}
export function distantTrees(p,quality){
 const radius=quality==='Ultra'?7800:quality==='High'?6100:3900
 const geometry=batches[0].geometry
 geometry.instanceCount=quality==='Balanced'?1150:quality==='High'?2100:2600
 batches[0].material.uniforms.limit.value=radius
 const x0=Math.floor(p.x/span),z0=Math.floor(p.z/span)
 let k=0
 for(let i=x0-8;i<=x0+8;i++)for(let j=z0-8;j<=z0+8;j++){
  if(Math.hypot((i+.5)*span-p.x,(j+.5)*span-p.z)>radius+790)continue
  const mesh=batches[k++]
  mesh.position.set(i*span,0,j*span)
  mesh.visible=true
 }
 for(;k<batches.length;k++)batches[k].visible=false
}
