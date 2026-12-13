import assert from 'node:assert/strict'
import { chromium } from '@playwright/test'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--disable-dev-shm-usage']})
const page=await browser.newPage({viewport:{width:1280,height:800}})
page.on('console',msg=>console.log(msg.text().slice(0,1800)))
page.on('pageerror',err=>console.log('ERROR',err.stack))
page.on('requestfailed',req=>console.log(req.url().slice(0,100),req.failure()))
let errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',e=>{if(e.type()==='error') errors.push(e.text().slice(0,500))})
const shot=async name=>{await page.waitForTimeout(550);await page.screenshot({path:'research/'+name+'.jpg',quality:90,timeout:30000});console.log(name)}
try{
 await page.goto(process.argv[2]||'http://127.0.0.1:5173/')
 await page.waitForSelector('#start:enabled',{timeout:30000})
 await shot('title')
 await page.click('#settings')
 assert.equal(await page.inputValue('#steps'),'10')
 await page.press('#steps','Home')
 await page.click('#resume')
 await page.click('#settings')
 assert.equal(await page.inputValue('#steps'),'0')
 assert.equal(await page.textContent('#toggleSound'),'On')
 for(let i=0;i<10;i++)await page.press('#steps','ArrowRight')
 await page.selectOption('#quality','Ultra')
 await page.click('#resume')
 await page.click('#start')
 await shot('range')
 await page.keyboard.down('ArrowRight');await page.waitForTimeout(1640);await page.keyboard.up('ArrowRight');await shot('reverse')
 await page.keyboard.press('m');await shot('map')
 for(let i=1;i<6;i++){
  await page.click('#baldy')
  await page.locator('.stops button').nth(i).click()
  await shot('point'+i)
  if(i<5)await page.keyboard.press('m')
 }
 await page.keyboard.press('m')
 await page.click('#baldy')
 await page.click('#camp')
 await shot('camp-view')
 await page.keyboard.down('ArrowLeft');await page.waitForTimeout(1960);await page.keyboard.up('ArrowLeft')
 await shot('camp-back')
 if(errors.length)throw Error(errors.join('\n'))
}finally{await browser.close()}
