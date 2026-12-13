import {build} from 'esbuild'
import {readFileSync,writeFileSync,readdirSync} from 'node:fs'
const result=await build({entryPoints:['src/main.js'],bundle:true,write:false,minify:true,format:'iife',legalComments:'inline',target:'es2022'})
let assets={}
for(let file of readdirSync('public/assets')){
 let mime={bin:'application/octet-stream',jpg:'image/jpeg',png:'image/png',json:'application/json',gz:'application/octet-stream'}[file.split('.').pop()]
 if(mime)assets[file]='data:'+mime+';base64,'+readFileSync('public/assets/'+file,'base64')
}
let html=readFileSync('index.html','utf8')
 .replace('<link rel="stylesheet" href="./style.css">',()=>'<style>'+readFileSync('style.css','utf8')+'</style>')
 .replace('<script type="module" src="./src/main.js"></script>',()=>'<script>window.assets='+JSON.stringify(assets)+';</script><script>'+result.outputFiles[0].text.replaceAll('</script','<\\/script')+'</script>')
writeFileSync('Big Baldy.html',html+'\n<!-- '+readFileSync('node_modules/three/LICENSE','utf8')+' -->')
console.log('Self-contained game • '+(html.length/1048576).toFixed(1)+' MiB')
