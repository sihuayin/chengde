// The display bus, pedestrians and lane controllers read one deterministic clock.
// Scrubbing the film, pausing or changing speed preserves the stop sequence.
const clamp=t=>Math.max(0,Math.min(1,t))
export function streetClock(t){
 const cycle=((t%22)+22)%22,phase=(((t+7)%44)+44)%44
 const z=phase<6?698-9*phase:phase<8?644-9*(phase-6)+2.25*(phase-6)**2:phase<18?635:phase<20?635-2.25*(phase-18)**2:626-9*(phase-20)
 return {phase,z,door:clamp(Math.min(phase-8,18-phase)*1.62),occupied:phase>7.1&&phase<19.6,
  cycle,walk:cycle>=12&&cycle<21.45,signal:cycle<10?2:cycle<12?1:0,stop:cycle>=9.6}
}
export function passenger(clock,i){
 const j=i%5,entry=i<5,u=clock.phase
 const q=clamp((u-8.76-j*1.19)/(entry?2.78:3.8))
 const door=entry?630.76:636.52
 return {entry,q,visible:entry?q<.998&&u<18:u>8.76+j*1.19&&u<19+j*1.3,
  offset:entry?10.31+j*.51-q*(3.67+j*.51):6.56+q*(4.21+j*.327),
  z:door+(entry?(1-q)*(-j*.48):q*(j*.78+1.15))}
}
// Small window-shopping pauses. Distance and velocity both join continuously.
export function promenade(t,id){
 const shift=id*4.71,a=t+shift,u=((a%31)+31)%31
 const pause=u<1?u*u/2:u<4?u-.5:u<5?3.5+(u-4)*(6-u)/2:4
 return {time:t-4*Math.floor(a/31)-pause,turn:Math.max(0,Math.min(1,u,5-u))}
}
