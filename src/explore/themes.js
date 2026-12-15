const $=id=>document.getElementById(id)
const routes=[
 ['城市通勤','车行 13.75 km · 可接管',57,[['承德南站',0],['高新区',1],['武烈河',3],['承德大桥',4],['双桥老城',6]]],
 ['皇家文化','分站导览 · 约 42 秒',45,[['丽正门',5],['澹泊敬诚殿',45],['避暑山庄',1],['普宁寺',50],['普陀宗乘之庙',46]]],
 ['山水观光','分站导览 · 双塔山切换至市域',54,[['承德大桥',7],['滨河绿道',23],['河滩暮色',55],['磬锤峰',47],['双塔山',-1]]]
]
export function themes({commute,visit,frame,stopAll}){
 let active=false,fromTheme=false,page=1,station=0,elapsed=0,playing=false
 const shelf=$('routes104'),bar=$('routeBar104'),rail=$('routeStops104'),pause=$('pause104')
 function stop(){
  if(fromTheme||!active)return
  active=false;bar.hidden=true;document.body.classList.remove('theme104')
 }
 function sync(){
  pause.textContent=playing?'暂停':elapsed>=8.4?'重播':'继续'
  Array.from(rail.children).forEach((b,i)=>b.setAttribute('aria-current',i===station))
  rail.children[station]?.scrollIntoView({block:'nearest',inline:'nearest'})
 }
 function jump(j){
  const stops=routes[page][3]
  station=(j+stops.length)%stops.length;elapsed=0
  fromTheme=true
  try{visit(stops[station][1],page===2||station>=3?2:1)}finally{fromTheme=false}
  bar.style.setProperty('--advance',100*station/stops.length+'%')
  playing=true;sync()
 }
 function start(i,j){
  stop();stopAll()
  $('field48').close()
  if(!i){commute(routes[0][3][j][1]);return}
  page=i;active=true
  document.body.classList.add('theme104');bar.hidden=false
  $('routeName104').textContent=routes[i][0]+' · 分站'
  rail.replaceChildren(...routes[i][3].map(([name],k)=>{
   const b=document.createElement('button');b.textContent=name;b.onclick=()=>jump(k);return b
  }))
  jump(j)
 }
 routes.forEach(([name,caption,im,stops],i)=>{
  const row=document.createElement('article')
  row.innerHTML=`<img alt=""><div><h3><small>0${i+1}</small> ${name}</h3><div></div><p>${caption}</p></div><button class="forward48">出发 →</button>`
  row.querySelector('img').src=window.localThumbs?window.localThumbs[im]:'t'+im+'.webp'
  const b=row.querySelector('button');b.setAttribute('aria-label','出发 · '+name);b.onclick=()=>start(i,0)
  for(let j=0;j<stops.length;j++){
   const s=document.createElement('button');s.textContent=stops[j][0];s.onclick=()=>start(i,j)
   row.querySelector('div div').append(s)
  }
  shelf.append(row)
 })
 pause.onclick=()=>{if(elapsed>=8.4)jump(0);else playing=!playing;sync()}
 $('end104').onclick=stop
 $('next104').onclick=()=>jump(station+1)
 return {stop,key(k){
  if(!active)return false
  if(k==='escape')stop()
  else if(k===' ')pause.click()
  else if(k==='arrowright'||k==='arrowleft')jump(station+(k==='arrowright'?1:-1))
  else{if('wasdrg'.includes(k))stop();return false}
  return true
 },tick(dt){
  if(!active||!playing)return
  const items=routes[page][3],id=items[station][1]
  elapsed=Math.min(8.4,elapsed+dt)
  if(id>=0)frame(id,elapsed/8.4)
  bar.style.setProperty('--advance',100*(station+elapsed/8.4)/items.length+'%')
  if(elapsed>=8.4){
   if(station<items.length-1)jump(station+1)
   else{playing=false;sync()}
  }
 }}
}
