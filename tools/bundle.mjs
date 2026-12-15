import {build} from 'esbuild'
const worker=await build({entryPoints:['src/core/worker.js'],bundle:true,minify:true,write:false})
const pack=await build({entryPoints:['src/core/packWorker.js'],bundle:true,minify:true,write:false})
await build({entryPoints:['src/core/app.js'],bundle:true,minify:true,loader:{'.css':'text','.html':'text'},format:'iife',outfile:'build/bundle.js',define:{PACK_SOURCE:JSON.stringify(pack.outputFiles[0].text),DECODE_SOURCE:JSON.stringify(worker.outputFiles[0].text)}})
