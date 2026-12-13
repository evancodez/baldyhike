import assert from 'node:assert/strict'
import {chromium} from '@playwright/test'
import {pathToFileURL} from 'node:url'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist']})
try{
 const page=await browser.newPage({viewport:{width:1200,height:800}})
 const errors=[]
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,480))})
 page.on('pageerror',e=>errors.push(e.message))
 const game=pathToFileURL(resolve('Big Baldy.html')).href
 await page.goto(game)
 await page.click('#guide',{timeout:60000})
 assert.equal(await page.locator('#sights button').count(),16)
 await page.evaluate(()=>Promise.all([...document.querySelectorAll('#sights img')].map(i=>i.decode())))
 await page.screenshot({path:'research/guide.jpg',quality:89})
 await page.getByRole('button',{name:'Crescent Meadow'}).click()
 await page.waitForFunction(()=>document.querySelector('#place').textContent.includes('Crescent Meadow'),null,{timeout:12000})
 await page.keyboard.press('z')
 await page.waitForTimeout(770)
 await page.keyboard.press('h')
 await page.screenshot({path:'research/herd.jpg',quality:89})
 const [file]=await Promise.all([page.waitForEvent('download'),page.keyboard.press('p')])
 const jpeg=readFileSync(await file.path())
 console.log('Export',file.suggestedFilename(),jpeg.length)
 assert.equal(jpeg.readUInt16BE(0),0xffd8)
 assert.ok(jpeg.length>20000)
 await page.keyboard.press('j')
 assert.equal(await page.locator('#sights .collected').count(),1)
 await page.getByRole('button',{name:'Big Baldy',exact:true}).click()
 await page.keyboard.press('t')
 await page.keyboard.press('h')
 await page.waitForTimeout(780)
 await page.screenshot({path:'research/sunset.jpg',quality:90})
 await page.keyboard.press('t')
 await page.keyboard.press('j')
 await page.getByRole('button',{name:'Pear Lake'}).click()
 await page.keyboard.press('h')
 await page.waitForTimeout(680)
 await page.screenshot({path:'research/pear.jpg',quality:88})
 await page.reload()
 await page.click('#guide',{timeout:60000})
 assert.equal(await page.locator('#sights .collected').count(),1)
 assert.deepEqual(errors,[])
 console.log('Offline guide, photography, zoom, lighting and persistence passed')
}finally{await browser.close()}
