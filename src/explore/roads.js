// A road graph built from rendered deck vertices, with height-aware links at junctions.
const {hypot,abs,min,max}=Math
const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z)
export function planner(index){
 const cells=new Map(),nodes=[],streets=new Map()
 const cell=(x,z)=>Math.floor(x/20)+2048*Math.floor(z/20)
 function edge(a,b){
  const d=max(.01,dist(a,b))
  a.edges.push([b,d]);b.edges.push([a,d])
 }
 for(const item of index.byId.values()){
  const {id,points,w,name}=item
  let prev
  points.forEach(([x,y,z],i)=>{
   const v={x,y,z,id,w,name,s:item.stations[i],i:nodes.length,edges:[],end:i===0||i===points.length-1}
   if(prev)edge(prev,v)
   const key=cell(x,z)
   if(!cells.has(key))cells.set(key,[])
   cells.get(key).push(v)
   nodes.push(v);prev=v
   if(name&&i===Math.floor(points.length/2)&&(!streets.has(name)||streets.get(name).length<item.length))streets.set(name,{...v,length:item.length})
  })
 }
 const near=(p,rad,fn)=>{
  for(let x=-rad;x<=rad;x++)for(let z=-rad;z<=rad;z++)
   for(const q of cells.get(cell(p.x,p.z)+x+2048*z)||[])fn(q)
 }
 for(const a of nodes){
  const best=new Map()
  near(a,1,b=>{
   if(a.id===b.id||(!a.end&&!b.end&&a.id!==-1&&b.id!==-1))return
   const d=dist(a,b)
   if(d>min(7.4,(a.w+b.w)*.45)||abs(a.y-b.y)>.36+d*.103)return
   if(d>2.4&&index.collides((a.x+b.x)*.5,(a.y+b.y)*.5,(a.z+b.z)*.5,1))return
   if(!best.has(b.id)||d<best.get(b.id)[1])best.set(b.id,[b,d])
  })
  for(const [b] of best.values())if(b.i>a.i)edge(a,b)
 }
 let group=0
 for(const root of nodes)if(!root.group){
  group++;const q=[root];root.group=group
  while(q.length){const v=q.pop();for(const [w] of v.edges)if(!w.group){w.group=group;q.push(w)}}
 }
 const major=nodes[0].group
 function nearest(p,part=null,r=6,mode=null){
  let value=Infinity,result
  near(p,r,a=>{
   const kind=index.byId.get(a.id)?.kind
   if(mode==='drive'&&kind==='footbridge'||mode==='walk'&&['motorway','trunk','tunnel'].includes(kind))return
   const d=dist(a,p)+(p.y==null?0:abs(a.y-p.y)*1.75)
   if(d<value&&(!part||a.group===part)){result=a;value=d}
  })
  return result
 }
 function path(start,end,foot=false,avoid=null){
  const mode=foot?'walk':'drive',a=nearest(start,null,10,mode)
  if(!a)return null
  const b=nearest(end,a.group,foot?23:14,mode)
  if(!b||dist(b,end)>(foot?440:260)||dist(a,start)>160)return null
  const back=new Map(),cost=new Map([[a,0]]),heap=[[0,a]]
  function push(d,v){
   let i=heap.length
   while(i>0){const j=(i-1)>>1;if(heap[j][0]<=d)break;heap[i]=heap[j];i=j}
   heap[i]=[d,v]
  }
  while(heap.length){
   const [d,u]=heap[0],last=heap.pop()
   if(heap.length){
    let i=0
    while(i*2+1<heap.length){
     let j=i*2+1
     if(j+1<heap.length&&heap[j+1][0]<heap[j][0])j++
     if(heap[j][0]>=last[0])break
     heap[i]=heap[j];i=j
    }
    heap[i]=last
   }
   if(u===b)break
   if(d>cost.get(u))continue
   for(const [v,k] of u.edges){
    const kind=index.byId.get(v.id)?.kind
    if(v.id===avoid)continue
    if(!foot&&kind==='footbridge')continue
    if(foot&&['motorway','trunk','tunnel'].includes(kind))continue
    const next=d+k*(foot&&v.w>12?1.28:1)+(v.id===u.id?0:2.6)
    if(!cost.has(v)||next<cost.get(v)){cost.set(v,next);back.set(v,u);push(next,v)}
   }
  }
  if(a!==b&&!back.has(b))return null
  const list=[]
  for(let k=b;k;k=back.get(k))list.push(k)
  list.reverse()
  let length=0
  const line=list.map((q,i)=>{
   if(i)length+=dist(q,list[i-1])
   return {x:q.x,y:q.y,z:q.z,id:q.id,w:q.w,s:length,name:q.name}
  })
  return {line,length,walk:dist(b,end),start:dist(a,start)}
 }
 return {nodes,nearest,path,streets,major}
}
export function navHint(route,p){
 const {line,length}=route
 let closest=Infinity,i=0
 for(let j=0;j<line.length;j++){
  const d=dist(p,line[j])+abs(p.y-line[j].y)
  if(closest>d){closest=d;i=j}
 }
 route.cursor=i
 const remaining=Math.max(0,length-line[i].s)
 if(closest>36)return '已偏离路线 · 正在尝试重新规划'
 if(route.foot&&remaining<4&&closest<5)return route.walk>8?'已到可达位置 · 目标约 '+Math.round(route.walk)+' m':route.bike?'骑行到达':'步行到达'
 if(route.foot){
  const ahead=line[min(i+6,line.length-1)]
  const angle=Math.atan2(ahead.x-p.x,p.z-ahead.z)-p.h
  const turn=Math.atan2(Math.sin(angle),Math.cos(angle))
  return (abs(turn)>2.5?'转身':abs(turn)<.35?'向前':turn>0?'向右':'向左')+(route.bike?' · 骑行约 ':' · 步行约 ')+Math.round(remaining+closest)+' m · '+Math.ceil((remaining+closest)/(route.bike?300:99))+' 分钟'
 }
 if(remaining<11)return '已到附近'+(route.walk>20?' · 距目的地约 '+Math.round(route.walk)+' m':'')
 let turn='沿线前行'
 for(let j=i+1;j<line.length-1&&line[j].s-line[i].s<170;j++){
  if(line[j].id===line[j-1].id)continue
  const a=line[max(0,j-3)],b=line[j],c=line[min(line.length-1,j+3)]
  const h=Math.atan2(b.x-a.x,a.z-b.z),k=Math.atan2(c.x-b.x,b.z-c.z)
  const angle=Math.atan2(Math.sin(k-h),Math.cos(k-h))
  if(abs(angle)>.52){turn=Math.round(line[j].s-line[i].s)+' m '+(angle>0?'右转':'左转');break}
 }
 const q=line[min(i+3,line.length-1)]
 if((q.x-p.x)*Math.sin(p.h)-(q.z-p.z)*Math.cos(p.h)<-3)turn='请掉头'
 return turn+' · 余 '+(remaining>999?(remaining/1000).toFixed(2)+' km':Math.round(remaining)+' m')
}
