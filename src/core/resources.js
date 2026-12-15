import {decode} from './decode.js'
import {strFromU8} from 'fflate'
export class DownloadError extends Error {}

// Show download progress before decoding, including on the first visit to the atlas.
function downloadArchive(el){
  const name=el.id==='payload'?'主城':'市域'
  const status=document.getElementById('status')
  return new Promise((resolve,reject)=>{
    const request=new XMLHttpRequest()
    request.open('GET',el.dataset.src)
    request.responseType='arraybuffer'
    const label='正在下载'+name+'数据'
    status.textContent=label
    request.onprogress=({loaded,total,lengthComputable})=>{
      const size=(loaded/1048576).toFixed(1)+' MiB'
      status.textContent=label+' · '+(lengthComputable&&total?Math.floor(loaded/total*100)+'%':size)
    }
    const fail=()=>reject(new DownloadError(name+'数据未能载入，请检查网络后重试。'))
    request.onerror=request.onabort=request.ontimeout=fail
    request.onload=()=>{
      if(request.status!==200||!request.response?.byteLength)return fail()
      status.textContent='正在展开'+name+'数据'
      resolve(new Uint8Array(request.response))
    }
    request.send()
  })
}
export async function readBundle(id){
  const el=document.getElementById(id)
  if(!el)return null
  // Pages fetches binary archives only when needed. Offline HTML embeds base64.
  const input=el.dataset.src?await downloadArchive(el):el.textContent.trim()
  let worker,url
  try{
    url=URL.createObjectURL(new Blob([DECODE_SOURCE],{type:'text/javascript'}))
    worker=new Worker(url)
    const result=await new Promise((resolve,reject)=>{
      worker.onerror=e=>{e.preventDefault();reject(new Error(e.message))}
      worker.onmessage=({data})=>data.error?reject(new Error(data.error)):resolve(data)
      worker.postMessage(input)
    })
    el.remove()
    return result
  }catch{
    // Browsers can disable workers on local file URLs.
    const result=decode(input)
    el.remove()
    return result
  }finally{worker?.terminate();if(url)URL.revokeObjectURL(url)}
}
export async function getBytes(path){
  const response=await fetch(path)
  if(!response.ok)throw Error('资源读取失败 '+path)
  return new Uint8Array(await response.arrayBuffer())
}
export function parse(bytes){return JSON.parse(strFromU8(bytes))}
export function lazyAtlas(factory,renderer,status){
  let pending,atlas,initCallback,wanted=null
  function select(...args){
    if(atlas)return atlas.select(...args)
    wanted=args
    if(pending)return
    status.hidden=false;status.textContent='正在展开市域地形'
    pending=(async()=>{
      const bundle=await readBundle('region-data')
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
      atlas=factory(renderer,data,texture,files?i=>Promise.resolve(parse(files['blocks-'+i+'.json'])):null)
      atlas.init(initCallback)
      if(wanted)atlas.select(...wanted)
    })().catch(err=>{
      console.error(err)
      if(wanted){initCallback();alert('市域暂时无法载入，请重试。')}
    }).finally(()=>{pending=null;status.hidden=true})
  }
  return {
    init(fn){initCallback=fn},select,get loading(){return !atlas},
    get camera(){return atlas?.camera},get controls(){return atlas?.controls},
    exit(){wanted=null;atlas?.exit();status.hidden=true},cancel(){atlas?.cancel()},
    resize(){atlas?.resize()},reset(){atlas?.reset()},next(i){atlas?.next(i)},
    update(dt,keys){atlas?.update(dt,keys)},draw(force){atlas?.draw(force)},meta(){return atlas?.meta()||''}
  }
}
