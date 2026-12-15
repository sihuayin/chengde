import {streetPose, cruiseProfile} from '../src/explore/navigate.js'
import {alignment} from '../src/traffic/avenue.js'
import * as T from 'three'
import {readFileSync} from 'node:fs'
const road=alignment(JSON.parse(readFileSync('boulevard.json','utf8')))
const cam=new T.PerspectiveCamera(72,16/9,.14,32000)
for(const dir of [1,-1]) for(const drive of [true,false]){
 let prev,angle=0,worst=0,s=0
 for(let m=0;m<=Math.ceil(road.length);m++){
  const val=streetPose(cam,road,m,drive,dir)
  if(!cam.position.toArray().every(Number.isFinite)||!Number.isFinite(val))throw Error('Invalid camera at '+m)
  let diff=prev===undefined?0:Math.abs(Math.atan2(Math.sin(val-prev),Math.cos(val-prev)))
  if(diff>angle){angle=diff;worst=m}
  prev=val
 }
 console.log('Valid at 1 m intervals, dir',dir,drive?'drive':'walk','Max yaw change',Number((angle*180/Math.PI).toFixed(2)),'degrees at',worst)
}

const limit=cruiseProfile(road)
for(let d of [1,-1]){
 let s=d>0?0:road.length,v=0,dt=1/24,time=0,peakRate=0,last,speedAtCurve
 while(s>=0&&s<=road.length&&time<2500){
  const wanted=Math.min(16.6,limit(s,d))
  v+=Math.max(-5.5*dt,Math.min(5.5*dt,wanted-v))
  const a=streetPose(cam,road,s,true,d)
  if(last!==undefined)peakRate=Math.max(peakRate,Math.abs(Math.atan2(Math.sin(a-last),Math.cos(a-last)))/dt)
  if(Math.abs(s-10437)<1)speedAtCurve=v*3.6
  last=a;s+=v*d*dt;time+=dt
 }
 console.log('Arrival',d,time.toFixed(1),'s, speed at 10437 m',speedAtCurve.toFixed(2),'km/h, peak yaw rate',Math.round(peakRate*180/Math.PI),'degrees/sec, arrival speed',(v*3.6).toFixed(2),'km/h')
 if(time>=2500||v>1.5||peakRate>0.86||speedAtCurve>27)throw Error('Check curve speed')
}
