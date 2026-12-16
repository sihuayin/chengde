import {sceneLight,sunPosition,breeze} from '../src/environment/solar.js'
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
for(let season=0;season<4;season++){
 const east=sceneLight(.95,1,season),west=sceneLight(1,0,season)
 assert(east.x>.65&&west.x<-.65&&west.y>.045&&west.y<.16)
 const day=sceneLight(0,0,season),night=sceneLight(2,0,season)
 assert(day.y>west.y&&night.y>west.y&&night.twilight===0)
 const vector=({x,y,z})=>[x,y,z]
 let prev=vector(east)
 for(let i=1;i<=120;i++){
  const a=i/120,light=sceneLight(.95+1.05*a,1-a,season)
  const v=vector(light)
  assert(Math.abs(Math.hypot(...v)-1)<1e-9)
  assert(Math.hypot(...v.map((component,j)=>component-prev[j]))<.06)
  prev=v
 }
}
console.log('Seasonal sun positions and continuous dawn, dusk and night directions verified')
