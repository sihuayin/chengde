import {colors,matchesKind} from './mapPlaces.js'

// Coordinates are CSS pixels relative to the centre of the map.
export function mapLabels(ctx,sites,dest,origin,kind,w,h,scale,X,Z){
 const occupied=[],hits=[]
 const box=(x,y,a,b)=>({x,y,a,b})
 const overlaps=(r,t)=>Math.abs(r.x-t.x)<r.a+t.a&&Math.abs(r.y-t.y)<r.b+t.b
 const fits=r=>Math.abs(r.x)+r.a<w/2&&Math.abs(r.y)+r.b<h/2&&!occupied.some(t=>overlaps(r,t))
 occupied.push(box(25-w/2,20-h/2,26,21),box(50-w/2,h/2-21,51,22),box(w/2-31,h/2-66,26,61))
 for(const p of [origin,dest])if(p)occupied.push(box(X(p.x),Z(p.z),10,10))
 ctx.textAlign='center';ctx.textBaseline='middle'
 const visible=[...sites.values()].filter(site=>site.kind&&site.name!==dest?.name&&matchesKind(site,kind))
 if(dest)visible.unshift(dest)
 for(const site of visible){
  const selected=site===dest
  const road=site.kind==='road',color=colors[site.kind]||'#fff2d5'
  if(!selected&&!kind&&(road&&scale<.32||site.kind==='brand'&&scale<.17||!site.pin&&scale<.075))continue
  const p=site.pin||site,x=X(p.x),y=Z(p.z),dot=box(x,y,7,7)
  if(Math.abs(x)>w/2||Math.abs(y)>h/2||!selected&&!fits(dot))continue
  const name=site.title||site.name
  ctx.font=(selected?'600 14':road?'11':'500 13')+'px "PingFang SC","Microsoft Yahei",sans-serif'
  const half=ctx.measureText(name).width/2+5
  const gap=selected?11:7
  const offsets=road&&!selected?[[0,0]]:[[0,-20],[half+gap,0],[-half-gap,0],[0,20]]
  const label=offsets.map(([u,v])=>box(x+u,y+v,half,10)).find(fits)
  if(!label)continue
  occupied.push(label,dot)
  hits.push({site,label,dot})
  if(!road){
   ctx.beginPath()
   if(site.kind==='building'){ctx.moveTo(x,y-6);ctx.lineTo(x+6,y);ctx.lineTo(x,y+6);ctx.lineTo(x-6,y);ctx.closePath()}
   else if(site.kind==='brand')ctx.rect(x-4,y-4,8,8)
   else ctx.arc(x,y,4,0,Math.PI*2)
   ctx.fillStyle=color;ctx.strokeStyle='#10282d';ctx.lineWidth=2;ctx.fill();ctx.stroke()
  }
  if(selected){
   ctx.fillStyle='#ffdfaa';ctx.beginPath();ctx.roundRect(label.x-half,label.y-10,2*half,20,4);ctx.fill()
   ctx.fillStyle='#10282d'
  }else{
   ctx.strokeStyle='#10282d';ctx.lineWidth=4;ctx.strokeText(name,label.x,label.y)
   ctx.fillStyle=color
  }
  ctx.fillText(name,label.x,label.y)
 }
 ctx.textBaseline='alphabetic'
 return (x,y)=>hits.find(({label,dot})=>overlaps(label,box(x,y,1,1))||overlaps(dot,box(x,y,2,2)))?.site
}
