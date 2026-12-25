import {bankMasonry,bridgeFlag,dressedFoundation,paintedBracket,stoneCoping} from '../core/surfaceKinds.js'

export const bridgeBays=26,bridgeStart=-156,bridgeBay=3.12,bridgeAxis=-799,bridgeDrift=3.4,bridgeCurve=.235
export const bridgePoint=(i,across=0,up=0)=>[
 bridgeStart+bridgeBay*i,7.2+1.72*Math.sin(i*Math.PI/bridgeBays)+up,
 bridgeAxis-bridgeDrift*Math.sin(i*bridgeCurve)+across
]

// Opening centres (metres from midspan) and clear widths, fitted to
// the existing scenic walk. The end channels flank the two square halls.
export const bridgeSluices=[[-28.8,2.58],[-10.25,2.85],[-6.15,2.85],[-2.05,2.85],
 [2.05,2.85],[6.15,2.85],[10.25,2.85],[28.8,2.58]]

// The two approach portals stand normal to the deck. Blender and the
// walking surface use the same axes so the stone shoes stay off the path.
export const bridgeGates=[3.25,bridgeBays-3.25].map((station,index)=>{
 const [x,y,z]=bridgePoint(station)
 const angle=Math.atan(-bridgeDrift*bridgeCurve*Math.cos(station*bridgeCurve)/bridgeBay)+index*Math.PI
 return {station,x,y,z,angle,halfSpan:1.93,footWidth:.808,footDepth:.82}
})
export const bridgeFeet=bridgeGates.flatMap(({x,y,z,angle,halfSpan,footWidth,footDepth})=>{
 const c=Math.cos(angle),s=Math.sin(angle)
 return [-1,1].map(side=>({
  y,
  outline:[[-1,-1],[-1,1],[1,1],[1,-1]].map(([i,j])=>{
   const u=side*halfSpan+i*footWidth/2,d=j*footDepth/2
   return [x-s*u-c*d,z+c*u-s*d]
  })
 }))
})

// Each square pavilion has three bays on every face. The middle hall
// spans a single opening across the bridge and three bays along the lake.
export const bridgeHalls=[7.5,13,18.5].map(station=>{
 const square=station!==13
 const axes=square?[-3.19,-1.46,1.46,3.19]:[-5.45,-1.97,1.97,5.45]
 const cross=square?[-3.19,-1.72,1.72,3.19]:[-2.27,2.27]
 // Level interior floor above the cambered bridge. At either end the
 // three rises adapt to the bridge height at the foot of the stair.
 const landing=axes.at(-1)+.45,run=.36,platform=.43
 const halfStair=square?1.52:1.83
 const eave=(square?3.68:4.18)+platform
 const [x,y,z]=bridgePoint(station)
 const slope=-bridgeDrift*bridgeCurve*Math.cos(station*bridgeCurve)/bridgeBay
 const ends=[-1,1].map(side=>{
  const along=side*(landing+2*run)/Math.hypot(1,slope)
  const base=bridgePoint(station+along/bridgeBay)[1]-y+.04
  return {side,base,rise:(platform-base)/3}
 })
 return {station,square,axes,cross,eave,slope,x,y,z,landing,run,platform,halfStair,ends}
})

export function hallPoint({x,y,z,slope},u,h,v){
 const c=1/Math.hypot(1,slope)
 return [x+c*(u-slope*v),y+h,z+c*(v+slope*u)]
}

// Match the six stair flights built by shuixin_paving_blender.py.
export function bridgeWalkHeight(x,z){
 const deck=bridgePoint((x-bridgeStart)/bridgeBay)[1]+.04
 for(const hall of bridgeHalls){
  const {slope,landing,run,platform,halfStair,ends}=hall
  const c=1/Math.hypot(1,slope)
  const u=c*(x-hall.x+slope*(z-hall.z)),outside=Math.abs(u)-landing
  if(outside>2*run)continue
  const v=Math.abs(c*(z-hall.z-slope*(x-hall.x)))
  if(outside<=0&&v<=hall.cross.at(-1)+.45)return hall.y+platform
  if(outside<=0||v>halfStair+.27)continue
  const {rise}=ends[u<0?0:1]
  return hall.y+platform-rise*(outside<=run?1:2)
 }
 return deck
}

export const bridgeLanterns=bridgeHalls.map(hall=>
 hallPoint(hall,.79,hall.eave-1.485,hall.cross.at(-1)))

// The benches return across the two outer bays of each square pavilion.
export const bridgeSeats=bridgeHalls.flatMap(hall=>{
 const {axes,cross,square,y}=hall
 const a=axes.at(-1),b=cross.at(-1)
 const spans=[]
 function rail(u,v,w,d){
  const outline=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>{
   const [x,,z]=hallPoint(hall,u+i*w/2,0,v+j*d/2)
   return [x,z]
  })
  spans.push({y:y+hall.platform,outline})
 }
 for(const s of [-1,1]){
  rail(0,s*b,2*a+.36,.36)
  if(square)for(const t of [-1,1]){
   const edge=cross[2]-.18
   rail(s*a,t*(edge+b)/2,.36,b-edge)
  }
 }
 return spans
})

export const lakeTower={x:-263,z:-807,width:34,depth:20}
export const lakeTowerBays=[-13.1,-8.2,-2.72,2.72,8.2,13.1]
export const lakeTowerBase=height=>Math.max(7.7,height(lakeTower.x,lakeTower.z)+.64)

// The top is smaller than the plinth and the chamfer turns the light around the face.
export function stonePost(quad,x,y,z,width,depth,height,tint){
 const profile=[[0,.96,.22],[.09,1,.24],[.15,.76,.23],[.84,.73,.20],[.94,1,.24],[1,.86,.23]]
 const ring=([h,w,c])=>{
  const a=width*w*.5,b=depth*w*.5
  return [[-1+c,-1],[1-c,-1],[1,-1+c],[1,1-c],[1-c,1],[-1+c,1],[-1,1-c],[-1,-1+c]]
   .map(([u,v])=>[x+u*a,y+h*height,z+v*b])
 }
 let lower=ring(profile[0])
 for(const level of profile.slice(1)){
  const upper=ring(level)
  for(let k=0;k<8;k++){
   const j=(k+1)%8
   quad(lower[k],lower[j],upper[j],upper[k],tint,stoneCoping)
  }
  lower=upper
 }
 for(const k of [1,3,5])quad(lower[0],lower[k+2],lower[k+1],lower[k],tint,stoneCoping)
}

export function gardenBridge({box,line,quad,drum}){
 const stone=0xb7a991,rail=0x8d4938,paving=[0xb9ae9b,0xaa9c85,0xc5b9a2,0xb4a68f,0xbfb09a]
 for(let i=0;i<bridgeBays;i++){
  const a=bridgePoint(i),b=bridgePoint(i+1)
  line(a,b,5.12,.98,0x98886f,dressedFoundation)
  for(let row=0;row<2;row++){
   for(let track=0;track<3;track++){
    const u=i+.007+row*.5,v=u+.485
    const z=-2.39+track*1.59,o=z+1.565
    const flags=[bridgePoint(u,z,.041),bridgePoint(v,z,.041),bridgePoint(v,o,.041),bridgePoint(u,o,.041)]
    const uv=[[z,0],[z,1],[o,1],[o,0]]
    quad(...flags,paving[(i+2*track+row)%paving.length],bridgeFlag,0,0,0,0,uv)
   }
  }
  for(const side of [-1,1]){
   const edge=side*2.44
   const at=(f,h,off=0)=>bridgePoint(i+f,edge+side*off,h)
   line(at(0,.176),at(1,.176),.32,.169,stone,stoneCoping)
   line(at(0,.825),at(1,.825),.16,.132,rail,paintedBracket)
   line(at(0,.896),at(1,.896),.19,.071,0xa65b45,paintedBracket)
   for(const f of [.29,.66]){
    box(...at(f,.15),.138,.102,.154,stone,stoneCoping)
    box(...at(f,.246),.076,.484,.105,0x9e6650,paintedBracket)
   }
   const [x,y,z]=at(0,.133)
   stonePost(quad,x,y,z,.281,.288,.925,stone)
   if(i%3===0)drum(x,y+.924,z,.10,.023,.091,8,stone,stoneCoping)
   if(i%4===0){
    const [u,h,w]=at(0,0,-.66)
    drum(u,2,w,.44,.369,h-2,9,0x8d7b66,dressedFoundation)
    drum(u,h-1.05,w,.56,.52,.16,8,stone,stoneCoping)
   }
   if(i===bridgeBays-1)stonePost(quad,...at(1,.133),.281,.288,.925,stone)
  }
 }
}

export const lakeCrossings=[[-244,-960,-223,-925],[-118,-533,-176,-535],[-255,-638,-252,-695]]
export function lakeFootbridges({line,quad,box}){
 const stone=0xc3b7a1,steps=[0xab9e8a,0xc3b6a2,0xbbae98]
 for(const [x,z,u,v] of lakeCrossings){
  const dx=u-x,dz=v-z,len=Math.hypot(dx,dz),rows=Math.ceil(len/1.46)
  const at=(t,side=0,h=0)=>[x+t*dx+side*dz/len,6.8+3.37*Math.sin(t*Math.PI)+h,z+t*dz-side*dx/len]
  for(let i=0;i<rows;i++){
   const a=i/rows,b=(i+1)/rows
   line(at(a),at(b),4.30,1.16,0xad9f89,dressedFoundation)
   line(at(a,0,.012),at(b,0,.012),4.38,.112,stone,stoneCoping)
   for(const side of [-1,1]){
    const edge=side*1.99
    const t=a+.018/len,r=b-.018/len
    quad(at(t,0,.038),at(r,0,.038),at(r,edge,.038),at(t,edge,.038),steps[(i+(side+1))%3],
     bridgeFlag,0,0,0,0,[[0,0],[0,1],[edge,1],[edge,0]])
    line(at(a,edge,.161),at(b,edge,.161),.27,.152,stone,stoneCoping)
    line(at(a,edge,.96),at(b,edge,.96),.192,.14,stone,stoneCoping)
    if(i%2===0||i===rows-1)stonePost(quad,...at(a,edge,.079),.22,.24,1.04,stone)
   }
  }
  for(const t of [.025,.975]){
   const [X,Y,Z]=at(t)
   const bottom=Math.min(Y-1.13,3.12-.00265*Z-.23)
   box(X,bottom,Z,3.30,Y-.11-bottom,3.04,0x8e8271,bankMasonry)
  }
  for(const side of [-1,1])stonePost(quad,...at(1,side*1.99,.079),.22,.24,1.04,stone)
 }
}
