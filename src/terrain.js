import {T,V,bytes,src,texture,clamp,mix,add,material} from './world.js'
export let route,heights,mask,trees,tex={},lands={}
export const pt=(x,z)=>new V(x,height(x,z),z)
function sample(arr,n,x,y){
 x=clamp(x,0,n-1.001);y=clamp(y,0,arr.length/n-1.001)
 let i=Math.floor(x)+n*Math.floor(y),u=x%1,v=y%1
 return mix(mix(arr[i],arr[i+1],u),mix(arr[i+n],arr[i+n+1],u),v)
}
export function outer(x,z,res=16){return sample(lands[res],577,(x-700)/res+288,(z-1500)/res+288)/4}
export function height(x,z){
 const edge=Math.min(x,z,1499-x,3999-z)
 if(edge<0)return outer(x,z)
 let v=sample(heights,1500,x,z)/50+1650
 return edge>42?v:mix(outer(x,z),v,edge/42)
}
export function ground(x,z){let i=(Math.round(z)*1500+Math.round(x))*4;return [mask[i]*9/255-3,mask[i+1]/255,mask[i+3]/127.5-1]}
export async function load(){
 const data=['pine_bark','forest_ground_04','rocky_trail','rock_boulder_dry']
 await Promise.all([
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
}
const hills=`
vec3 hills(vec3 p, vec3 n){
 float height=p.y+noise(p.xz*.008)*170.+noise(p.xz*.056)*80.;
 float granite=smoothstep(2890.,3550.,height)+smoothstep(.2,.63,1.-n.y);
 float d=length(p-cameraPosition);
 float v=.30*noise(p.xz*.011)+.34*noise(p.xz*.038)+.22*noise(p.xz*.11)+.14*noise(p.xz*.39);
 float crowns=noise(p.xz*.25);
 v+=.47*(crowns-.5)*(1.-smoothstep(1600.,6800.,d));
 granite+=.8*smoothstep(.18,.37,1.-n.y+.09*(noise(p.xz*.016)-.5));
 vec3 trees=mix(vec3(.083,.139,.116),vec3(.327,.363,.236),v);
 vec3 rocks=mix(vec3(.32,.32,.33),vec3(.74,.71,.64),v);
 vec3 c=mix(trees,rocks,clamp(granite,0.,1.));
 c=mix(c,vec3(.98,.98,1.),smoothstep(3740.,4140.,height)*smoothstep(.48,.88,n.y));
 float shade=smoothstep(-.12,.28,dot(n,sun));
 return light(c,n,.68+.24*shade,.94);
}`
const groundShader=`
uniform sampler2D duff,duffN,path,pathN,stone,stoneN,mask;
`+hills+`
void main(){
 if(pass>.5){gl_FragColor=vec4(1.);return;}
 float d=length(pos-cameraPosition);
 vec3 n=normalize(nor);
 vec3 c=hills(pos,n);
 if(d<450.){
 vec4 m=texture2D(mask,(pos.xz+.5)/vec2(1500.,4000.));
 vec2 q=pos.xz;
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
 slab=mix(slab,vec3(.34,.345,.215)*(.6+fleck),.55*lichen);
 float wear=1.-smoothstep(.04,.31,abs(m.r*9.-2.05));
 soil*=.95+.1*wear+.065*(fleck-.5);
 vec3 base=mix(mix(leaf,soil,gravel),slab,granite);
 base*=.72+.32*a+.24*b;
 vec3 nm=mix(mix(texture2D(duffN,uv1).rgb,texture2D(pathN,uv2).rgb,gravel),texture2D(stoneN,uv3).rgb,granite)*2.-1.;
 vec3 bumped=normalize(n+vec3(nm.x,0.,-nm.y)*.52);
 float ao=(.99-.22*m.g)*(.46+.54*smoothstep(.05,.88,m.b));
 float lit=visibility(pos+n*.055,1.-.9*m.g);
 vec3 surf=light(base,bumped,ao,lit);
 vec3 view=normalize(cameraPosition-pos);
 float glint=pow(max(0.,dot(bumped,normalize(view+sun))),36.);
 surf+=vec3(.12,.101,.071)*granite*glint*lit;
 c=mix(surf,c,smoothstep(165.,450.,d));
 }
 gl_FragColor=vec4(air(c,pos),1.);
}`
function tile(x,z,w,h,step,get,mat,cast,skip){
 let g=new T.PlaneGeometry(w,h,w/step,h/step);g.rotateX(-Math.PI/2)
 let p=g.attributes.position
 for(let i=0;i<p.count;i++){
  let a=p.getX(i)+x+w/2,b=p.getZ(i)+z+h/2
  const y=get(a,b)
  p.setXYZ(i,a,y,b)
  // Match the two triangles of the parent cell exactly before swapping tiles.
  if(step===1){
   let u=(a%5)/5,v=(b%5)/5,x0=a-u*5,z0=b-v*5
   let ne=height(x0+5,z0),sw=height(x0,z0+5)
   let coarse=u+v<1?height(x0,z0)*(1-u-v)+ne*u+sw*v:
    height(x0+5,z0+5)*(u+v-1)+ne*(1-v)+sw*(1-u)
   g.attributes.uv.setX(i,coarse-y)
  }else g.attributes.uv.setX(i,0)
 }
 if(skip){
  let idx=[],arr=g.index.array
  for(let i=0;i<arr.length;i+=3){
   const a=(p.getX(arr[i])+p.getX(arr[i+1])+p.getX(arr[i+2]))/3
   const b=(p.getZ(arr[i])+p.getZ(arr[i+1])+p.getZ(arr[i+2]))/3
   if(!skip(a,b))idx.push(arr[i],arr[i+1],arr[i+2])
  }
  g.setIndex(idx)
 }
 g.computeVertexNormals()
 return add(new T.Mesh(g,mat),cast)
}
const tiles=[]
export function terrain(){
 const mat=material(groundShader,tex,`
  float weight=smoothstep(64.,112.,distance(eye.xz,pos.xz));
  pos.y+=uv.x*weight;
 `)
 for(let x=0;x<1500;x+=100)for(let z=0;z<4000;z+=100){
  let coarse=tile(x,z,100,100,5,height,mat,false)
  tiles.push({x,z,coarse})
 }
 const far=material(hills+`void main(){gl_FragColor=vec4(air(hills(pos,normalize(nor)),pos),1.);}`)
 for(let res of [16,64,256]){
  const r=288*res
  tile(700-r,1500-r,2*r,2*r,res,(x,z)=>{
   let radius=Math.max(Math.abs(x-700),Math.abs(z-1500)), h=outer(x,z,res)
   if(res<256&&radius>r*.85)h=mix(h,outer(x,z,res*4),(radius/r-.85)/.15)
   if(res===16)h-=clamp(Math.min(x,z,1500-x,4000-z)/22,0,1)*45
   return h-((x-700)**2+(z-1500)**2)/12740000
  },far,false,(x,z)=>res===16? x>38&&x<1462&&z>38&&z<3962:Math.max(Math.abs(x-700),Math.abs(z-1500))<r/4)
 }
}
export function detail(p){
 for(let t of tiles){
  let {x,z,coarse}=t
  let near=Math.hypot(p.x-x-50,p.z-z-50)<196
  if(near&&!t.fine)t.fine=tile(x,z,100,100,1,height,coarse.material,true)
  if(t.fine)t.fine.visible=near
  coarse.visible=!near
 }
}
