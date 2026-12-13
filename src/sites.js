// OSM footprints use the same UTM frame as the elevation and road layers.
// Share a spatial index between foundations, tree exclusion, wheels and feet.
import {T,add,material,clamp,seed} from './world.js'
const grid=new Map(),key=(x,z)=>Math.floor(x/64)*4096+Math.floor(z/64)
export const buildings=[],lots=[]
function distance(site,x,z){
 let inside=false,d=Infinity
 const v=site.path
 for(let i=0,j=v.length-1;i<v.length;j=i++){
  const [a,b]=v[i],[c,e]=v[j],u=c-a,w=e-b
  if((b>z)!==(e>z)&&x<a+u*(z-b)/w)inside=!inside
  const f=clamp(((x-a)*u+(z-b)*w)/(u*u+w*w||1),0,1)
  d=Math.min(d,(x-a-f*u)**2+(z-b-f*w)**2)
 }
 return inside?-Math.sqrt(d):Math.sqrt(d)
}
// Entry walks are estimated in front of the porch. Use the same bounds for
// ground paint, deck height and vegetation clearance.
export function entry(x,z,deck=false){
 const sites=grid.get(key(x,z))
 if(sites)for(const s of sites)if(s.door){
  const d=s.door,a=x-d.x,b=z-d.z,c=Math.cos(d.angle),t=Math.sin(d.angle)
  const u=Math.abs(a*c-b*t),v=a*t+b*c
  if(v>=0&&v<3.6&&u<Math.min(5.8,d.length*.43))return s.level+.189
  if(!deck&&v>=0&&v<10&&u<1.75)return s.level
 }
}
export function occupied(x,z,r=0,parking=false){
 const sites=grid.get(key(x,z))
 if(sites)for(const s of sites)if((parking||(!s.lot&&s.kind!=='roof'))&&distance(s,x,z)<r)return true
 return false
}
export function foundation(x,z,y){
 const sites=grid.get(key(x,z))
 if(sites)for(const s of sites)if(!s.lot){
  const d=distance(s,x,z)
  const edge=s.name||s.kind==='roof'?5:1
  if(d<edge+5){
   const f=clamp((edge+5-d)/5,0,1)
   y+=(s.level-y)*f*f*(3-2*f)
   if(d<=edge)return y
  }
 }
 return y
}
export function prepareSites(records,base){
 for(const [kind,name,floors,roof,path] of records){
  const xs=path.map(p=>p[0]),zs=path.map(p=>p[1])
  const l=Math.min(...xs),r=Math.max(...xs),u=Math.min(...zs),v=Math.max(...zs)
  const lot=kind==='lot',x=(l+r)/2,z=(u+v)/2
  const samples=path.map(([a,b])=>base(a,b)).sort((a,b)=>a-b)
  const s={name,path,lot,kind,x,z,level:samples[samples.length>>1],floors:+floors||(/Lodge$/.test(name)?2:1)}
  ;(lot?lots:buildings).push(s)
  for(let i=Math.floor((l-11)/64);i<=Math.floor((r+11)/64);i++)
   for(let j=Math.floor((u-11)/64);j<=Math.floor((v+11)/64);j++){
    const k=i*4096+j
    if(!grid.has(k))grid.set(k,[])
    grid.get(k).push(s)
   }
 }
}
export function paintParking(ctx,x,z,range=500){
 if(range===500){
  ctx.strokeStyle='#f00';ctx.lineWidth=2.64
  for(const {door:d} of buildings){
   if(!d||Math.abs(x-d.x)>300||Math.abs(z-d.z)>300)continue
   ctx.beginPath();ctx.moveTo(d.x,d.z);ctx.lineTo(d.x+8*Math.sin(d.angle),d.z+8*Math.cos(d.angle));ctx.stroke()
  }
 }
 ctx.fillStyle='#0e0'
 for(const lot of lots){
  if(Math.abs(lot.x-x)>range||Math.abs(lot.z-z)>range)continue
  ctx.beginPath()
  for(const [x,z] of lot.path)ctx.lineTo(x,z)
  ctx.fill()
 }
}

const wallShader=`varying float floorCount;
void main(){
 if(pass>.5){gl_FragColor=vec4(1.);return;}
 vec3 N=normalize(nor)*(gl_FrontFacing?1.:-1.);
 float d=length(pos-eye);
 vec3 c=tint;
 float shade=.92;
 if(tex.y<0.){
  vec2 q=vec2(tex.x,-tex.y);
  float seam=1.-smoothstep(.0,.036+fwidth(q.x),abs(fract(q.x*2.)-.5));
  c*=.94+.09*noise(q*vec2(21.,1.))-.26*seam*(1.-smoothstep(25.,110.,d));
 }else if(d<430.){
  // Recessed multi-pane glazing, plank siding, timber trim and a granite skirt.
  float wallY=tex.y-6.84;
  vec2 q=vec2(tex.x,wallY/3.42);
  vec2 pane=fract(q)-.5;
  vec2 a=abs(pane);
  float plank=fract(q.x*17.);
  float grain=noise(q*vec2(110.,4.))*.21+noise(q*vec2(370.,8.))*.13;
  c*=.77+grain+.16*hash(vec2(floor(q.x*17.),1.));
  c*=1.-.33*(1.-smoothstep(.02,.09,plank))*(1.-smoothstep(24.,98.,d));
  if(wallY<.56){
   vec2 block=q*vec2(6.,14.);
   block.x+=floor(block.y)*.5;
   c=vec3(.455,.426,.388)*(.78+.4*hash(floor(block)));
   if(min(fract(block.x),fract(block.y))<.055)c*=.61;
  }
  bool door=abs(tex.x-.5)<.177&&wallY<2.47&&wallY>0.;
  if(door)c=vec3(.21,.124,.073)+.04*grain;
  if((wallY<floorCount*3.42&&!door&&a.x<.253&&a.y<.264)||(door&&a.x<.135&&a.y<.175)){
   c=vec3(.67,.52,.352);
   if(a.x<(door?.12:.233)&&a.y<(door?.16:.244)&&min(a.x,a.y)>.009){
    vec3 R=reflect(normalize(pos-eye),N);
    float horizon=.08+.26*noise(R.xz*33.)+.07*noise(R.xz*177.);
    c=mix(vec3(.069,.107,.102),vec3(.29,.466,.586),smoothstep(horizon,horizon+.02,R.y));
    c+=vec3(1.,.83,.63)*pow(max(0.,dot(R,sun)),110.);
    if(sun.y<.21&&hash(floor(q))>.53)c+=vec3(.69,.32,.07);
   }
  }
  if(door&&abs(tex.x-.63)<.012&&abs(wallY-1.03)<.04)c=vec3(.99,.83,.47);
  if(fract(q.y)>.9)c*=.65;
  shade*=.74+.26*smoothstep(.0,1.2,wallY);
 }
 gl_FragColor=vec4(air(light(c,N,shade,visibility(pos+N*.046,.86)),pos),1.);
}`
// Split each mapped polygon at the ridge before lifting the two roof planes.
// Even concave multi-wing buildings retain their plan, including courtyards.
export function village(){
 const mat=material(wallShader,{},'floorCount=levels;',{vertexColors:true,side:T.DoubleSide})
 mat.vertexShader='attribute float levels;varying float floorCount;\n'+mat.vertexShader
 const chunks=new Map(),rng=seed(7891)
 for(const s of buildings){
  const k=Math.floor(s.x/400)*4096+Math.floor(s.z/400)
  if(!chunks.has(k))chunks.set(k,{points:[],coords:[],colors:[],levels:[]})
  const {points,coords,colors,levels}=chunks.get(k)
  // Discard redundant survey vertices when laying out the facade bays.
  const path=s.path.filter(([x,z],i,p)=>{
   const [a,b]=p[(i+p.length-1)%p.length],[u,v]=p[(i+1)%p.length]
   return Math.abs((x-a)*(v-b)-(z-b)*(u-a))>.12*Math.hypot(u-a,v-b)
  })
  if(path.length<3)continue
  let dx=1,dz=0,long=0
  for(let i=0;i<path.length;i++){
   const [x,z]=path[i],[a,b]=path[(i+1)%path.length],len=Math.hypot(x-a,z-b)
   if(len>long){long=len;dx=(a-x)/len;dz=(b-z)/len}
  }
  const along=([x,z])=>(x-s.x)*dx+(z-s.z)*dz
  const cross=([x,z])=>(z-s.z)*dx-(x-s.x)*dz
  const values=path.map(cross),lo=Math.min(...values),hi=Math.max(...values)
  const ridge=(a)=>cross(a)-(lo+hi)*.5
  const half=(hi-lo)*.5
  if(half<.25)continue
  const h=s.floors*3.42,rise=Math.min(5.1,half*(.33+.32*rng()))
  const top=a=>h+rise*(1-Math.abs(ridge(a))/half)
  const siding=[[.396,.252,.169],[.458,.345,.245],[.305,.224,.185],[.52,.416,.294]][Math.floor(rng()*4)]
  const roof=[[.22,.25,.217],[.267,.24,.216],[.36,.196,.144],[.188,.226,.238]][Math.floor(rng()*4)]
  function vert(a,y,u,v,color){
   points.push(a[0],s.level+y,a[1]);coords.push(u,v);colors.push(...color);levels.push(s.floors)
  }
  const triangles=T.ShapeUtils.triangulateShape(path.map(a=>new T.Vector2(...a)),[])
  const split=(a,b)=>{
   const t=ridge(a)/(ridge(a)-ridge(b))
   return [a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]
  }
  for(const ids of triangles)for(const sign of [-1,1]){
   const poly=[]
   for(let i=0;i<3;i++){
    const a=path[ids[i]],b=path[ids[(i+1)%3]]
    if(ridge(a)*sign>=0)poly.push(a)
    if(ridge(a)*ridge(b)<0)poly.push(split(a,b))
   }
   for(let i=2;i<poly.length;i++)for(const a of [poly[0],poly[i-1],poly[i]])
    vert(a,top(a),along(a),-1-Math.abs(ridge(a)),roof)
  }
  for(let i=0;i<path.length;i++){
   const a=path[i],b=path[(i+1)%path.length]
   const length=Math.hypot(b[0]-a[0],b[1]-a[1])
   if(length<.01||s.kind==='roof')continue
   const bays=1+2*Math.max(0,Math.round((length/3.55-1)*.5))
   if(s.name&&length>6){
    const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2
    let nx=(b[1]-a[1])/length,nz=(a[0]-b[0])/length
    if(distance(s,x+nx*.5,z+nz*.5)<0){nx=-nx;nz=-nz}
    const preferred={'Giant Forest Museum':[-1,-1],'Wuksachi Lodge':[-1,1],'Lodgepole Visitor Center':[-1,-.6],'Grant Grove Visitor Center':[0,1]}[s.name]
    const score=preferred?Math.min(length,22)+50*(preferred[0]*nx+preferred[1]*nz):length
    if(!s.door||score>s.door.score)s.door={x,z,angle:Math.atan2(nx,nz),score,length}
   }
   const u=q=>(Math.hypot(q[0]-a[0],q[1]-a[1])/length-.5)*bays
   function wall(a,b){
    for(const [pt,y] of [[a,-4],[b,-4],[b,top(b)],[b,top(b)],[a,top(a)],[a,-4]])
     vert(pt,y,u(pt)+.5,y+3.42*2,siding)
   }
   if(ridge(a)*ridge(b)<0){const m=split(a,b);wall(a,m);wall(m,b)}
   else wall(a,b)
  }
 }
 for(const {points,coords,colors,levels} of chunks.values()){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('levels',new T.Float32BufferAttribute(levels,1))
  g.setAttribute('uv',new T.Float32BufferAttribute(coords,2))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.computeVertexNormals()
  add(new T.Mesh(g,mat))
 }
}
