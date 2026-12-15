import {breeze} from './solar.js'
// Offline, synthesized ambience and engine harmonics. No audio is loaded or sent out.
export function soundscape(){
 let station,brakes,rain,needles,bell=0,tire,clickAt=0,ctx,master,engine,wind,water,city,enabled=false,next=0,harm=[],last=0
 const init=()=>{
  ctx=new AudioContext()
  function amp(parent){const g=ctx.createGain();g.gain.value=.0001;g.connect(parent);return g}
  master=amp(ctx.destination);engine=amp(master)
  const buf=ctx.createBuffer(1,ctx.sampleRate*5,ctx.sampleRate)
  const a=buf.getChannelData(0)
  for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
  function noise(freq,Q){
   const n=ctx.createBufferSource(),f=ctx.createBiquadFilter(),gain=amp(master)
   f.type='bandpass';f.frequency.value=freq;f.Q.value=Q
   n.buffer=buf;n.loop=true;n.connect(f);f.connect(gain);n.start()
   return gain
  }
  station=noise(228,.93);brakes=noise(1830,2)
  rain=noise(3890,.85);needles=noise(1180,1.32)
  tire=noise(960,.94);wind=noise(295,.89);water=noise(1845,.63);city=noise(107,.68)
  for(let k=1;k<5;k++){
   const o=ctx.createOscillator(),g=amp(engine)
   o.frequency.value=40*k;g.gain.value=.44/k;o.connect(g);o.start();harm.push(o)
  }
 }
 document.addEventListener('visibilitychange',()=>{
  if(!ctx||!enabled)return
  if(document.hidden)ctx.suspend()
  else ctx.resume()
 })
 function toggle(){
  if(!ctx)init()
  enabled=!enabled
  if(enabled)ctx.resume()
  master.gain.setTargetAtTime(enabled?.67:0,ctx.currentTime,.1)
  return enabled
 }
 function draw(time,p,speed,driving,light,weather,season){
  if(!enabled||document.hidden||ctx.currentTime-last<.105)return
  last=ctx.currentTime
  const set=(g,v)=>g.gain.setTargetAtTime(v,last,.22)
  const rail=Math.min(Math.hypot(p.x-1578,p.z-10785),Math.hypot(p.x-695,p.z-1755))
  const near=Math.exp(-Math.hypot(p.x+766,p.z-635)/66)
  const phase=(time+7)%44
  set(station,Math.exp(-rail/176)*(.064+.052*Math.cos(time*1.07)**6))
  set(brakes,near*.127*Math.exp(-Math.abs(phase-8)*3.8))
  const riverside=Math.exp(-Math.abs(p.x+119)/220)*Math.exp(-Math.max(0,p.y-14)/95)
  set(engine,driving?.074+speed*.003:0);set(wind,.075*breeze(time,weather))
  const trees=Math.exp(-Math.hypot(p.x+260,p.z+900)/1100)
  set(needles,.05*trees*breeze(time,weather))
  set(rain,weather>.8&&season<2.65?(weather-.8)*.48:0)
  set(tire,driving?Math.min(.22,Math.abs(speed)*(.006+.012*weather)):0)
  if(driving&&last>clickAt&&document.getElementById('cabSignal')?.textContent&&document.body.classList.contains('inCab')){
   clickAt=last+.65
   const o=ctx.createOscillator(),g=ctx.createGain()
   o.connect(g);g.connect(master);o.frequency.value=732;g.gain.value=.041;g.gain.exponentialRampToValueAtTime(.0001,last+.057);o.start();o.stop(last+.062)
  }
  set(city,.18*Math.exp(-Math.hypot(p.x+767,p.z-611)/800));set(water,riverside*(.064+.024*Math.sin(time*1.7))+.042*weather)
  harm.forEach((o,i)=>o.frequency.setTargetAtTime((34+speed*3.2+Math.sin(time*2))*(i+1),last,.095))
  const nearTemple=Math.min(Math.hypot(p.x-502,p.z+3910),Math.hypot(p.x+1008,p.z+3630),Math.hypot(p.x,p.z+1929))
  if(last>bell&&nearTemple<360){
   bell=last+14.2
   for(const [partial,amp] of [[1,.037],[2.014,.021],[2.67,.009],[4.12,.006]]){
    const o=ctx.createOscillator(),g=ctx.createGain()
    o.connect(g);g.connect(master);o.frequency.value=198*partial
    g.gain.value=.0001;g.gain.linearRampToValueAtTime(amp*(1-nearTemple/390),last+.012)
    g.gain.exponentialRampToValueAtTime(.0001,last+6.4/Math.sqrt(partial));o.start();o.stop(last+6.5)
   }
  }
  if(last>next&&light<1.6&&p.y<300){
   next=last+3+Math.random()*6
   for(let i=0;i<3;i++){
    const o=ctx.createOscillator(),g=ctx.createGain(),a=last+i*.198
    o.connect(g);g.connect(master);o.frequency.setValueAtTime(2180-i*80,a);o.frequency.exponentialRampToValueAtTime(3340-i*137,a+.086)
    g.gain.setValueAtTime(0,a);g.gain.linearRampToValueAtTime(.013,a+.024);g.gain.exponentialRampToValueAtTime(.0001,a+.15)
    o.start(a);o.stop(a+.178)
   }
  }
 }

 return {toggle,draw}
}
