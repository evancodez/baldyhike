import {gzipSync} from 'node:zlib'
import {build} from 'esbuild'
import {readFileSync,writeFileSync,readdirSync} from 'node:fs'
const result=await build({entryPoints:['src/main.js'],bundle:true,write:false,minify:true,format:'iife',legalComments:'inline',target:'es2022'})
let assets={}
for(let file of readdirSync('public/assets')){
 if(file==='land64.bin'||file==='land256.bin')continue
 // Store adjacent elevation differences losslessly in the standalone game.
 if(file==='height.bin'){
  const data=readFileSync('public/assets/'+file)
  const grid=new Uint16Array(data.buffer,data.byteOffset,data.byteLength/2)
  for(let i=grid.length-1;i>0;i--)grid[i]-=grid[i-1]
  assets['height-delta.gz']='data:application/octet-stream;base64,'+gzipSync(data,{level:9}).toString('base64')
  continue
 }
 let mime={bin:'application/octet-stream',jpg:'image/jpeg',png:'image/png',json:'application/json',gz:'application/octet-stream'}[file.split('.').pop()]
 if(mime)assets[file]='data:'+mime+';base64,'+readFileSync('public/assets/'+file,'base64')
}
let html=readFileSync('index.html','utf8')
 .replace('<link rel="stylesheet" href="./style.css">',()=>'<style>'+readFileSync('style.css','utf8')+'</style>')
 .replace('<script type="module" src="./src/main.js"></script>',()=>'<script>window.assets='+JSON.stringify(assets)+';</script><script>'+result.outputFiles[0].text.replaceAll('</script','<\\/script')+'</script>')
writeFileSync('Big Baldy.html',html+'\n<!-- '+readFileSync('node_modules/three/LICENSE','utf8')+' -->')
console.log('Self-contained game • '+(html.length/1048576).toFixed(1)+' MiB')
