import {unzipSync} from 'fflate'
import {prepareTerrain} from '../terrain/grid.js'
function fromBase64(text) {
  let bytes
  if(Uint8Array.fromBase64)bytes=Uint8Array.fromBase64(text)
  else {
    const raw=atob(text)
    bytes=new Uint8Array(raw.length)
    for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
  }
  return bytes
}
export function decode(input) {
  const files=unzipSync(typeof input==='string'?fromBase64(input):input)
  for(const [name,rows] of [['graded',1153],['summits49',769]]){
    const key=name+'.h1',encoded=files[key]
    if(!encoded)continue
    const count=769*rows
    if(encoded.length!==count*2)throw Error('高程格网大小错误')
    const heights=new Int16Array(count)
    for(let i=0;i<count;i++){
      const left=i%769?heights[i-1]:0
      const above=i>=769?heights[i-769]:0
      const corner=i>=769&&i%769?heights[i-770]:0
      const predicted=Math.min(Math.max(left,above),Math.max(Math.min(left,above),left+above-corner))
      const value=encoded[i]|(encoded[count+i]<<8)
      heights[i]=predicted+((value>>>1)^-(value&1))
    }
    files[name+'.bin']=new Uint8Array(heights.buffer)
    delete files[key]
  }
  const tiles=files['graded.bin']?prepareTerrain(new Int16Array(files['graded.bin'].buffer),new Int16Array(files['summits49.bin'].buffer)):null
  return {files,tiles}
}
