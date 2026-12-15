import {streetClock,passenger,promenade} from '../src/traffic/streetClock.js'
import assert from 'node:assert/strict'
let count=0,prev=promenade(0,1)
for(let i=1;i<=8800;i++){
 const t=i/100,c=streetClock(t)
 if(c.walk)assert(c.signal===0&&c.stop)
 if(c.door>0)assert(c.occupied&&c.z===635)
 for(let j=0;j<10;j++){
  const p=passenger(c,j)
  if(p.visible&&p.q>0&&p.q<1){
   assert(c.door>.95);count++
  }
 }
 const p=promenade(t,1)
 assert(p.time>=prev.time-1e-8&&p.time-prev.time<.01001)
 prev=p
}
assert(count>5000)
console.log(count,'boarding samples synchronized over two vehicle cycles')
