import {zipSync,strToU8} from 'fflate'
import {album} from './album.js'
import {collections,exportNotes,importNotes} from './plans.js'
import {shots} from '../cinema/shots.js'
const $=id=>document.getElementById(id)
const el=(tag,label)=>{const node=document.createElement(tag);node.textContent=label;return node}
export function library({model,render,exhibit,thumb,roads,trail,startWalk}){
 const {book}=model,photos=album(),dlg=$('plans')
 const nav=[...$('planNav').children],content=$('planContent'),urls=new Set()
 const tell=message=>$('planFeedback').textContent=message
 const revoke=()=>{for(const url of urls)URL.revokeObjectURL(url);urls.clear()}
 const add=$('addAlbum')
 add.onclick=async()=>{
  add.disabled=true
  try{
   const saved=await photos.add($('image48'),$('subject48').textContent)
   add.textContent=saved?'已入相册':'仅本次有效'
  }catch{add.disabled=false;add.textContent='重试保存'}
 }
 function download(name,data,type){
  const link=el('a','');link.download=name
  link.href=URL.createObjectURL(new Blob([data],{type}));link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),30000)
 }
 async function routeSummary(output,seq){
  const ids=book.route.slice()
  if(ids.length<2)return
  const active=()=>seq===version&&dlg.open
  const report=await roads.inspect(ids,active)
  if(!report||!active())return
  output.replaceChildren(el('summary','步行预检 · 连续 '+report.prefix+' 段 · 需接驳 '+report.missed+' 段'))
  const legs=el('ol','')
  report.legs.forEach((length,k)=>{
   const result=length==null?'需接驳':length===0?'共用落点':'可步行 '+Math.round(length)+' 米'
   legs.append(el('li',shots[ids[k]][0]+' → '+shots[ids[k+1]][0]+' · '+result))
  })
  output.append(legs)
 }
 function themes(){
  const list=el('div','');list.className='planGrid'
  for(const [title,caption,ids] of collections){
   const b=el('button',''),img=el('img',''),label=el('strong',title)
   img.src=thumb(ids[0]);img.alt=''
   b.append(img,label,el('small',caption))
   const missing=ids.filter(i=>!book.route.includes(i))
   b.append(el('span',missing.length?'＋ '+missing.length+' 站':'已加入'))
   b.disabled=!missing.length
   b.onclick=()=>{
    book.route.push(...missing);model.save();render();tab(0)
   }
   list.append(b)
  }
  const optimize=el('button','按步行通行情况排序')
  optimize.id='shortRoute';optimize.disabled=book.route.length<3
  optimize.onclick=async()=>{
   const seq=version
   optimize.disabled=true
   tell('正在检查候选步道…')
   const previous=book.route.slice()
   const next=await roads.walkingOrder(previous,()=>seq===version&&dlg.open)
   if(seq!==version||!dlg.open)return
   book.route=next
   model.save();render();tab(0)
   if(book.route.every((x,i)=>x===previous[i])){tell('候选路线未改善连通性或路程，保留原顺序。');return}
   const undo=el('button','撤销排序')
   undo.onclick=()=>{book.route=previous;model.save();render();tab(0)}
   $('planFeedback').append(' ',undo)
  }
  const walk=el('button','步行首段 ↗'),rec=el('button','续走上次行程')
  walk.id='planWalk';walk.disabled=book.route.length<2
  rec.id='walkResume';rec.hidden=!trail.data.route.length
  function go(resume){
   const ids=resume?trail.data.route:book.route
   const k=resume?trail.data.step:1
   if(!startWalk(ids,k,resume))return tell('本段无法连续步行至目标附近，可调整顺序或使用展映。')
   dlg.close();$('journal').close()
  }
  walk.onclick=()=>go(false);rec.onclick=()=>go(true)
  const tools=el('div','');tools.className='wayTools'
  tools.append(walk,rec,optimize)
  const hint=el('small','步行行程在本机记录场景轨迹。点「导出轨迹」可下载。')
  content.append(tools,list,hint)
  if(book.route.length>1){
   const output=el('details','')
   output.append(el('summary','正在逐段检查步行路线…'))
   content.append(output)
   routeSummary(output,version)
  }
  tell(book.route.length?'我的路线共 '+book.route.length+' 站。':'选择主题，将景点加入行程。')
 }
 function stamps(){
  const panel=el('div','');panel.className='stampGrid'
  let count=0
  for(const [name,,ids] of collections){
   const visited=ids.filter(i=>book.seen.includes(i))
   const done=visited.length>=3
   if(done)count++
   const div=el('div','');div.classList.toggle('sealed',done)
   const seal=el('b','')
   const label=name==='金顶与梵影'?'金顶梵影':name
   seal.append(el('span',label.slice(0,2)),el('span',label.slice(2)))
   seal.setAttribute('aria-label',name)
   div.append(seal,el('small',done?'已集章':'已游 '+visited.length+' / 3'))
   const next=ids.find(i=>!book.seen.includes(i))
   if(next!=null){
    const go=el('button','去 '+shots[next][0]+' ↗')
    go.onclick=()=>{
     dlg.close();$('journal').close()
     const select=$('places128');select.value=String(next);select.dispatchEvent(new Event('change'))
    }
    div.append(go)
   }
   panel.append(div)
  }
  content.append(panel)
  tell('已集齐 '+count+' / 6 枚。每个主题探索任意三处机位，即可盖章。')
 }
 let version=0
 async function pictures(seq){
  tell('正在打开相册…')
  const rows=await photos.page(13)
  if(seq!==version||!dlg.open)return
  const grid=el('div','');grid.className='galleryGrid'
  const more=el('button','更多照片')
  function append(items){
   for(const {title,blob,id} of items.slice(0,12)){
    const url=URL.createObjectURL(blob);urls.add(url)
    const img=el('img',''),link=el('a','下载'),remove=el('button','移除'),div=el('div','')
    img.loading='lazy';img.src=url;img.alt=title;link.href=url;link.download=title+'.jpg'
    remove.onclick=async()=>{
     if(remove.textContent!=='确认移除'){remove.textContent='确认移除';return}
     try{await photos.remove(id);tab(2)}catch{tell('无法移除，请稍后重试。')}
    }
    div.append(img,el('strong',title),link,remove);grid.append(div)
   }
   more.hidden=items.length<=12
   more.onclick=async()=>{
    more.disabled=true
    const next=await photos.page(13,items[11].id)
    more.disabled=false
    if(seq===version&&dlg.open)append(next)
   }
  }
  append(rows)
  const backup=el('button','下载全部照片 ZIP')
  backup.id='backupAlbum';backup.disabled=!rows.length
  backup.onclick=async()=>{
   backup.disabled=true
   try{
    const photosByName={'行旅手账.json':strToU8(exportNotes(book)),'场景轨迹.json':strToU8(trail.exportJSON())}
    const all=await photos.list()
    for(const {title,blob,id} of all)photosByName[id+'-'+title+'.jpg']=new Uint8Array(await blob.arrayBuffer())
    download('承德旅行相册.zip',zipSync(photosByName,{level:0}),'application/zip')
    tell('已打包 '+all.length+' 张照片、手账和场景轨迹。')
   }catch{tell('打包失败，可尝试逐张下载。')}
   finally{backup.disabled=false}
  }
  content.append(grid,more,backup)
  tell(rows.length?'照片保存在当前浏览器。ZIP 包含相册副本、手账与场景轨迹。':'拍照或制作明信片后，点击「存入相册」即可在这里查看。')
 }
 $('trackFile').onclick=()=>download('承德场景轨迹.json',trail.exportJSON(),'application/json')
 function tab(i){
  version++;revoke();content.replaceChildren()
  nav.forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
  if(i===0)themes()
  if(i===1)stamps()
  if(i===2)pictures(version)
 }
 nav.forEach((b,i)=>b.onclick=()=>tab(i))
 $('library').onclick=()=>{dlg.showModal();tab(0)}
 $('leavePlans').onclick=()=>dlg.close()
 dlg.onclose=()=>{version++;revoke();content.replaceChildren()}
 $('exhibit').onclick=()=>{
  const selected=book.route.length?book.route.slice():collections.flatMap(([, ,ids])=>ids.slice(0,3))
  dlg.close();$('journal').close();exhibit(selected)
 }
 $('jSave').onclick=()=>{
  const a=document.createElement('a')
  a.download='承德行旅手账.json'
  a.href=URL.createObjectURL(new Blob([exportNotes(book)],{type:'application/json'}))
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)
  tell('已导出路线、收藏和足迹。照片可在相册单独下载。')
 }
 $('jLoad').onclick=()=>$('importFile').click()
 $('importFile').onchange=async e=>{
  const input=e.target,f=input.files[0];input.value=''
  if(!f)return
  try{
   if(f.size>65536)throw Error()
   const notes=importNotes(await f.text(),shots.length)
   for(const [k,a] of Object.entries(notes))book[k]=[...new Set([...book[k],...a])]
   model.save();render();tab(0);tell(model.persistent?'已合并路线、收藏和足迹。':'已合并，手账仅本次有效。')
  }catch{tell('无法导入。请选择由承德行旅导出的 JSON 手账。')}
 }
}
