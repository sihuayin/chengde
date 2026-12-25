// Metres, fixed anchors away from the south walk, terrace and bridge landings.
// The first pair is also exported in the portable summer model.
export const lakeTrees=[
 [-235.3,-801.4,10.6,19,.51],[-234.7,-790.2,8.65,20,-.84],
 [-255.2,-834.2,11.3,19,2.37],[-246.3,-842.6,12.5,20,1.89],
 [-227.4,-863.6,10.2,19,1.7],[-234.6,-869.4,9.7,20,.28],
 [-202.1,-852.8,8.5,20,-1.63],[-199.4,-835.6,9.7,19,1.27],
 [-151.7,-852.2,13.4,19,-1.12],[-141.6,-858.1,10.4,20,.75],
 [-156.2,-814.2,9.1,20,2.89],[-222.4,-772.2,8.8,19,.2]
]
export const lakeTreeForms=new Map(lakeTrees.map(([x,z,h,model,angle])=>[x+','+z,{model,angle}]))
export const lakeTreeTint=model=>model===19?[.292,.432,.175]:[.37,.491,.211]

// Split leaders on the pagoda tree. A birch retains a higher tapering trunk
// and fine hanging tips. All branches meet at a knot on their parent.
export function lakeBroadleaf(model){
 const birch=model===20,branches=[],sprigs=[]
 let seed=9121*model
 const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const move=([x,y,z],a,r,h)=>[x+Math.cos(a)*r,y+h,z+Math.sin(a)*r]
 const stem=(a,b,r,d,trunk=false)=>branches.push({a,b,r,d,trunk})
 const join=(a,b,t)=>a.map((u,i)=>u+t*(b[i]-u))
 let last=[0,-.034,0]
 const knots=[last],steps=birch?9:5,base=birch?.018:.029
 for(let i=1;i<=steps;i++){
  const t=i/steps
  const next=[.022*Math.sin(t*6)*t,t*(birch?.94:.53),.054*t*t]
  stem(last,next,base*(1-(i-1)*.81/steps),base*(1-t*.81),true)
  knots.push(next);last=next
 }
 // Bark-visible stubs left where the lower scaffold branches died back.
 for(let k=1;k<=3;k++){
  const a=knots[k],b=move(a,k*2.39,.041+.013*k,.032)
  stem(a,b,.007,.004)
  stem(b,move(b,k*2.39+.45,.026,.008),.004,.0023)
 }
 const arms=birch?17:13
 for(let i=0;i<arms;i++){
  const t=i/(arms-1),a=i*2.4+rng()*.37
  const root=knots[Math.floor((birch?3:2)+(steps-(birch?3:2))*t)]
  // Unequal scaffold limbs and staggered leaf clumps leave windows through the crown.
  const gap=1-.35*Math.max(0,Math.cos(a*2+.73))**5
  const span=gap*(birch?.245:.315)*(1-.65*t**3)*(.72+.28*rng())
  const lift=.032*Math.sin(3*a+t*4)+(birch?.034+.076*rng():.235+.073*rng()+.044*t)
  const elbow=move(root,a+.34,span*.43,lift*.59)
  const crown=move(root,a,span,lift)
  stem(root,elbow,birch?.005:.012,.0048)
  stem(elbow,crown,.0048,.0026)
  for(let j=0;j<5;j++){
   const start=join(elbow,crown,.17+.205*j)
   const b=a+(j%2?1:-1)*(.52+rng()*.86)
   const fork=move(start,b,.045+.048*rng(),.051+.055*rng())
   stem(start,fork,.0028,.0017)
   for(let k=0;k<4;k++){
    const u=b+1.29*(k-1.5),p=join(start,fork,.4+.2*k)
    const q=move(p,u,.032+.061*rng(),(birch?-.079:.007)+rng()*.088)
    stem(p,q,.0017,.00035)
    const width=(birch?.091:.12)*(.61+.68*rng())
    for(const angle of [u,u+1.64])sprigs.push({a:p,b:q,width,turn:angle,retention:.12+.81*rng()})
   }
  }
 }
 return {branches,sprigs}
}

// Keep all leaf planes through the middle distance. Drop twigs thinner than
// a projected pixel and use a single quad in place of each folded spray.
export function middleTree(tree){
 const branches=[]
 for(const b of tree.branches){
  if(b.trunk||b.r>=.002)branches.push(b)
  else if(branches.at(-1)?.b===b.a){
   // Join the willow's fine hanging segments, preserving both endpoints.
   const prev=branches.at(-1)
   if(prev.r<.003&&prev.b[1]>prev.a[1]&&b.b[1]<b.a[1])branches.push(b)
   else branches[branches.length-1]={...prev,b:b.b,d:b.d}
  }
 }
 return {branches,sprigs:tree.sprigs}
}

// Keep the edges of the walk open. Small patches of cover are lower and
// wider under trees, with gaps between neighbouring groups.
export const understoryBeds=[
 [-258.1,-785.7,1.32],[-252.8,-784.1,1.51],[-244.2,-786.9,1.83],
 [-261.2,-779.1,1.43],[-258.9,-779.6,1.25],[-255.3,-777.8,1.75],
 [-268.6,-786.3,1.24],[-270.6,-790.3,1.29],[-249.1,-795.4,1.51],
 [-238.7,-794.3,1.59],[-240.2,-803.1,1.77],[-233.2,-798.6,1.77],
 [-263.7,-831.5,2.13],[-258.9,-835.3,2.31],[-235.4,-842.2,1.75],
 [-221.3,-773.2,2.2],[-248.6,-765.3,1.7],[-233.2,-761.4,1.64]
]

export function lakeUnderstory(clearance){
 const shrubs=[]
 for(const [i,[x,z,radius]] of understoryBeds.entries()){
  const count=4+(i*7)%5
  for(let k=0;k<count;k++){
   const a=k*2.4+.76*i,r=radius*Math.sqrt((k+.18)/count)
   const h=(1-.42*r/radius)*(.97+.27*Math.cos(a*3)+.21*Math.sin(i))
   const u=x+r*Math.cos(a),v=z+r*.67*Math.sin(a)
   if(clearance(u,v)>.6*h)shrubs.push([u,v,h])
  }
 }
 return shrubs
}
