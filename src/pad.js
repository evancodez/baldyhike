// W3C standard gamepad layout. Stick curves are radial to preserve diagonals.
const zero={x:0,y:0,rx:0,ry:0,gas:0,reverse:0,brake:false,boost:false,crawl:false}
let previous=[],repeatAt=0,oldDirection='',activeIndex,rumbleAt=0
const $=id=>document.getElementById(id)
export let controller=false
function use(value){
 if(value===controller)return
 controller=value
 document.body.classList.toggle('controller',value)
}
window.addEventListener('keydown',()=>use(false))
window.addEventListener('mousedown',()=>use(false))
function stick(x=0,y=0){
 const d=Math.hypot(x,y)
 if(d<=.155)return [0,0]
 const scale=Math.pow(Math.min(1,(d-.155)/.845),1.37)/d
 return [x*scale,y*scale]
}
function focus(el){
 el?.focus({preventScroll:true})
 el?.scrollIntoView({block:'nearest',inline:'nearest'})
}
function menu(panel,press,direction){
 if(panel.open&&(press(1)||press(9)||press(8))){panel.querySelector('.close').click();return}
 if(!panel.open&&press(9)){$('settings').click();return}
 if(!panel.open&&press(8)){$('map').click();return}
 let el=document.activeElement
 if(panel.open&&$('sights')){
  const choices=[...$('sights').children]
  const columns=getComputedStyle($('sights')).gridTemplateColumns.split(' ').length
  const i=choices.indexOf(el)
  if(i<0||direction){
   const step=Math.abs(direction)===8?Math.sign(direction):direction*columns
   focus(choices[i<0?0:(i+step+choices.length)%choices.length])
  }else if(press(0))el.click()
  return
 }
 if(panel.open&&$('atlas')){
  const tabs=[...panel.querySelectorAll('.tabs button')]
  if(press(4)||press(5)){
   tabs[(tabs.findIndex(b=>b.ariaPressed==='true')+(press(5)?1:3))%4].click()
   focus($('results').firstElementChild)
   return
  }
  if(press(3)){$('baldy').click();return}
  if(press(2)){$('go').click();return}
  if(press(6)||press(7)){$(press(7)?'plus':'minus').click();return}
  const items=[...$('results').children]
  if(!items.length)return
  let i=items.indexOf(el)
  if(press(0)){
   if(i<0)items[0].click();else el.click()
   $('go').click();return
  }
  if(i<0||direction){
   i=Math.max(0,Math.min(items.length-1,i<0?0:i+direction))
   focus(items[i]);items[i].click()
  }
  return
 }
 const choices=(panel.open?[...panel.querySelectorAll('button:not(.close),input,select,summary'),panel.querySelector('.close')]:[...document.querySelectorAll('.actions button'),$('guide'),$('settings'),$('audio')]).filter(e=>!e.disabled&&e.getClientRects().length)
 if(!choices.length)return
 let i=choices.indexOf(el)
 if(i<0){i=0;el=choices[0];focus(el)}
 if(direction&&Math.abs(direction)===8&&el.matches('select,input[type=range]')){
  const sign=Math.sign(direction)
  if(el.tagName==='SELECT'){
   el.selectedIndex=Math.max(0,Math.min(el.options.length-1,el.selectedIndex+sign))
   el.dispatchEvent(new Event('change'))
  }else{
   el.stepUp(sign*(el.id==='steps'?5:1));el.dispatchEvent(new Event('input'))
  }
 }else if(direction)focus(choices[(i+Math.sign(direction)+choices.length)%choices.length])
 if(press(0))el.click()
}
export function rumble(){
 if(!controller||performance.now()<rumbleAt)return
 rumbleAt=performance.now()+450
 try{navigator.getGamepads()[activeIndex]?.vibrationActuator?.playEffect('dual-rumble',{duration:135,strongMagnitude:.29,weakMagnitude:.34})?.catch(()=>{})}catch{}
}
export function readPad(time,playing,mode,panel,action){
 let devices
 try{devices=navigator.getGamepads?.()}catch{return zero}
 if(!devices||document.hidden)return zero
 const pad=Array.from(devices).find(p=>p?.connected&&p.mapping==='standard')
 if(!pad){
  if(activeIndex!==undefined&&controller&&playing&&!panel.open)action('Escape')
  previous=[];activeIndex=undefined;use(false);return zero
 }
 activeIndex=pad.index
 const [x,y]=stick(...pad.axes),[rx,ry]=stick(pad.axes[2],pad.axes[3])
 const down=pad.buttons.map(b=>b.pressed||b.value>.45)
 const press=i=>down[i]&&!previous[i]
 const trigger=i=>Math.max(0,((pad.buttons[i]?.value||0)-.05)/.95)
 const gas=trigger(7),reverse=trigger(6)
 if(x||y||rx||ry||gas||reverse||down.some(Boolean))use(true)
 if(!controller)return zero
 if(panel.open||!playing){
  const dir=down[12]||y<-.37?-1:down[13]||y>.37?1:down[14]||x<-.4?-8:down[15]||x>.4?8:0
  const step=dir&&(dir!==oldDirection||time>repeatAt)
  if(step)repeatAt=time+(dir===oldDirection?135:380)
  oldDirection=dir
  menu(panel,press,step?dir:0)
 }else{
  const command=mode==='walk'&&press(1)?'KeyJ':mode==='walk'&&press(11)?'KeyP':mode==='walk'&&press(10)?'KeyZ':press(9)?'Escape':press(8)?'KeyM':press(2)?'KeyG':press(3)?'KeyV':
   press(1)&&mode!=='walk'?(mode==='drive'?'KeyG':'KeyV'):
   press(0)?(mode==='drive'?'KeyC':mode==='walk'?'KeyF':'KeyR'):
   press(12)?'KeyR':press(13)?'KeyH':press(14)?'KeyB':press(15)&&mode==='walk'?'KeyX':null
  if(command)action(command)
 }
 previous=down
 return {x,y,rx,ry,gas,reverse,brake:down[4],boost:down[5],crawl:down[10]||down[11]}
}
