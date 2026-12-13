import {T,material,add,seed,clamp} from './world.js'
import {marble} from './region.js'
import {height} from './terrain.js'

// A continuous, downhill-flowing strip on the lidar channel. UV distances are metres.
export function cascades(){
 const p=[],uv=[],indices=[],color=[],spray=[],r=seed(8256)
 let d=0
 const segment=12,bed=marble.map(([x,z])=>Math.abs(x-14415)<11?2055.94:height(x,z))
 for(let i=1;i<bed.length;i++)bed[i]=Math.max(bed[i],bed[i-1])
 for(let i=0;i<marble.length;i++){
  const [x,z]=marble[i],a=Math.max(0,i-2),b=Math.min(marble.length-1,i+2)
  const dx=marble[b][0]-marble[a][0],dz=marble[b][1]-marble[a][1],l=Math.hypot(dx,dz)
  const slope=clamp((bed[b]-bed[a])/l,0,1)
  if(i)d+=Math.hypot(x-marble[i-1][0],z-marble[i-1][1],bed[i]-bed[i-1])
  const falls=x>16910&&x<17520,width=(falls?6.3:3.4)+Math.sin(d*.27)*.65+Math.sin(d*.11)*.49
  const y=bed[i]+.53
  for(let j=0;j<=segment;j++){
   const u=j/segment*2-1,w=u*width,s=x-w*dz/l,t=z+w*dx/l
   p.push(s,y+.08*Math.sin(3*u+i)+.28*slope-Math.pow(u,6)*.35,t)
   uv.push(u,d)
   color.push(slope,falls?1:0,r())
   const k=p.length/3-1
   if(i&&j)indices.push(k-1,k,k-segment-1,k-1,k-segment-1,k-segment-2)
  }
  if(falls&&slope>.22)for(let k=0;k<22;k++)spray.push(x+r()*4-2,y+.6,z+r()*7-3.5)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('color',new T.Float32BufferAttribute(color,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(indices);g.computeVertexNormals()
 add(new T.Mesh(g,material(`
 void main(){
  float rapid=clamp(tint.r*1.7+.28*tint.g,0.,1.);
  vec2 flow=vec2(tex.x*9.,tex.y+time*4.);
  float swell=noise(flow*vec2(.45,.21));
  float wave=noise(flow*vec2(2.,.67)+swell*1.7);
  float grain=noise(flow*vec2(6.,2.)+wave*2.);
  float foam=smoothstep(.51,.84,.34*swell+.39*wave+.27*grain+.23*rapid);
  if(abs(tex.x)>.86+.24*(swell-.5))discard;
  vec3 water=mix(vec3(.038,.124,.119),vec3(.38,.56,.59),.47*swell+.45*wave);
  float glint=pow(max(0.,dot(normalize(sun+normalize(cameraPosition-pos)),normalize(vec3(wave-.5,1.,swell-.5)))),44.);
  water+=vec3(.88,.71,.36)*glint;
  water=mix(water,vec3(.70,.79,.82)+.17*grain,foam);
  gl_FragColor=vec4(air(water*(.74+.26*visibility(pos+vec3(0.,.21,0.),1.)),pos),1.);
 }`,{},'pos.y+=.09*sin(tex.y*3.+time*8.+tex.x*7.);',{vertexColors:true,side:T.DoubleSide})),false)
 const mist=new T.BufferGeometry()
 mist.setAttribute('position',new T.Float32BufferAttribute(spray,3))
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:0}},
  vertexShader:`uniform float t;varying float a;
  void main(){
   float n=fract(sin(float(gl_VertexID))*1573.);
   float f=fract(t*(.38+n*.26)+n);
   vec3 p=position+vec3(-f*5.,f*(9.-5.*f),f*5.*(n-.5));
   vec4 v=modelViewMatrix*vec4(p,1.);
   gl_Position=projectionMatrix*v;gl_PointSize=clamp(1150./-v.z,1.,54.);a=.25*(1.-f);
  }`,
  fragmentShader:`varying float a;void main(){gl_FragColor=vec4(.849,.933,1.,a*(1.-smoothstep(.05,.5,length(gl_PointCoord-.5))));}`})
 const plume=add(new T.Points(mist,mat),false)
 plume.onBeforeRender=()=>mat.uniforms.t.value=performance.now()/1000
}
