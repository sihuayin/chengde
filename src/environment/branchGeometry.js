// Quadratic bends retain the attachment and terminal points of each branch.
export function branchPoint(a,b,t,bend){
 const arc=4*t*(1-t)
 return a.map((v,i)=>v+(b[i]-v)*t+bend[i]*arc)
}

// Close foliage needs smaller wind steps; distant silhouettes keep the budget.
export function shoreShadowStep(distance){
 return distance<45?1/30:distance<90?1/15:.16
}

// A small, deterministic shadow sample: the planted bank trees, plus two
// nearby broadleaf trees. Roots and render forms come from existing batches.
export function selectShoreCasters(batches,willows){
 const planted=new Map(),nearby=[]
 for(const [, [roots,,models,traits]] of batches)for(let i=0;i<models.length;i++){
  const root=roots.slice(i*4,i*4+4),model=models[i]
  const entry={root,model,traits:traits.slice(i*4,i*4+4)}
  const distance=Math.min(...willows.map(([x,z])=>(root[0]-x)**2+(root[2]-z)**2))
  if(distance<.01&&[2,10,11,17,18,19,20].includes(model))planted.set(`${root[0]},${root[2]}`,entry)
  else if([0,3,8,9,12,13].includes(model)&&distance<16**2)nearby.push({...entry,distance})
 }
 nearby.sort((a,b)=>a.distance-b.distance||a.root[0]-b.root[0]||a.root[2]-b.root[2])
 const selected=willows.map(([x,z])=>planted.get(`${x},${z}`)).filter(Boolean)
 return selected.concat(nearby.slice(0,2))
}
