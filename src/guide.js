import {src} from './world.js'

// Observation positions in the same UTM frame as the park atlas, with local view angles.
export const sights=[
 ['Rae Lakes',43343,-11184,1.37,.01,'Alpine shore'],
 ['General Sherman',11785,13079,.69,.68,'Giant Forest'],
 ['Mount Whitney',52874,14086,1.81,-.24,'Eastern escarpment'],
 ['Tokopah Falls',16951.5,9891.8,.775,.285,'Marble Fork'],
 ['Moro Rock',10538,17260,.59,-.165,'Granite dome'],
 ['Crescent Meadow',12029,15643,-.46,-.077,'Giant Forest'],
 ['Mount Goddard',15720,-44736,-1.87,-.21,'Northern high country'],
 ['Big Baldy',274.35,2873.59,-1.32,-.135,'South ridge'],
 ['Pear Lake',19266,11096,1.68,.015,'Lakes basin'],
 ['General Grant',-7496,-5757,1.12,.73,'Grant Grove'],
 ['Mount Brewer',35808,-528,1.96,-.158,'Great Western Divide'],
 ['Montecito Sequoia',1122,294,-2.92,-.06,'Camp dock'],
 ['Giant Forest Museum',9851,14938,.762,.14,'Giant Forest'],
 ['Wuksachi Lodge',11804,10039,2.83,.06,'Wuksachi Village'],
 ['Lodgepole Visitor Center',13568,10627,1.016,.13,'Marble Fork'],
 ['Grant Grove Visitor Center',-6789,-4790,-3.01,.06,'Kings Canyon']
].map(([name,x,z,yaw,pitch,area],index)=>({name,x,z,yaw,pitch,area,index}))
const $=id=>document.getElementById(id)
const key='high-sierra.photos.v1'
let saved={}
try{saved=JSON.parse(localStorage.getItem(key))||{}}catch{}
export function viewpoint(p){
 return sights.find(({x,z})=>(x-p.x)**2+(z-p.z)**2<115**2)
}
export function guide(dialog,travel){
 const n=sights.filter(s=>saved[s.name]).length
 dialog('Field guide','<div class="guideHead"><span>'+n+' of '+sights.length+' photographed</span>Choose a view to visit. Press P nearby to add your own photo.</div><div id="sights"></div>')
 for(const s of sights){
  const item=document.createElement('button')
  item.setAttribute('aria-label',s.name)
  const img=new Image()
  img.src=saved[s.name]||src('view-'+s.index+'.jpg')
  img.alt=''
  item.append(img)
  const text=document.createElement('span')
  text.innerHTML='<small>'+s.area+'</small>'+s.name
  item.append(text)
  if(saved[s.name])item.className='collected'
  item.onclick=()=>travel(s)
  $('sights').append(item)
 }
}
export function takePhoto(canvas,p,name,show){
 const place=viewpoint(p)
 const thumb=document.createElement('canvas')
 thumb.width=520;thumb.height=320
 const ratio=Math.max(thumb.width/canvas.width,thumb.height/canvas.height)
 const w=canvas.width*ratio,h=canvas.height*ratio
 thumb.getContext('2d').drawImage(canvas,(thumb.width-w)/2,(thumb.height-h)/2,w,h)
 let note=''
 if(place){
  saved[place.name]=thumb.toDataURL('image/jpeg',.86)
  try{localStorage.setItem(key,JSON.stringify(saved));note=' · Added to field guide'}
  catch{note=' · Kept for this session'}
 }
 canvas.toBlob(blob=>{
  if(!blob)return show('Could not export this view')
  const url=URL.createObjectURL(blob),a=document.createElement('a')
  a.href=url;a.download='High Sierra - '+(place?.name||name||'Landscape')+'.jpg'
  a.click();setTimeout(()=>URL.revokeObjectURL(url),15000)
  show('Photo captured'+note,2600)
 },'image/jpeg',.96)
}
