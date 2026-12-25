// A single bankside willow, in units of tree height. The waterfront is -X.
// Keep the wood continuous even when seasonal shedding removes all sprays.
export function weepingWillow(){
 let seed=9173
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const branches=[],sprigs=[]
 const stem=(a,b,r,d)=>branches.push({a,b,r,d})
 const spray=(a,b,width,turn)=>sprigs.push({a,b,width,turn,retention:.16+.77*random()})
 const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
 const radial=([x,y,z],angle,r,h)=>[x+Math.cos(angle)*r,y+h,z+Math.sin(angle)*r]
 const trunk=[[0,-.032,0],[0,.036,0],[-.023,.14,.008],[-.026,.21,.003],[-.07,.32,.013]]
 const radii=[.044,.032,.026,.024,.021]
 for(let i=1;i<trunk.length;i++)branches.push({a:trunk[i-1],b:trunk[i],r:radii[i-1],d:radii[i],trunk:true})
 for(let i=0;i<8;i++){
  const a=i*2.4
  const foot=radial(trunk[1],a,.053,-.026)
  stem(mix(trunk[1],trunk[2],.31),foot,.014,.009)
  stem(foot,radial(foot,a+.26,.071,-.023),.009,.002)
 }
 // The low lake-facing fork carries the longest trailing shoots.
 for(const [base,angle,rise,reach] of [[3,2.78,.30,.19],[4,4.57,.33,.15],
  [4,.48,.36,.22],[3,5.69,.35,.21],[4,1.64,.29,.16],[4,3.46,.48,.092],[4,.25,.55,.061]]){
  const start=trunk[base],knuckle=radial(start,angle-.29,reach*.58,rise*.42)
  const fork=radial(start,angle,reach,rise)
  stem(start,knuckle,.017,.011)
  stem(knuckle,fork,.011,.006)
  for(let i=0;i<4;i++){
   const a=angle+(i-1.5)*.58+.24*random()
   const origin=i===3?mix(knuckle,fork,.41):fork
   const end=radial(origin,a,.095+.076*random(),.06+.085*random())
   const bow=radial(mix(origin,end,.51),a+.77,.018,.029)
   stem(origin,bow,.006,.0038)
   stem(bow,end,.0038,.002)
   for(let k=0;k<6;k++){
    const az=a+(k-2.5)*.32+.22*random()
    const bud=k<2?mix(bow,end,.34+k*.34):end
    const crest=radial(bud,az,.035+.047*random(),.013+.046*random())
    const shoulder=radial(crest,az,.026+.03*random(),-.057)
    const length=Math.min(shoulder[1]-.065-random()*.075,
     .16+.28*random()+.15*Math.max(0,-Math.cos(angle)))
    const bend=radial(shoulder,az+.22+.29*Math.sin(k*1.77),.035+.023*Math.cos(3*az),-length*.41)
    const tip=radial(bend,az+.51,random()*.047-.024,-length*.59)
    // Round the change from the rising twig to the drooping shoot.
    const before=mix(bud,crest,.56),after=mix(crest,shoulder,.44)
    const high=mix(mix(before,crest,.5),mix(crest,after,.5),.5)
    stem(bud,before,.0021,.0016)
    stem(before,high,.0016,.0013)
    stem(high,after,.0013,.0011)
    stem(after,shoulder,.0011,.00097)
    stem(shoulder,bend,.00097,.00062)
    stem(bend,tip,.00062,.00022)
    const taper=.94+.18*Math.cos(az*3.8+angle)
    const w=(.066+.051*random())*taper,turn=az+k*.67
    // Split a few trailing tips into exposed lateral twigs.
    if(k===1&&i%2===0){
     const start=mix(bend,tip,.47)
     const tail=radial(start,az+1.28,.046,-.056)
     stem(start,tail,.00056,.00024)
     sprigs.push({a:start,b:tail,width:.041,turn:turn+.86,retention:.29+.17*i})
    }
    spray(before,shoulder,w*.94,turn+.84)
    spray(high,mix(shoulder,bend,.27),w,turn)
    spray(shoulder,bend,w*.94,turn+1.1)
    spray(mix(shoulder,bend,.66),mix(bend,tip,.54),w*.75,turn+2.2)
    spray(bend,tip,w*.58,turn+.29)
    if(k%2===0)spray(high,bend,w*.88,turn+2.86)
   }
  }
 }
 return {branches,sprigs}
}
