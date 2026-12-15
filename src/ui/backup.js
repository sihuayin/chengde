import {unzip,zip,strFromU8,strToU8} from 'fflate'
import {importNotes,exportNotes} from './plans.js'
import {importTrack,encodeTrack} from './trackData.js'

const notesName='行旅手账.json',trackName='场景轨迹.json'
const trackFile=/^场景轨迹(?:-[1-9][0-9]*)?\.json$/
const photoFile=/^([0-9]{1,13}(?:_[a-f0-9]{32}(?:[a-f0-9]{32})?)?)-([^/\\\u0000-\u001f]{1,150})\.jpg$/
const maxZip=256*1024*1024
const run=work=>new Promise((resolve,reject)=>work((error,data)=>error?reject(error):resolve(data)))

export async function makeBackup(album,book,current){
 const [pictures,tracks]=await Promise.all([album.list(),album.tracks()])
 const files={
  [notesName]:strToU8(exportNotes(book)),
  [trackName]:strToU8(current)
 }
 tracks.filter(track=>track!==current).forEach((track,i)=>{files['场景轨迹-'+(i+1)+'.json']=strToU8(track)})
 for(const {title,blob,id} of pictures){
  const label=title.replace(/[/\\\u0000-\u001f]/g,' ').slice(0,150)||'承德'
  files[id+'-'+label+'.jpg']=new Uint8Array(await blob.arrayBuffer())
 }
 const zipBytes=await run(done=>zip(files,{level:0},done))
 if(zipBytes.length>maxZip)throw Error('backup too large')
 return {zipBytes,count:pictures.length}
}

export async function readBackup(file,views,current){
 if(file.size>maxZip)throw Error('backup too large')
 let total=0
 const names=new Set()
 const input=new Uint8Array(await file.arrayBuffer())
 const files=await run(done=>unzip(input,{filter({name,originalSize}){
  const limit=name===notesName?65536:trackFile.test(name)?24*1024*1024:photoFile.test(name)?16*1024*1024:0
  if(!limit||names.has(name)||originalSize<1||originalSize>limit||(total+=originalSize)>maxZip)throw Error('invalid backup entry')
  names.add(name)
  return true
 }},done))
 if(!files[notesName]||!files[trackName])throw Error('missing backup metadata')
 const notes=importNotes(strFromU8(files[notesName]),views)
 const pictures=[],tracks=new Set(),ids=new Set()
 for(const [name,bytes] of Object.entries(files)){
  if(name===notesName)continue
  if(trackFile.test(name)){
   const data=importTrack(strFromU8(bytes)),encoded=encodeTrack(data)
   if(data.route.length&&encoded!==current)tracks.add(encoded)
   continue
  }
  const [,key,title]=photoFile.exec(name),id=key.includes('_')?key:Number(key)
  if(ids.has(id)||bytes[0]!==255||bytes[1]!==216||bytes.at(-2)!==255||bytes.at(-1)!==217)throw Error('invalid JPEG')
  const blob=new Blob([bytes],{type:'image/jpeg'})
  const source=URL.createObjectURL(blob),image=new Image()
  try{image.src=source;await image.decode()}
  finally{URL.revokeObjectURL(source)}
  ids.add(id);pictures.push({id,title,blob})
 }
 return {notes,pictures,tracks:[...tracks]}
}
