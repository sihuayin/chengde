import {sunPosition,breeze} from '../src/environment/solar.js'
import assert from 'node:assert/strict'
for(let i=0;i<4;i++){
 const sun=h=>sunPosition(h,i)
 assert(sun(8).x>0&&sun(17).x<0&&sun(12).z>0&&sun(0).light===2)
 for(let k=0;k<96;k++){
  const {x,y,z,light}=sun(k/4)
  assert(Math.abs(Math.hypot(x,y,z)-1)<1e-10&&light>=0&&light<=2)
  assert(breeze(k,0)>0&&breeze(k,1)>breeze(k,0))
 }
}
assert(Math.abs(sunPosition(12,1).altitude-72.46)<.3)
assert(Math.abs(sunPosition(12,3).altitude-25.58)<.3)
console.log('384 seasonal samples verified, east/west, noon altitude and nocturnal light')
