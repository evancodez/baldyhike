let context,master,wind,buffer,footBus,last=0,next=0
export let audible=true
export let footVolume=10

// A separate, warm low-pass mix keeps footsteps behind the wind and birds.
export function setFootVolume(value){
 footVolume=Math.max(0,Math.min(100,value))
 if(footBus)footBus.gain.setTargetAtTime(footVolume/100,context.currentTime,.04)
}
function noise(type,freq,gain,output=master){
 let source=context.createBufferSource(),filter=context.createBiquadFilter(),g=context.createGain()
 source.buffer=buffer;source.loop=true;filter.type=type;filter.frequency.value=freq;g.gain.value=gain
 source.connect(filter).connect(g).connect(output);source.start(0,Math.random()*5)
 return {source,filter,g}
}
export function sound(on=true){
 audible=on
 if(on&&!context){
  context=new AudioContext();master=context.createGain();master.connect(context.destination)
  footBus=context.createGain();footBus.gain.value=footVolume/100
  const soft=context.createBiquadFilter();soft.type='lowpass';soft.frequency.value=980;soft.Q.value=.45
  footBus.connect(soft).connect(master)
  buffer=context.createBuffer(2,context.sampleRate*6,context.sampleRate)
  for(let i=0;i<2;i++){
   const data=buffer.getChannelData(i)
   for(let j=0;j<data.length;j++)data[j]=2*Math.random()-1
  }
  wind=noise('lowpass',490,.16);noise('highpass',4500,.005)
 }
 if(context){if(on)context.resume();master.gain.setTargetAtTime(on?.56:0,context.currentTime,.14)}
}
function step(now,rock){
 const weight=.78+Math.random()*.27
 for(let i=0;i<2;i++){
  const freq=(i?(rock?760:510):145)*(.9+Math.random()*.2)
  const {source,g}=noise('bandpass',freq,0,footBus)
  const start=now+i*.042
  g.gain.setValueAtTime(0,start)
  g.gain.linearRampToValueAtTime((i?.042:.32)*weight,start+.035)
  g.gain.exponentialRampToValueAtTime(.00001,start+.26);source.stop(start+.28)
 }
}
export function ambience(t,speed,rock){
 if(!context||!audible)return
 wind.filter.frequency.value=350+130*Math.sin(t*.44)+85*Math.sin(t*.75)
 let now=context.currentTime
 if(speed>.4&&t>last){
  last=t+Math.max(.255,.87/speed)
  if(footVolume)step(now,rock)
 }
 if(t>next){
  next=t+8+Math.random()*21
  let f=1830+Math.random()*1650
  for(let i=0;i<4;i++){
   let t0=now+i*.2,s=context.createOscillator(),g=context.createGain()
   s.frequency.setValueAtTime(f*(i%2?.9:1),t0);s.frequency.exponentialRampToValueAtTime(f*(i%2?1.32:.76),t0+.13)
   g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(.014,t0+.04);g.gain.linearRampToValueAtTime(0,t0+.14)
   s.connect(g).connect(master);s.start(t0);s.stop(t0+.15)
  }
 }
}

let engine,level,road,river
export function motor(mode,speed,p){
 if(!context)return
 if(!engine){
  engine=context.createOscillator();engine.type='triangle'
  level=context.createGain();level.gain.value=0
  engine.connect(level).connect(master);engine.start()
  road=noise('lowpass',420,0);river=noise('bandpass',900,0);river.filter.Q.value=.38
 }
 if(p&&mode==='walk'&&p.x>14000&&p.x<17700&&p.z>9500&&p.z<10750){
  const d=Math.hypot(p.x-16969,p.z-9944)
  river.g.gain.setTargetAtTime(.018+.18/(1+(d/94)**2),context.currentTime,.3)
 }else if(river.g.gain.value>.00001)river.g.gain.setTargetAtTime(0,context.currentTime,.2)
 const v=Math.abs(speed),t=context.currentTime,air=mode==='fly',active=air||mode==='drive'
 engine.frequency.setTargetAtTime(air?54+v*.26:36+v*1.35+Math.min(10,v)*3,t,.16)
 level.gain.setTargetAtTime(active?(air?.029:.021):0,t,.12)
 road.g.gain.setTargetAtTime(active?Math.min(.204,v*.004):0,t,.14)
}
