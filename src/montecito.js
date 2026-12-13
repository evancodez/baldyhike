// UTM coordinates relative to the local lidar origin. Pool and court axes
// follow OSM 314517514, 1419151017 and 1419151018. Dock follows 2022 NAIP.
export function dock(x,z){
 const a=x-1123,b=z-297
 return Math.abs(.952*a-.305*b)<1.22&&Math.abs(.305*a+.952*b)<7.5
}
// Mapped lakeside parking area, OSM way 314517512.
export const parking=[[1215.8,235.6],[1241.9,236.3],[1259.3,238.7],[1266.7,245.4],[1261.5,290.5],[1249.8,296.6],[1224,290.7],[1216.9,292.4],[1195.7,308.7],[1187,301],[1184.9,283.8],[1193,262.3],[1200.8,248.2]]
export function poolDeck(x,z){
 const a=x-1206.3,b=z-392.55
 return Math.abs(.85*a-.526*b)<10.3&&Math.abs(.526*a+.85*b)<4.77
}
export function pool(x,z){
 const a=x-1206.3,b=z-392.55
 return Math.abs(.85*a-.526*b)<8.82&&Math.abs(.526*a+.85*b)<3.06
}
export function clearCamp(x,z){
 if(z>550||x<1000||x>1300)return false
 const a=x-1064.5,b=z-422
 return Math.abs(.98*a-.2*b)<14.4&&Math.abs(.2*a+.98*b)<17||
  Math.hypot(x-1186,z-383)<9||Math.hypot(x-1206,z-393)<11||
  x>1088&&x<1129&&z>296&&z<318||x>1198&&x<1260&&z>253&&z<287
}
export function amenities(box,hit,height){
 function frame(x,y,z,a){
  const c=Math.cos(a),s=Math.sin(a)
  return (u,h,v,w,b,l,color,solid=false)=>{
   const X=x+c*u+s*v,Z=z-s*u+c*v
   box(X,y+h,Z,w,b,l,color,a)
   if(solid)hit.push([X,Z,Math.max(w,l)*.5+.2])
  }
 }
 const cream='#f5edcf',iron='#485253',wood='#875334'
 // A pair of parking aisles from the summer aerial. Vehicle occupancy is illustrative.
 for(let row=0;row<4;row++)for(let i=0;i<11;i++){
  if((i*13+row*7)%5<2)continue
  const x=1214+row*12.3-i*.31,z=247+i*3.32+row*1.23
  const car=frame(x,height(x,z),z,1.47+Math.PI*(i%2))
  const paint=[cream,'#385467','#86412e','#a4aaa8','#424441'][(row+3*i)%5]
  car(0,.61,0,1.86,.68,4.48,paint)
  car(0,1.133,-.18,1.69,.62,2.67,'#2b3a41')
  car(0,1.49,-.18,1.75,.12,2.71,paint)
  for(let side of [-1,1]){
   for(let end of [-1,1]){
    car(side*.88,.29,end*1.39,.21,.63,.66,'#252324')
    car(side*.64,.76,end*2.244,.43,.17,.049,end>0?cream:'#b33721')
   }
   car(side*.85,1.21,-.06,.065,.61,.095,paint)
  }
  for(let j=-1;j<=1;j++)hit.push([x+1.32*j,z+.13*j,1.21])
 }
 const court=frame(1064.5,2258.25,422,.2)
 court(0,-.32,0,27.8,.64,32.9,'#627960')
 for(const u of [-6.8,6.8]){
  court(u,.013,0,10.92,.026,23.82,'#526e64')
  for(const side of [-1,1]){
   for(const v of [6.4,11.86])court(u,.036,v*side,v>7?10.94:8.23,.023,.069,cream)
   for(const w of [4.12,5.45])court(u+w*side,.036,0,.068,.023,23.77,cream)
   court(u+5.98*side,.54,0,.097,1.08,.097,iron,true)
  }
  court(u,.036,0,.068,.023,12.8,cream)
  for(let i=1;i<=11;i++)court(u,i*.08,0,12,.016,.023,'#302c23')
  for(let k=-58;k<=58;k++)court(u+k*.1,.49,0,.014,.92,.018,'#302c23')
  court(u,.96,0,12,.066,.043,cream)
 }
 for(let s of [-1,1]){
  for(let i=-4;i<=4;i++)court(i*3.44,1.51,s*16.32,.072,3.02,.072,iron,true)
  court(0,3,s*16.32,27.6,.07,.07,iron)
  for(let i=1;i<=18;i++)court(0,i*.16,s*16.32,27.6,.014,.02,iron)
 }
 const deck=frame(1206.3,2256.18,392.55,.555)
 deck(0,-1.82,0,20.6,3.58,9.55,'#bdad94')
 deck(0,.01,0,17.64,.08,6.13,'#45b5c6')
 for(const s of [-1,1]){
  deck(0,.1,s*3.08,17.97,.19,.23,cream)
  deck(8.86*s,.1,0,.23,.19,6.22,cream)
  for(let i=-4;i<=4;i++)deck(i*2.49,.59,4.58*s,.094,1.2,.094,iron,true)
  for(let h of [.27,.68,1.17])deck(0,h,4.58*s,20,.058,.06,iron)
  for(const i of [1.58,2.27])deck(8.84*s,.46,i,.078,.87,.078,cream)
 }
 for(let i=-3;i<4;i++){
  deck(i*1.45,.24,3.83,.76,.12,1.41,cream)
  deck(i*1.45,.43,4.33,.76,.54,.11,'#397991')
 }
 // Low log benches around the mapped outdoor theatre.
 const x=1186,z=383
 for(const r of [1.12,4.6,6.74])for(let j=0;j<16;j++){
  if(r>2&&j%4===0)continue
  const a=j*Math.PI/8,u=x+r*Math.sin(a),v=z+r*Math.cos(a)
  box(u,height(u,v)+.19,v,.37*r,.38,.37,r>2?wood:'#756958',a)
  hit.push([u,v,r>2?.85:.43])
 }
 const pier=frame(1123,2253.05,297,.31)
 for(let i=0;i<50;i++)pier(0,-.107,i*.3-7.35,2.45,.21,.291,'#81979c')
 for(let s of [-1,1])for(let i=-7;i<=7;i+=3.5)pier(s*1.15,-.81,i,.135,1.72,.135,iron)
 // Beached boats west of the pier, with cockpits, seats and paddles.
 for(let i=0;i<7;i++){
  const u=1094+3.48*i,v=321-1.34*i
  const boat=frame(u,height(u,v)+.19,v,.18+i*.048)
  const color=['#c44529','#e8b232','#4789aa','#f5e8c9','#5aa27b'][i%5]
  boat(0,-.07,0,.83,.23,2.93,color)
  boat(0,.055,0,.62,.048,1.54,'#302c23')
  for(let s of [-1,1]){
   boat(.36*s,.078,0,.13,.18,2.9,color)
   for(let j=0;j<5;j++)boat(0,.01,s*(1.52+j*.14),.8-j*.15,.23,.17,color)
   boat(.63,-.018,.99*s,.21,.053,.49,cream)
  }
  boat(.63,0,0,.039,.04,2.12,iron)
  boat(0,.18,.49,.6,.25,.075,'#3d4645')
 }
}
