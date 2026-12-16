import {districtArchives} from './districtArchives.js'
import {download,DownloadError} from './archiveDownload.js'
export {DownloadError} from './archiveDownload.js'
import {decode} from './decode.js'
import {strFromU8} from 'fflate'
const manifest=document.getElementById('pages-assets')
export const pages=manifest?JSON.parse(manifest.textContent):null
async function unpack(input,signal){
  let worker,url,abort
  signal?.throwIfAborted()
  try{
    url=URL.createObjectURL(new Blob([DECODE_SOURCE],{type:'text/javascript'}))
    worker=new Worker(url)
    const result=await new Promise((resolve,reject)=>{
      abort=()=>reject(signal.reason)
      signal?.addEventListener('abort',abort,{once:true})
      worker.onerror=e=>{e.preventDefault();reject(new Error(e.message))}
      worker.onmessage=({data})=>data.error?reject(new Error(data.error)):resolve(data)
      worker.postMessage(input)
    })
    return result
  }catch{
    signal?.throwIfAborted()
    // Browsers can disable workers on local file URLs.
    const result=decode(input)
    return result
  }finally{if(abort)signal?.removeEventListener('abort',abort);worker?.terminate();if(url)URL.revokeObjectURL(url)}
}
export async function fetchArchive(path,name,onProgress=()=>{},signal,request=download){
  const bytes=await request(path,name,onProgress,signal)
  onProgress('正在展开'+name+'数据')
  try{return await unpack(bytes,signal)}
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
export async function readBundle(id,signal,progress){
  const el=document.getElementById(id)
  if(!el)return null
  if(!el.dataset.src){
    const result=await unpack(el.textContent.trim(),signal)
    el.remove()
    return result
  }
  const status=document.getElementById('status')
  const label=id==='payload'?'主城':id==='region-data'?'市域':'地表'
  const initial=id==='payload'?window.chengdeStartup?.city:null
  let request=initial
  for(;;){
    signal?.throwIfAborted()
    try{
      if(request)request.onProgress=progress?.update||request.onProgress
      const pending=request
      request=null
      const result=await fetchArchive(el.dataset.src,label,msg=>{
        if(signal?.aborted)return
        if(progress)progress.update(msg)
        else status.textContent=msg
      },signal,pending?async()=>{const {bytes,error}=await pending.result;if(error)throw error;return bytes}:download)
      signal?.throwIfAborted()
      el.remove()
      progress?.done()
      return result
    }catch(error){
      signal?.throwIfAborted()
      if(progress)await progress.retry(error.message)
      else await waitForRetry(status,error.message,signal)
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
  let controller,pending,atlas,initCallback,onError,wanted=null
  const districts=pages?districtArchives(
    (id,signal)=>fetchArchive(pages.districts[id],'片区',undefined,signal),parse
  ):null
  function select(...args){
    if(atlas)return atlas.select(...args)
    wanted=args
    if(pending)return
    status.hidden=false;status.textContent='正在展开市域地形'
    controller=new AbortController()
    const {signal}=controller
    const first=args[0]
    let prime=districts&&first>0?districts.prepare(first):null
    prime?.catch(()=>{})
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
      const assets=districts&&{...districts,prepare(id){
        if(id!==first||!prime)return districts.prepare(id)
        const result=prime
        prime=null
        return result
      },retain(ids){
        if(!ids.includes(first))prime=null
        districts.retain(ids)
      }}
      atlas=factory(renderer,data,
        i=>districts&&i>0?districts.texture(i):texture(i),
        files?i=>districts?districts.block(i):parse(files['blocks-'+i+'.json']):null,assets)
      atlas.init(initCallback)
      if(wanted)atlas.select(...wanted)
    })().catch(err=>{
      if(signal.aborted)return
      console.error(err)
      if(wanted){
        if(onError)onError(err)
        else{initCallback();alert('市域暂时无法载入，请重试。')}
      }
    }).finally(()=>{if(!signal.aborted){pending=null;if(atlas||!onError)status.hidden=true}})
  }
  return {
    init(fn,fail){initCallback=fn;onError=fail},select,get loading(){return !atlas},get detailReady(){return atlas?.detailReady},
    get camera(){return atlas?.camera},get controls(){return atlas?.controls},
    exit(){wanted=null;controller?.abort();pending=null;districts?.retain([]);atlas?.exit();status.hidden=true},cancel(){atlas?.cancel()},
    resize(){atlas?.resize()},reset(){atlas?.reset()},next(i){atlas?.next(i)},
    update(dt,keys){atlas?.update(dt,keys)},draw(force){atlas?.draw(force)},meta(){return atlas?.meta()||''}
  }
}
