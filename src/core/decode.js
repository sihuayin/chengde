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
  const tiles=files['graded.bin']?prepareTerrain(new Int16Array(files['graded.bin'].buffer),new Int16Array(files['summits49.bin'].buffer)):null
  return {files,tiles}
}
