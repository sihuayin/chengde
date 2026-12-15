import {launch,visit} from './browser.mjs'
import fs from 'node:fs'
const [original,current]=process.argv.slice(2)
const samples={V148:[],V248:[]}
for(let i=0;i<3;i++){
 for(const key of (i%2?['V248','V148']:['V148','V248'])){
  const browser=await launch()
  try{
   const {result,errors}=await visit(browser,key==='V148'?original:current)
   if(errors.length)throw Error(errors[0])
   samples[key].push(result)
  }finally{await browser.close()}
 }
}
fs.writeFileSync('build/startup.json',JSON.stringify(samples,null,2))
const med=rows=>rows.map(r=>r.ready).sort((a,b)=>a-b)[1]
console.log('V148',med(samples.V148),'V248',med(samples.V248),'ms, reduction',(100-100*med(samples.V248)/med(samples.V148)).toFixed(1)+'%')
