// Routes follow scene centres. Distances describe the camera itinerary only.
export const collections=[
 ['山庄寻幽','宫墙、回廊与湖岛',[5,29,45,20,44,13,30,31]],
 ['金顶与梵影','沿北部山麓看寺庙',[3,14,10,18,32,33,34]],
 ['一河两岸','从绿道到夜幕下的大桥',[11,35,22,55,0,7]],
 ['走读老城','市集、胡同与南营子',[28,26,27,41,17,6]],
 ['铁道入城','沿山谷追随列车',[42,36,9,25,37,16]],
 ['塞外四季','看四季镜头里的山庄',[108,109,110,111]]
]
export function importNotes(value,size){
 const o=JSON.parse(value)
 if(o?.type!=='chengde-tour'||o.version!==1)throw Error('文件格式不符')
 const out={}
 for(const k of ['route','stars','seen']){
  const a=o[k]
  if(!Array.isArray(a)||a.length>size||!a.every(i=>Number.isInteger(i)&&i>=0&&i<size))throw Error('机位编号无效')
  out[k]=[...new Set(a)]
 }
 return out
}
export function exportNotes({route,stars,seen}){
 return JSON.stringify({type:'chengde-tour',version:1,route,stars,seen},null,2)
}
export function itinerary(shots){
 const distance=(i,j)=>{
  const a=shots[i][3],b=shots[j][3]
  return Math.hypot(a[3]-b[3],a[5]-b[5])
 }
 const length=list=>list.reduce((total,i,j)=>total+(j?distance(list[j-1],i):0),0)
 function optimize(list){
  if(list.length<3)return list.slice()
  const remaining=new Set(list.slice(1)),route=[list[0]]
  while(remaining.size){
   let next,best=Infinity
   for(const j of remaining){
    const d=distance(route.at(-1),j)
    if(d<best){next=j;best=d}
   }
   route.push(next);remaining.delete(next)
  }
  return length(route)<length(list)?route:list.slice()
 }
 return {length,optimize}
}
