import {scenicPine} from './scenicPine.js'
import {pineViewCount,pineViewCell,pineViewColumns,pineViewRows,pineProjection} from './pineViews.js'

const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const normalize=v=>{const r=Math.hypot(...v);return v.map(n=>n/r)}
const dot=(a,b)=>a.reduce((s,n,i)=>s+n*b[i],0)
// Project one deterministic 3D needle distribution in eight directions. The
// three scenic trees gain azimuth views without adding forest draw batches.
export function scenicPineAtlas(){
 const width=pineViewColumns*pineViewCell,height=pineViewRows*pineViewCell
 const data=new Uint8Array(width*height*4),layer=()=>Object.assign(document.createElement('canvas'),{width:pineViewCell,height:pineViewCell})
 const leaf=layer().getContext('2d',{willReadFrequently:true}),wood=layer().getContext('2d',{willReadFrequently:true}),rank=layer().getContext('2d',{willReadFrequently:true})
 for(let shape=0;shape<4;shape++){
  const tree=scenicPine(shape),needles=[]
  let seed=7163+shape*431
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(const sprig of tree.sprigs){
   const dir=normalize(sprig.b.map((n,i)=>n-sprig.a[i]))
   const side0=normalize(cross([0,0,1],dir)),other=cross(dir,side0)
   const side=side0.map((n,i)=>n*Math.cos(sprig.turn)+other[i]*Math.sin(sprig.turn)),normal=cross(side,dir)
   for(let k=0;k<18;k++){
    const t=.12+.84*random(),spread=(random()-.5)*sprig.width*(.47+.53*Math.sin(Math.PI*t))
    const p=sprig.a.map((n,i)=>n+(sprig.b[i]-n)*t+side[i]*spread+normal[i]*.12*sprig.width*Math.sin(Math.PI*t))
    const tip=p.map((n,i)=>n+dir[i]*(.011+.009*random())+side[i]*(random()-.5)*.016)
    needles.push({p,tip,tone:Math.round(255*(.31+.27*random()+.11*t)),rank:Math.round(sprig.retention*255)})
   }
  }
  for(let view=0;view<pineViewCount;view++){
   const angle=view*2*Math.PI/pineViewCount,right=[Math.cos(angle),0,-Math.sin(angle)]
   const project=p=>[pineViewCell*.5+dot(p,right)*pineViewCell*pineProjection.scale,
    pineViewCell*(1-pineProjection.base)-p[1]*pineViewCell*pineProjection.scale]
   for(const c of [leaf,wood,rank])c.clearRect(0,0,pineViewCell,pineViewCell)
   wood.strokeStyle='#fff';wood.lineCap='round'
   for(const {a,b,r,d} of tree.branches){
    wood.lineWidth=Math.max(.45,(r+d)*pineViewCell*.9375)
    wood.beginPath();wood.moveTo(...project(a));wood.lineTo(...project(b));wood.stroke()
   }
   for(const {p,tip,tone,rank:retention} of needles){
    const a=project(p),b=project(tip)
    leaf.strokeStyle=`rgb(${tone},${tone},${tone})`;leaf.lineWidth=.50
    leaf.beginPath();leaf.moveTo(...a);leaf.lineTo(...b);leaf.stroke()
    rank.strokeStyle=`rgb(${retention},${retention},${retention})`;rank.lineWidth=.85
    rank.beginPath();rank.moveTo(...a);rank.lineTo(...b);rank.stroke()
   }
   const L=leaf.getImageData(0,0,pineViewCell,pineViewCell).data,W=wood.getImageData(0,0,pineViewCell,pineViewCell).data,R=rank.getImageData(0,0,pineViewCell,pineViewCell).data
   const cell=shape*pineViewCount+view,tx=cell%pineViewColumns*pineViewCell,ty=Math.floor(cell/pineViewColumns)*pineViewCell
   for(let y=3;y<pineViewCell-3;y++)for(let x=3;x<pineViewCell-3;x++){
    const i=(y*pineViewCell+x)*4,j=((ty+pineViewCell-1-y)*width+tx+x)*4
    data[j]=Math.round(L[i]*L[i+3]/255);data[j+1]=L[i+3];data[j+2]=W[i+3];data[j+3]=Math.round(R[i]*R[i+3]/255)
   }
  }
 }
 return {width,height,data}
}
