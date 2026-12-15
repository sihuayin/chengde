import {decode} from './decode.js'
import {strFromU8} from 'fflate'
const manifest=document.getElementById('pages-assets')
export const pages=manifest?JSON.parse(manifest.textContent):null
export class DownloadError extends Error {}

async function download(path,name,onProgress,signal){
  const bytes=await new Promise((resolve,reject)=>{
    const request=new XMLHttpRequest()
    let timer
    const abort=()=>request.abort()
    const arm=()=>{
      clearTimeout(timer)
      timer=setTimeout(abort,30000)
    }
    request.open('GET',path)
    request.responseType='arraybuffer'
    request.onloadend=()=>{
      clearTimeout(timer)
      signal?.removeEventListener('abort',abort)
    }
    request.onprogress=({loaded,total,lengthComputable})=>{
      arm()
      const progress=lengthComputable&&total?Math.floor(loaded/total*100)+'%':(loaded/1048576).toFixed(1)+' MiB'
      onProgress('正在下载'+name+'数据 · '+progress)
    }
    const fail=()=>reject(new DownloadError(name+'数据未能载入，请检查网络后重试。'))
    request.onerror=request.onabort=request.ontimeout=fail
    request.onload=()=>{
      if(request.status!==200||!request.response?.byteLength)return fail()
      resolve(new Uint8Array(request.response))
    }
    signal?.throwIfAborted()
    signal?.addEventListener('abort',abort,{once:true})
    onProgress('正在下载'+name+'数据')
    arm()
    request.send()
  })
  const digest=path.match(/-([0-9a-f]{16})\.zip$/)?.[1]
  if(digest&&globalThis.crypto?.subtle){
    const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))
    const actual=Array.from(hash.slice(0,8),v=>v.toString(16).padStart(2,'0')).join('')
    if(actual!==digest)throw new DownloadError(name+'数据校验失败，请重试。')
  }
  return bytes
}
async function unpack(input){
  let worker,url
  try{
    url=URL.createObjectURL(new Blob([DECODE_SOURCE],{type:'text/javascript'}))
    worker=new Worker(url)
    const result=await new Promise((resolve,reject)=>{
      worker.onerror=e=>{e.preventDefault();reject(new Error(e.message))}
      worker.onmessage=({data})=>data.error?reject(new Error(data.error)):resolve(data)
      worker.postMessage(input)
    })
    return result
  }catch{
    // Browsers can disable workers on local file URLs.
    const result=decode(input)
    return result
  }finally{worker?.terminate();if(url)URL.revokeObjectURL(url)}
}
export async function fetchArchive(path,name,onProgress=()=>{},signal){
  const bytes=await download(path,name,onProgress,signal)
  onProgress('正在展开'+name+'数据')
  try{return await unpack(bytes)}
  catch{throw new DownloadError(name+'数据解包失败，请重试。')}
}
function waitForRetry(status,message,signal){
  return new Promise((resolve,reject)=>{
    signal?.throwIfAborted()
    const button=document.createElement('button')
    button.textContent='重新下载'
    status.replaceChildren(document.createTextNode(message),button)
    const abort=()=>reject(signal.reason)
    signal?.addEventListener('abort',abort,{once:true})
    button.onclick=()=>{
      signal?.removeEventListener('abort',abort)
      button.disabled=true
      resolve()
    }
  })
}
export async function readBundle(id,signal){
  const el=document.getElementById(id)
  if(!el)return null
  if(!el.dataset.src){
    const result=await unpack(el.textContent.trim())
    el.remove()
    return result
  }
  const status=document.getElementById('status')
  const label=id==='payload'?'主城':id==='region-data'?'市域':'地表'
  for(;;){
    signal?.throwIfAborted()
    try{
      const result=await fetchArchive(el.dataset.src,label,msg=>{
        if(!signal?.aborted)status.textContent=msg
      },signal)
      signal?.throwIfAborted()
      el.remove()
      return result
    }catch(error){
      signal?.throwIfAborted()
      await waitForRetry(status,error.message,signal)
    }
  }
}
export async function getBytes(path){
  const response=await fetch(path)
  if(!response.ok)throw Error('资源读取失败 '+path)
  return new Uint8Array(await response.arrayBuffer())
}
export function parse(bytes){return JSON.parse(strFromU8(bytes))}
export function lazyAtlas(factory,renderer,status){
  let controller,pending,atlas,initCallback,wanted=null
  function select(...args){
    if(atlas)return atlas.select(...args)
    wanted=args
    if(pending)return
    status.hidden=false;status.textContent='正在展开市域地形'
    controller=new AbortController()
    const {signal}=controller
    pending=(async()=>{
      const bundle=await readBundle('region-data',signal)
      const files=bundle?.files
      const data=parse(files?files['atlas132.json']:await getBytes('atlas132.json'))
      const urls=new Map()
      function texture(i){
        const path='r'+i+'.webp'
        if(!files)return path
        if(!urls.has(path)){
          urls.set(path,URL.createObjectURL(new Blob([files[path]],{type:'image/webp'})))
          delete files[path]
        }
        return urls.get(path)
      }
      if(files)delete files['atlas132.json']
      signal.throwIfAborted()
      const loaded=new Set()
      async function prepare(i){
        if(loaded.has(i))return
        const part=await fetchArchive(pages.districts[i],'片区')
        Object.assign(files,part.files)
        loaded.add(i)
      }
      atlas=factory(renderer,data,texture,files?i=>Promise.resolve(parse(files['blocks-'+i+'.json'])):null,pages?prepare:null)
      atlas.init(initCallback)
      if(wanted)atlas.select(...wanted)
    })().catch(err=>{
      if(signal.aborted)return
      console.error(err)
      if(wanted){initCallback();alert('市域暂时无法载入，请重试。')}
    }).finally(()=>{if(!signal.aborted){pending=null;status.hidden=true}})
  }
  return {
    init(fn){initCallback=fn},select,get loading(){return !atlas},
    get camera(){return atlas?.camera},get controls(){return atlas?.controls},
    exit(){wanted=null;controller?.abort();pending=null;atlas?.exit();status.hidden=true},cancel(){atlas?.cancel()},
    resize(){atlas?.resize()},reset(){atlas?.reset()},next(i){atlas?.next(i)},
    update(dt,keys){atlas?.update(dt,keys)},draw(force){atlas?.draw(force)},meta(){return atlas?.meta()||''}
  }
}
