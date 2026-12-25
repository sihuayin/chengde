import {lakeTower,lakeTowerBase,lakeTowerBays,stonePost} from './gardenBridge.js'
import {panel} from './nanmuHall.js'
import {beamX,beamZ,cutStone,grayBrick,historicTile,lattice,yanyuPane,nanmu,bankMasonry,dressedFoundation,paintedBracket,paintedPost,stoneCoping} from '../core/surfaceKinds.js'

// West elevation, from negative to positive local Z. The end bay hidden
// by trees in Yanyu 5/6 mirrors the visible pair. Blender reads this layout.
export const lakeWindowBays=[
 {left:-5.12,right:-3.45,count:2,tone:0x485654},
 {left:-3.45,right:0,count:6,tone:0x657370},
 {left:0,right:3.45,count:6,tone:0x576666},
 {left:3.45,right:5.12,count:2,tone:0x465554}
].map(bay=>{
 const pitch=.49,mid=(bay.left+bay.right)/2
 return {...bay,pitch,centers:Array.from({length:bay.count},(_,i)=>mid+(i-(bay.count-1)/2)*pitch)}
})

// The westernmost opening is a single recessed leaf beside the lake return.
// Keep its pane, the stepped threshold and the end of the apron aligned.
export const westDoor={center:-12.02,width:.88,setback:.078,divider:-11.584}

// The remaining garden windows stand above the masonry apron.
// Blender uses the same openings so no pane seams cross the fretwork.
export const gardenWindowBays=lakeTowerBays.slice(0,-1).map((a,i)=>{
 const b=lakeTowerBays[i+1]
 if(a<0&&b>0)return null
 const width=(b-a-.352)/3
 const centers=(i===0?[0,1]:[-1,0,1]).map(j=>(a+b)/2+j*width)
 return {width,clear:width-.124,centers,left:i===0?westDoor.divider:a,right:b}
})

// The centre pair of leaves stands open in the garden photograph. Keep
// the visible recess and its back screens aligned with the Blender model.
export const galleryRoom={
 half:2.63,back:1.55,floor:5.53,ceiling:9.38,door:lakeTowerBays[3]/3,
 screenPitch:1.16,screenBottom:6.32,screenTop:8.53
}

// The upper gallery is open between the columns. The stone band marks the floor behind it.
export function yanyuTower({height,box,quad,drum,line,flush,placeLamp,blenderModel}){
 const {x,z,width,depth}=lakeTower,y=lakeTowerBase(height)
 const at=(u,h,v)=>[x+u,y+h,z+v]
 blenderModel?.(x,y,z)
 const red=0x9b4b3d,deep=0x642e27,teal=0x33584f,stone=0xb5ab96
 // A stepped toe follows the water-facing side of the terrace.
 if(!blenderModel)for(let j=0;j<9;j++){
  const v=(j-4)*2.28
  box(...at(-17.16,-3.2,v),.46,.48,2.23,0x877967,bankMasonry)
  box(...at(-17.23,-1.13,v),.58,.18,2.22,stone,stoneCoping)
  stonePost(quad,...at(-17.22,-.18,v),.27,.30,.86,stone)
  if(j<8){
   box(...at(-17.22,.54,v+1.14),.27,.115,2.27,stone,stoneCoping)
   for(let k=1;k<=3;k++)box(...at(-17.22,.12,v+k*.56),.117,.46,.124,stone,cutStone)
  }
 }
 box(...at(0,-4.8,0),width,4.75,depth,0x9a8f78,bankMasonry)
 box(...at(0,-.48,0),34.21,.29,20.18,stone,stoneCoping)
 box(...at(0,-.18,0),34.35,.18,20.34,0xc3bba4,stoneCoping)
 if(!blenderModel)box(...at(0,0,0),24.9,10.8,9.98,deep,nanmu)
 else{
  const {half,back,floor,ceiling,screenPitch,screenBottom,screenTop}=galleryRoom
  const center=(4.99+back)/2,depth=4.99-back
  box(...at(0,0,(back-4.99)/2),24.9,10.8,4.99+back,deep,nanmu)
  for(const side of [-1,1])
   box(...at(side*(12.45+half)/2,0,center),12.45-half,10.8,depth,deep,nanmu)
  box(...at(0,0,center),2*half,floor,depth,deep,nanmu)
  box(...at(0,ceiling,center),2*half,10.8-ceiling,depth,deep,nanmu)
  for(const i of [-1,0,1]){
   const pane=(side,h)=>at((i+.47*side)*screenPitch,h,back+.031)
   quad(pane(-1,screenBottom),pane(1,screenBottom),pane(1,screenTop),pane(-1,screenTop),
        i===0?0x807767:0x635c55,yanyuPane)
  }
 }
 const bays=lakeTowerBays
 // Each row lists five rooms from west to east, with cooler upper rooms.
 const panes=[[0x465451,0x72827c,0x939789,0x61716b,0x3c4b4a],
              [0x515e59,0x353f40,0x778078,0x4a5350,0x65716b]]
 for(const side of [-1,1]){
  for(const offset of [-8.5,1.2,9.7])placeLamp(...at(offset,3.19,side*6.43),.82,false)
  placeLamp(...at(-10.9,8.81,side*6.24),.68,false)
 }
 function rail(a,b,h){
  const [x,y,z]=a,[X,,Z]=b
  line([x,y+h,z],[X,y+h,Z],.161,.084,red,paintedBracket)
  line([x,y+h-.066,z],[X,y+h-.066,Z],.112,.052,deep,paintedBracket)
  line([x,y+.22,z],[X,y+.22,Z],.14,.13,red,paintedBracket)
  line([x,y+.48,z],[X,y+.48,Z],.071,.055,deep,paintedBracket)
  const count=Math.ceil(Math.hypot(X-x,Z-z)/.26)
  for(let k=1;k<count;k++){
   const f=k/count
   box(x+(X-x)*f,y+.22,z+(Z-z)*f,.048,h-.25,.048,k%3?teal:0x5f8069,nanmu)
  }
 }
 for(const sign of [-1,1]){
  const v=sign*6.60
  for(let i=0;i<bays.length;i++){
   const u=bays[i]
   if(!blenderModel)for(const [floor,h] of [[0,5.38],[5.44,4.8]]){
    drum(...at(u,floor+.05,v),.315,.28,h,20,red,paintedPost)
    drum(...at(u,floor,v),.4,.345,.13,16,stone,stoneCoping)
    drum(...at(u,floor+h-.25,v),.295,.301,.11,18,0xc29d59)
   }
   if(!blenderModel)for(const floor of [0,5.44]){
    box(...at(u,floor+4.27,v),.66,.14,.72,deep,paintedBracket)
    box(...at(u,floor+4.40,v+sign*.13),.94,.12,.88,teal,paintedBracket)
   }
   if(!blenderModel)drum(...at(u,5.47,v+sign*.45),.09,.085,1.04,10,red,nanmu)
   if(i===bays.length-1)continue
   const mid=(u+bays[i+1])*.5
   const span=bays[i+1]-u
   if(!blenderModel){
    // Small painted bearing blocks repeat the upper gallery's bracket rhythm.
    box(...at(mid,10.36,sign*7.39),Math.min(1.34,span*.27),.13,1.78,0x31574e,paintedBracket)
    box(...at(mid,10.48,sign*7.92),Math.min(.98,span*.20),.12,.98,0x865441,paintedBracket)
    box(...at(mid,10.58,sign*8.30),Math.min(.72,span*.15),.12,.48,0x31574e,paintedBracket)
    rail(at(u,5.44,v+sign*.45),at(bays[i+1],5.44,v+sign*.45),1.06)
   }
   const gap=bays[i+1]-u
   const garden=blenderModel&&sign===1&&gardenWindowBays[i]
   if(garden){
    if(i===0){
     const {center,width,setback}=westDoor
     const light=(side,y)=>at(center+side*.407*width,y,5.235-setback)
     box(...at(center,.09,5.144-setback),width,3.88,.064,deep,nanmu)
     quad(light(-1,1.27),light(1,1.27),light(1,3.54),light(-1,3.54),0x535954,yanyuPane)
    }
    for(const x of garden.centers){
     const pane=(side,y)=>at(x+side*(garden.clear/2+.012),y,5.235)
     box(...at(x,.16,5.144),garden.width,3.86,.064,deep,nanmu)
     quad(pane(-1,1.27),pane(1,1.27),pane(1,3.54),pane(-1,3.54),panes[0][i],yanyuPane)
    }
   }
   for(let leaf=0;leaf<6;leaf++){
    const w=gap/6,a=u+(leaf+.5)*w,b=sign*5.20
    const p=(t,h)=>at(a+w*t,h,b+sign*.102)
    for(const floor of [0,5.49]){
     if(garden&&!floor)continue
     if(blenderModel&&sign===1&&floor&&Math.abs(a)<galleryRoom.door)continue
     // Backing sits behind the opening; deep jambs and an overhanging sill
     // carry the relief, rather than laying every part on one flat board.
     box(...at(a,floor+.16,b-sign*.056),w*.96,3.86,.064,deep,nanmu)
     if(!blenderModel||sign<0||floor>0)box(...at(a,floor+.28,b+sign*.046),w*.67,.84,.060,0x844235,paintedPost)
     const inset=(t,h)=>at(a+w*t,h,b+sign*.035)
     if(blenderModel){
      const tone=panes[floor?1:0][i]
      const edge=.42*sign
      quad(inset(-edge,floor+1.27),inset(edge,floor+1.27),inset(edge,floor+3.54),inset(-edge,floor+3.54),tone,yanyuPane)
     }else quad(inset(-.40,floor+1.29),inset(.40,floor+1.29),inset(.40,floor+3.54),inset(-.40,floor+3.54),0x55594d,lattice,3,10)
     if(!blenderModel){
      for(const t of [-.43,.43])box(...p(t,floor+1.18),.072,2.51,.23,red,paintedPost)
      for(const h of [1.23,2.23,2.31,3.56])box(...p(0,floor+h),w*.86,.065,.19,red,beamX)
      box(...at(a,floor+1.17,b+sign*.14),w*.97,.085,.34,deep,beamX)
     }
     // Blender supplies the recessed lower vents and the slats inside them.
     if(blenderModel&&!floor)continue
     box(...at(a,floor+3.77,b+sign*.026),w*.78,.12,.05,0x35413b,nanmu)
     for(const h of [3.78,3.86])box(...p(0,floor+h),w*.79,.032,.08,teal,paintedBracket)
    }
   }
  }
  box(...at(0,4.98,sign*6.57),27.4,.49,1.03,teal,beamX)
  if(!blenderModel){
   box(...at(0,5.20,sign*6.94),27.9,.22,.63,0xbbb0a0,cutStone)
   box(...at(0,5.41,sign*6.99),28.1,.112,.67,0xccc3b2,cutStone)
  }
  box(...at(0,4.91,sign*5.96),26.5,.15,2.02,deep,beamX)
  box(...at(0,5.48,sign*5.97),26.5,.048,2.02,0x756052,beamX)
  if(!blenderModel){
   box(...at(0,9.94,sign*6.71),27.5,.62,.58,0x234956,paintedBracket)
   for(let j=-11;j<=11;j++){
    const a=j*1.16,b=sign*7.018
    box(...at(a,10.06,b),1.07,.30,.095,j%2===0?0x335a62:0x395d50,paintedBracket)
    box(...at(a,10.12,b+sign*.051),.65,.047,.035,0xa19566)
    box(...at(a,9.38,sign*7.31),.124,.62,.137,red,nanmu)
   }
  }
  for(const side of [-1,1]){
   const a=at(side*13.1,5.44,sign*6.9),b=at(side*13.1,5.44,0)
   if(!blenderModel){
    rail(a,b,1.06)
    drum(...at(side*13.1,5.49,sign*3.3),.24,.22,4.87,16,red,paintedPost)
   }
   box(...at(side*13.1,5.18,sign*3.45),.54,.36,7.05,stone,cutStone)
   box(...at(side*13.1,9.97,sign*3.4),.54,.52,7.11,teal,beamZ)
  }
  if(blenderModel&&sign<0){
   for(const {centers,pitch,tone} of lakeWindowBays)for(const z of centers){
    const pane=(side,h)=>at(-12.566,h,z+side*(pitch/2-.039))
    quad(pane(-1,1.46),pane(1,1.46),pane(1,3.65),pane(-1,3.65),tone,yanyuPane)
   }
  }
  // Recessed lower windows and upper screens return around the end walls.
  for(let i=-2;i<=2;i++){
   const v=i*1.7
   for(const floor of [0,5.5]){
    if(blenderModel&&sign<0&&!floor)continue
    const p=(u,h)=>at(sign*12.54,floor+h,v+u)
    const backing=blenderModel?at(sign*12.445,floor+.21,v):p(0,.21)
    box(...backing,.125,3.37,1.63,deep,nanmu)
    const inset=(u,h)=>blenderModel?at(sign*12.572,floor+h,v+u):p(u,h)
    if(blenderModel){
     const edge=-.74*sign
     quad(inset(-edge,1.135),inset(edge,1.135),inset(edge,3.32),inset(-edge,3.32),floor?0x485953:0x687771,yanyuPane)
    }else quad(inset(-.75,1.16),inset(.75,1.16),inset(.75,3.32),inset(-.75,3.32),0x51534a,lattice,6,9)
    box(...p(0,.33),.184,.68,1.44,red,nanmu)
    if(!blenderModel){
     for(const offset of [-.76,0,.76])box(...p(offset,1.13),.173,2.24,.063,red,nanmu)
     for(const h of [1.10,2.15,2.24,3.3])box(...p(0,h),.167,.08,1.56,red,beamZ)
    }
   }
  }
  // Columns and capstones along the lake-facing masonry wall.
  if(!blenderModel)for(let i=0;i<14;i++){
   const a=(i-6.5)*2.38
   const base=-2.93+.065*Math.sin(i*3)
   for(let course=0;course<5;course++){
    const seam=a+(course%2===0?0:.38)
    box(...at(seam,base+course*.48,sign*10.07),2.31,.458,.222,course%3?0x9f917e:0x877967,dressedFoundation)
   }
   if(Math.abs(a)<6.7&&sign===1)continue
   stonePost(quad,...at(a,.004,sign*9.97),.24,.26,1.07,stone)
   box(...at(a+1.19,.48,sign*9.97),2.36,.13,.28,stone,cutStone)
  }
 }
 box(...at(0,9.17,6.96),3.82,1.36,.17,deep,nanmu)
 if(blenderModel){flush();return}
 panel(quad,13,...at(0,9.30,7.058),3.66,1.11)
 const face=(u,side,t)=>at(u*(15.1-2.41*Math.min(1,t/.31)),
  10.97+3.5*t*(.63+.37*t)+.67*u**8*(1-t)**2,side*8.75*(1-t))
 for(const side of [-1,1]){
  for(let row=0;row<15;row++){
   const t=row/15,next=(row+1)/15
   for(let j=-12;j<12;j++){
    const a=j/12,b=(j+1)/12
    const tile=[face(a,side,t),face(b,side,t),face(b,side,next),face(a,side,next)]
    quad(...tile,0x958365,historicTile,0,0,0,0,tile.map(([X,,Z])=>[(X-x)/.37,(8.75-Math.abs(Z-z))/.38]))
    if(row===0)line(tile[0],tile[1],.3,.31,red,beamX)
   }
   for(const edge of [-1,1]){
    const a=face(edge,1,t),b=face(edge,1,next),c=face(edge,-1,next),d=face(edge,-1,t)
    if(side===1){
     if(row<5)quad(a,b,c,d,0x777365,historicTile,8,.83,0,row*.83)
     else quad(a,b,c,d,0x9f9078,grayBrick)
    }
    line(face(edge,side,t),face(edge,side,next),.25,.16,0x7b6e5e,cutStone)
   }
  }
  for(let i=-39;i<=39;i++){
   const [X,Y,Z]=face(i/39,side,0)
   box(X,Y-.235,Z+.034*side,.127,.132,.32,0xaaa498,cutStone,.82)
   box(X,Y-.412,Z-.36*side,.137,.127,.85,0x713b31,nanmu)
  }
 }
 // The camera-facing roof edges read as a thin fascia beneath clay tile ends.
 for(const side of [-1,1]){
  const edge=side*8.77
  line(at(-12.76,10.86,edge),at(12.76,10.86,edge),.25,.14,0x31574e,paintedBracket)
  line(at(-12.53,11.02,edge+side*.06),at(12.53,11.02,edge+side*.06),.17,.085,0x7d7669,historicTile)
 }
 line(at(-12.72,14.53,0),at(12.72,14.53,0),.30,.18,0x716a5d,historicTile)
 flush()
}
