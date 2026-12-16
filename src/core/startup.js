import {download} from './archiveDownload.js'
import {guideVisit,guidePage,routes} from '../ui/guide.js'

const canvas=document.getElementById('city')
const picker=document.getElementById('surface-mode')
const status=document.getElementById('status')
const path=document.getElementById('payload').dataset.src
const query=new URLSearchParams(location.search)
const guide=guideVisit(query)
let district
if(guide){
  const {chapter,step,en}=guide
  const fallback=document.getElementById('text-guide')
  const id=routes[chapter][step][0]
  fallback.href=guidePage(chapter,en,id)
  if(id<0){district=-id;document.body.dataset.guideDistrict=String(district)}
  if(en){fallback.textContent='Illustrated guide';fallback.lang='en'}
}
let saved
try{saved=localStorage.getItem('chengde.surface')}catch{}
picker.value=(query.get('data')??saved)==='lite'?'lite':'standard'
picker.onchange=()=>{try{localStorage.setItem('chengde.surface',picker.value)}catch{}}

const options={antialias:false,powerPreference:'high-performance'}
const context=canvas.getContext('webgl2',options)
window.chengdeStartup={context,guide,district}
if(context&&!district){
  const city={message:'',onProgress:msg=>{status.textContent=msg}}
  city.result=download(path,'主城',msg=>{city.message=msg;city.onProgress(msg)}).then(bytes=>({bytes}),error=>({error}))
  window.chengdeStartup.city=city
}
