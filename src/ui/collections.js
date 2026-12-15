import {album} from './album.js'
import {collections,itinerary,exportNotes,importNotes} from './plans.js'
import {shots} from '../cinema/shots.js'
const $=id=>document.getElementById(id)
const el=(tag,label)=>{const node=document.createElement(tag);node.textContent=label;return node}
export function library({model,render,exhibit,thumb}){
 const {book}=model,paths=itinerary(shots),photos=album(),dlg=$('plans')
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
 function routeSummary(){
  const km=paths.length(book.route)/1000
  tell(book.route.length?'我的路线共 '+book.route.length+' 站，景点间直线合计约 '+km.toFixed(1)+' 公里。展映按此顺序循环。':'点选主题加入路线。展映默认使用六条主题行程的精选机位。')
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
  const optimize=el('button','保留首站，按邻近顺序排列')
  optimize.id='shortRoute';optimize.disabled=book.route.length<3
  optimize.onclick=()=>{
   const previous=book.route.slice()
   book.route=paths.optimize(previous);model.save();render();routeSummary()
   if(book.route.every((x,i)=>x===previous[i])){tell('当前顺序的直线总长已较短，保留原顺序。');return}
   const undo=el('button','撤销排序')
   undo.onclick=()=>{book.route=previous;model.save();render();tab(0)}
   $('planFeedback').append(' ',undo)
  }
  content.append(list,optimize)
  routeSummary()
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
  const rows=await photos.list()
  if(seq!==version||!dlg.open)return
  const grid=el('div','');grid.className='galleryGrid'
  for(const {title,blob,id} of rows){
   const url=URL.createObjectURL(blob);urls.add(url)
   const img=el('img',''),link=el('a','下载'),remove=el('button','移除'),div=el('div','')
   img.src=url;img.alt=title;link.href=url;link.download=title+'.jpg'
   remove.onclick=async()=>{
    if(remove.textContent!=='确认移除'){remove.textContent='确认移除';return}
    try{await photos.remove(id);tab(2)}catch{tell('无法移除，请稍后重试。')}
   }
   div.append(img,el('strong',title),link,remove);grid.append(div)
  }
  content.append(grid)
  tell(rows.length?'共 '+rows.length+' 张本地照片。导出的手账不含照片，请单独下载。':'拍照或制作明信片后，点击「存入相册」即可在这里查看。')
 }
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
