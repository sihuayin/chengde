import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {VectorTile} from '@mapbox/vector-tile'
import {PbfReader} from 'pbf'
import {landmarks,mapPoints,mapSites,matchesKind} from '../src/ui/mapPlaces.js'
import {mapLabels} from '../src/ui/mapLabels.js'
import {shots} from '../src/cinema/views.js'

const sites=mapSites()
assert.equal(sites.size,shots.length+mapPoints.length)
assert.equal([...sites.values()].filter(p=>p.title==='蜜雪冰城').length,3)
assert.equal(sites.get('避暑山庄').x,sites.get('丽正门').x)
assert.notEqual(sites.get('避暑山庄').pin.x,sites.get('丽正门').pin.x)
assert(matchesKind({kind:'road'},'place'))
assert(!matchesKind(sites.get('承德站'),'brand'))

// Check the curated names and coordinates against the tiles shipped with this project.
const points=new Set(),lat=40.98*Math.PI/180
const span=360/16384*111319.49*Math.cos(lat)
const tx=(117.94+180)/360*16384,ty=(1-Math.asinh(Math.tan(lat))/Math.PI)*8192
for(const file of readdirSync('geo')){
 const match=/^14-(\d+)-(\d+)\.pbf$/.exec(file)
 if(!match)continue
 const layer=new VectorTile(new PbfReader(readFileSync('geo/'+file))).layers.poi
 for(let i=0;i<layer?.length;i++){
  const f=layer.feature(i)
  if(!f.properties.name)continue
  const [p]=f.loadGeometry()[0]
  const x=Math.round((Number(match[1])+p.x/f.extent-tx)*span)
  const z=Math.round((Number(match[2])+p.y/f.extent-ty)*span)
  points.add([f.properties.name,x,z].join())
 }
}
for(const p of mapPoints)assert(points.has([p.title,p.x,p.z].join()),p.name)

const noop=()=>{},labels=[]
const ctx={beginPath:noop,moveTo:noop,lineTo:noop,closePath:noop,arc:noop,rect:noop,roundRect:noop,
 fill:noop,stroke:noop,strokeText:noop,measureText:s=>({width:s.length*13}),fillText:(...args)=>labels.push(args)}
for(const site of [...mapPoints,...landmarks]){
 labels.length=0
 const pin=site.pin||site
 const hit=mapLabels(ctx,sites,site,{x:10000,z:10000},site.kind,330,260,1,x=>x-pin.x,z=>z-pin.z)
 const name=site.title||site.name
 assert.equal(labels[0][0],name)
 assert.equal(hit(labels[0][1],labels[0][2]),site)
 assert.equal(hit(0,0),site)
 assert.equal(labels.filter(([,x,y])=>hit(x,y)===site).length,1,site.name)
}
console.log(landmarks.length,'model landmarks and',mapPoints.length,'verified map points')
