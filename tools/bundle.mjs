import {build} from 'esbuild'
const worker=await build({entryPoints:['src/core/worker.js'],bundle:true,minify:true,write:false})
const pack=await build({entryPoints:['src/core/packWorker.js'],bundle:true,minify:true,write:false})
const route=await build({entryPoints:['src/ui/routeWorker.js'],bundle:true,minify:true,write:false})
await build({entryPoints:['src/core/startup.js'],bundle:true,minify:true,format:'iife',outfile:'build/startup.js'})
await build({entryPoints:['src/core/app.js'],bundle:true,minify:true,loader:{'.png':'dataurl','.webp':'dataurl','.css':'text','.html':'text'},format:'iife',outfile:'build/bundle.js',define:{ROUTE_SOURCE:JSON.stringify(route.outputFiles[0].text),PACK_SOURCE:JSON.stringify(pack.outputFiles[0].text),DECODE_SOURCE:JSON.stringify(worker.outputFiles[0].text)}})
