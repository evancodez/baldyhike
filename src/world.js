import {render,configure} from './light.js'
import * as T from 'three'
export {T}
export const V=T.Vector3, scene=new T.Scene(),camera=new T.PerspectiveCamera(65,1,.12,98000)
export const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance',canvas:document.querySelector('#view')})
renderer.setPixelRatio(1)
export const clamp=(v,a,b)=>Math.max(a,Math.min(v,b)), mix=(a,b,t)=>a+(b-a)*t
export function seed(n){return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)}
export const src=name=>window.assets?.[name]||'./assets/'+name
export async function bytes(name){return (await fetch(src(name))).arrayBuffer()}
export async function texture(name){
 const t=await new T.TextureLoader().loadAsync(src(name))
 t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t
}
export const sun=new V(-.96,.39,-.16).normalize(), clock={value:0}
export const shadowCam=new T.OrthographicCamera(-55,55,55,-55,.2,240)
const shadow=new T.WebGLRenderTarget(2048,2048)
shadow.depthTexture=new T.DepthTexture(2048,2048,T.UnsignedIntType)
const project=new T.Matrix4(), uniforms={eye:{value:camera.position},sun:{value:sun},time:clock,lightVP:{value:project},shadowMapTex:{value:shadow.depthTexture},pass:{value:0},pixel:{value:1/2048}}
let last=new V(1e6,0,0)
export function quality(mode){
 configure(mode);const high=mode==="Ultra"
 const s=high?4096:2048;shadow.setSize(s,s);uniforms.pixel.value=1/s;last.set(1e6,0,0)
}
export function draw(mode){
 if(camera.position.distanceTo(last)>(mode==="drive"?.28:mode==="fly"?80:4)){
  last.copy(camera.position)
  const center=last.clone()
  const side=new V().crossVectors(sun,camera.up).normalize()
  const up=new V().crossVectors(side,sun)
  const unit=110/shadow.width
  for(const axis of [side,up])center.addScaledVector(axis,-(center.dot(axis)%unit))
  shadowCam.position.copy(center).addScaledVector(sun,118);shadowCam.lookAt(center);shadowCam.updateMatrixWorld()
  project.multiplyMatrices(shadowCam.projectionMatrix,shadowCam.matrixWorldInverse)
  shadowCam.layers.set(1)
  renderer.setRenderTarget(shadow);uniforms.pass.value=1;uniforms.shadowMapTex.value=null
  renderer.render(scene,shadowCam)
  renderer.setRenderTarget(null);uniforms.pass.value=0;uniforms.shadowMapTex.value=shadow.depthTexture
 }
 render(renderer,scene,camera,sun)
}
export function add(obj,cast=true){scene.add(obj);if(cast)obj.layers.enable(1);return obj}
const common=`
uniform float time,pass,pixel;
uniform vec3 sun,eye;
varying float rangeToRoot;
uniform mat4 lightVP;
varying vec3 pos,nor,tint;
varying vec2 tex;
`
const lib=`
uniform sampler2D shadowMapTex;
float hash(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
// Screen-door coverage avoids transparent sorting and keeps depth and shadow tests.
float threshold(){
 return hash(floor(gl_FragCoord.xy));
}
float visibility(vec3 p,float farLight){
 vec3 s=(lightVP*vec4(p,1.)).xyz*.5+.5;
 float edge=max(abs(s.x-.5),abs(s.y-.5));if(edge>.5)return farLight;
 float lit=0.;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
  lit+=step(s.z-.00082,texture2D(shadowMapTex,s.xy+vec2(float(i),float(j))*pixel).r);
 }
 return mix(lit/9.,farLight,smoothstep(.39,.5,edge));
}
vec3 air(vec3 c,vec3 p){
 vec3 ray=p-cameraPosition;float d=length(ray);
 float mu=max(0.,dot(normalize(ray),sun));
 vec3 haze=mix(vec3(.62,.701,.79),vec3(1.,.77,.48),pow(mu,5.));
 float scatter=.23*(1.-exp(-.003*d))+.60*(1.-exp(-.000049*d))+.18*(1.-exp(-d*.000015));
 c=mix(c,haze,scatter);
 c+=vec3(1.,.66,.25)*(.12*pow(mu,10.)+.55*pow(mu,95.))*smoothstep(1.,78.,d);
 return c;
}
vec3 light(vec3 base,vec3 n,float ao,float vis){
 float diffuse=max(dot(n,sun),0.);
 vec3 fill=mix(vec3(.28,.245,.22),vec3(.66,.70,.77),n.y*.5+.5);
 vec3 result=base*(fill*ao+vec3(1.12,.818,.49)*vis*sqrt(diffuse));
 return result/(1.+.5*max(vec3(0.),result-.82));
}
`
export function material(frag,params={},vertex='',opts={}){
 return new T.ShaderMaterial({
  uniforms:{...uniforms,...Object.fromEntries(Object.entries(params).map(([k,value])=>[k,{value}]))},
  vertexShader:common+`
  void main(){
   rangeToRoot=0.;vec4 p=vec4(position,1.);nor=normal;tex=uv;tint=vec3(1.);
   #ifdef USE_COLOR
   tint=color.rgb;
   #endif
   #ifdef USE_INSTANCING
   rangeToRoot=length(eye.xz-instanceMatrix[3].xz);
   p=instanceMatrix*p;
   mat3 axes=mat3(instanceMatrix);
   nor=axes*(nor/vec3(dot(axes[0],axes[0]),dot(axes[1],axes[1]),dot(axes[2],axes[2])));
   #endif
   #ifdef USE_INSTANCING_COLOR
   tint*=instanceColor;
   #endif
   pos=(modelMatrix*p).xyz;nor=normalize(mat3(modelMatrix)*nor);
   `+vertex+`
   // Keep small vehicle surfaces stable even tens of kilometres from the origin.
   gl_Position=projectionMatrix*(viewMatrix*vec4(pos,1.));
   #ifdef LOCAL_MESH
   gl_Position=projectionMatrix*(modelViewMatrix*p);
   #endif
  }`,
  fragmentShader:common+lib+frag,...opts
 })
}
export function sky(){
 const sky=add(new T.Mesh(new T.SphereGeometry(84000,48,28),material(`
 void main(){
 vec3 d=normalize(pos-cameraPosition);
 float f=max(0.,d.y),m=clamp(dot(d,sun),0.,1.);
 vec3 horizon=mix(vec3(.95,.876,.754),vec3(1.,.765,.44),pow(m,4.));
 vec3 c=mix(horizon,vec3(.205,.451,.701),1.-exp(-3.75*pow(f,.88)));
 vec2 q=d.xz/(f+.04)*vec2(2.9,5.)+vec2(time*.002,0);
 float cloud=noise(q)*.50+noise(q*2.15)*.26+noise(q*4.7)*.135+noise(q*10.)*.07+noise(q*20.)*.035;
 c=mix(c,vec3(1.,.965,.91),smoothstep(.56,.77,cloud)*.72*smoothstep(.02,.21,f));
 c+=vec3(1.,.69,.36)*(.37*pow(m,11.)+.65*pow(m,185.)+.85*pow(m,1700.));
 c=mix(c,vec3(1.,1.,.946),smoothstep(.999971,.999985,m));
 gl_FragColor=vec4(c,1.);
 }`,{},'pos=cameraPosition+position;',{side:T.BackSide,depthWrite:false})),false)
 sky.frustumCulled=false;sky.renderOrder=100
}
