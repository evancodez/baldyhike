import * as T from 'three'

// The original terrain shaders output display-referred colour. Keep the same
// transfer function for the final pass and meter the glow from bright pixels.
const frame=new T.WebGLRenderTarget(1,1,{samples:4,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)})
const indirect=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
const screen=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,0,1)
const uniforms={
 image:{value:frame.texture},depth:{value:frame.depthTexture},bounce:{value:indirect.texture},
 pixel:{value:new T.Vector2()},solar:{value:new T.Vector3()},scale:{value:new T.Vector2()},
 clip:{value:new T.Vector2()},high:{value:0}
}
const vertexShader=`
varying vec2 st;
void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`
const header=`
varying vec2 st;
uniform sampler2D image,depth;
uniform vec3 solar;
uniform vec2 pixel,scale,clip;
uniform float high;
float luma(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
float distanceAt(vec2 uv){return clip.x/(1.-texture2D(depth,uv).r*(1.-clip.x/clip.y));}
float jitter(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.005837))));}
vec3 positionAt(vec2 uv){return vec3((2.*uv-1.)*scale,-1.)*distanceAt(uv);}
`
function pass(source){
 return new T.ShaderMaterial({vertexShader,fragmentShader:header+source,uniforms,depthTest:false,depthWrite:false})
}
const gather=pass(`
void main(){
 vec3 P=positionAt(st);
 vec3 N=normalize(cross(dFdx(P),dFdy(P)));
 float rnd=jitter(gl_FragCoord.xy);
 float occlusion=0.;
 if(-P.z<80.){
  float radius=clamp(-P.z*.068,.42,2.18);
  float angle=rnd*6.283185;
  vec2 dir=vec2(cos(angle),sin(angle));
  int count=high>.5?16:9;
  for(int i=0;i<16;i++){
   if(i>=count)break;
   dir=mat2(-.737,.675,-.675,-.737)*dir;
   float r=(float(i)+.7)/float(count);
   vec2 offset=dir*(.055+.945*r*r)*radius/(-2.*P.z*scale);
   vec3 delta=positionAt(st+offset)-P;
   float len=length(delta);
   occlusion+=max(0.,dot(delta,N)/(len+.001)-.115)*(1.-smoothstep(.14*radius,radius,len));
  }
  occlusion=clamp(occlusion*2.9/float(count),0.,.47)*(1.-smoothstep(42.,80.,-P.z));
 }
 vec3 glow=vec3(0.);
 for(int i=0;i<10;i++){
  float a=float(i)*2.4+rnd*.64;
  vec3 c=texture2D(image,st+vec2(sin(a),cos(a))*pixel*(2.+float(i)*2.)).rgb;
  glow+=c*smoothstep(.73,1.,luma(c))*.1;
 }
 vec2 ray=solar.xy-st;
 float front=solar.z*(1.-smoothstep(.09,.66,length(ray)));
 float shafts=0.;
 if(front>.01){
  for(int j=0;j<18;j++){
   float t=(float(j)+rnd)/18.;
   vec2 q=st+ray*t*.84;
   float openSky=smoothstep(94.,520.,distanceAt(q));
   shafts+=openSky*(1.-t*.7);
  }
 }
 glow+=vec3(1.,.735,.396)*front*shafts*.079;
 gl_FragColor=vec4(glow,1.-occlusion);
}`)
const finish=pass(`
uniform sampler2D bounce;
void main(){
 vec4 fog=texture2D(bounce,st)*.36;
 vec3 c=texture2D(image,st).rgb,avg=vec3(0.);
 for(int i=0;i<4;i++){
  vec2 dir=vec2(i<2?-1.:1.,i%2==0?-1.:1.);
  fog+=texture2D(bounce,st+dir*pixel*2.17)*.16;
  avg+=texture2D(image,st+dir*pixel).rgb*.25;
 }
 c+=clamp((c-avg)*.21,vec3(-.031),vec3(.031));
 c*=fog.a;
 float L=luma(c);
 vec3 cool=vec3(-.009,.005,.025)*(1.-smoothstep(.06,.43,L));
 c=mix(vec3(L),c,1.065);
 c=c*(1.+.19*(1.-c)*(c-.47)*2.1)+cool;
 c+=fog.rgb*(1.-c)*.21;
 vec2 corner=st-.5;
 c*=1.-.27*dot(corner,corner);
 gl_FragColor=vec4(c+(jitter(gl_FragCoord.xy)-.5)*.005,1.);
}`)
const quad=new T.Mesh(new T.PlaneGeometry(2,2),gather)
quad.frustumCulled=false;screen.add(quad)
let enabled=true
export function configure(mode){
 enabled=mode!=='Balanced'
 uniforms.high.value=mode==='Ultra'?1:0
 if(!enabled){frame.dispose();indirect.dispose()}
}
export function render(renderer,scene,camera,sun){
 if(!enabled){renderer.render(scene,camera);return}
 const {width:w,height:h}=renderer.domElement
 frame.setSize(w,h)
 indirect.setSize(Math.ceil(w/2),Math.ceil(h/2))
 uniforms.clip.value.set(camera.near,camera.far)
 uniforms.pixel.value.set(1/w,1/h)
 uniforms.scale.value.set(1/camera.projectionMatrix.elements[0],1/camera.projectionMatrix.elements[5])
 renderer.setRenderTarget(frame)
 renderer.render(scene,camera)
 const ray=uniforms.solar.value.copy(sun).transformDirection(camera.matrixWorldInverse)
 const ahead=-ray.z
 ray.applyMatrix4(camera.projectionMatrix).multiplyScalar(.5).addScalar(.5)
 ray.z=T.MathUtils.smoothstep(ahead,.52,.99)
 quad.material=gather;renderer.setRenderTarget(indirect);renderer.render(screen,eye)
 quad.material=finish;renderer.setRenderTarget(null);renderer.render(screen,eye)
}
