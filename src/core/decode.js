import {unzipSync} from 'fflate'
import {prepareTerrain} from '../terrain/grid.js'
export function decode(text) {
  let bytes
  if(Uint8Array.fromBase64)bytes=Uint8Array.fromBase64(text)
  else {
    const raw=atob(text)
    bytes=new Uint8Array(raw.length)
    for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
  }
  const files=unzipSync(bytes)
  const tiles=files['graded.bin']?prepareTerrain(new Int16Array(files['graded.bin'].buffer),new Int16Array(files['summits49.bin'].buffer)):null
  return {files,tiles}
}
