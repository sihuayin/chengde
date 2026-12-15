import {launch,visit} from './browser.mjs'
import fs from 'node:fs'
const [original,current]=process.argv.slice(2)
const samples={V248:[],V348:[]}
for(let i=0;i<3;i++){
 for(const key of (i%2?['V348','V248']:['V248','V348'])){
  const browser=await launch()
  try{
   const {result,errors}=await visit(browser,key==='V248'?original:current)
   if(errors.length)throw Error(errors[0])
   samples[key].push(result)
  }finally{await browser.close()}
 }
}
fs.writeFileSync('build/startup.json',JSON.stringify(samples,null,2))
const med=rows=>rows.map(r=>r.ready).sort((a,b)=>a-b)[1]
console.log('V248',med(samples.V248),'V348',med(samples.V348),'ms, reduction',(100-100*med(samples.V348)/med(samples.V248)).toFixed(1)+'%')
