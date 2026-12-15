export class DownloadError extends Error {}

export async function download(path,name,onProgress,signal){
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
