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
export const lighting=['Afternoon','Golden hour','Sunset']
export let period=1
export function timeOfDay(index){
 period=index
 sun.set(...[[-.66,.82,.36],[-.96,.39,-.16],[-.937,.121,-.326]][index]).normalize()
 last.x=Infinity
}
export function quality(mode){
 configure(mode);const high=mode==="Ultra"
 const s=high?4096:2048;shadow.setSize(s,s);uniforms.pixel.value=1/s;last.set(1e6,0,0)
}
export function draw(mode){
 // Keep precision for overlapping crowns, roofs and ridges tens of kilometres away.
 const near=mode==='fly'?3:.12
 if(camera.near!==near){camera.near=near;camera.updateProjectionMatrix()}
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
 float sunset=1.-smoothstep(.1,.385,sun.y);
 vec3 haze=mix(vec3(.571,.673,.788),vec3(1.,.754,.49),pow(mu,5.));
 haze=mix(haze,mix(vec3(.561,.484,.602),vec3(1.,.554,.293),pow(mu,3.)),sunset);
 float valley=clamp((2700.-min(p.y,cameraPosition.y))/2200.,0.,1.);

 float scatter=.13*(1.-exp(-.003*d))+.68*(1.-exp(-(.000045+.000034*valley)*d))+.19*(1.-exp(-d*.000018));
 c*=mix(vec3(1.),vec3(.81,.701,.672),sunset*.79);

 c=mix(c,haze,scatter);
 c+=vec3(1.,.66,.25)*(.12*pow(mu,10.)+.55*pow(mu,95.))*smoothstep(1.,78.,d);
 return c;
}
vec3 light(vec3 base,vec3 n,float ao,float vis){
 float diffuse=max(dot(n,sun),0.);
 vec3 fill=mix(vec3(.28,.245,.22),vec3(.66,.70,.77),n.y*.5+.5);
 float dusk=1.-smoothstep(.1,.39,sun.y);
 vec3 sunColor=mix(vec3(1.055,.846,.613),vec3(1.37,.695,.304),dusk);
 sunColor=mix(sunColor,vec3(.945,.924,.846),smoothstep(.38,.79,sun.y));
 fill=mix(fill,fill*vec3(.87,.844,1.013),dusk);
 vec3 result=base*(fill*ao+sunColor*vis*sqrt(diffuse));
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
 float dusk=1.-smoothstep(.085,.36,sun.y);
 float day=smoothstep(.4,.88,sun.y);
 vec3 horizon=mix(vec3(.844,.837,.78),vec3(.96,.721,.47),pow(m,4.));
 horizon=mix(horizon,vec3(.96,.516,.284),dusk*(.32+.57*m));
 vec3 zenith=mix(vec3(.113,.295,.529),vec3(.084,.156,.314),dusk);
 vec3 c=mix(horizon,zenith,1.-exp(-3.14*pow(f,.79)));
 c=mix(c,vec3(.067,.34,.601),day*f*.38);
 // Wind shears high ice clouds across a lower layer of sunlit cumulus.
 vec2 q=d.xz/(f+.065)*vec2(1.52,1.62)+vec2(time*.00165,0)+eye.xz*.00021+vec2(2.15,1.78);
 float turbulence=noise(q*.75);
 vec2 curl=q+vec2(noise(q*1.72),noise(q*1.64+42.))*.31;
 float detail=noise(curl*7.1)*.53+noise(curl*15.2)*.28+noise(curl*32.)*.13+noise(curl*68.)*.06;
 float body=turbulence*.35+noise(curl*1.5)*.24+noise(curl*3.1)*.17+detail*.24;
 float cloud=smoothstep(.511,.63,body);
 float volume=smoothstep(.52,.74,body);
 float rim=max(0.,body-noise((curl+sun.xz*.086)*1.5));
 vec3 low=mix(vec3(.443,.533,.638),vec3(.355,.262,.343),dusk);
 vec3 high=mix(vec3(1.,.962,.867),vec3(1.,.603,.362),dusk);
 vec3 white=mix(high,low,volume*.82+.14*(1.-detail))+high*rim*.47;
 vec2 highq=vec2(d.x*.78-d.z*.62,d.x*.62+d.z*.78)/(f+.22);
 vec2 w=highq*vec2(2.,8.)+turbulence*1.08;
 float wisps=smoothstep(.55,.77,noise(w)*.56+noise(w*2.4)*.28+noise(w*5.)*.16);
 c=mix(c,high,wisps*.16*smoothstep(.03,.24,f));
 c=mix(c,white,cloud*smoothstep(.015,.24,f)*.96);
 vec3 glow=mix(vec3(1.,.74,.41),vec3(1.,.48,.18),dusk);
 c+=glow*(.31*pow(m,9.)+.41*pow(m,97.)+.63*pow(m,1400.))*(1.-.74*volume*smoothstep(.015,.24,f));
 c=mix(c,vec3(1.,1.,.955),smoothstep(.99997,.99999,m));
 gl_FragColor=vec4(c,1.);
}
`,{},'pos=cameraPosition+position;',{side:T.BackSide,depthWrite:false})),false)
 sky.frustumCulled=false;sky.renderOrder=100
}
