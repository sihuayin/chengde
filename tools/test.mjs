import {build} from 'esbuild'
import {spawnSync} from 'node:child_process'
import {readdirSync} from 'node:fs'
for(const name of readdirSync('tests').filter(n=>/^check.*\.mjs$/.test(n)).sort()){
  const {outputFiles}=await build({entryPoints:['tests/'+name],bundle:true,platform:'node',loader:{'.png':'dataurl','.webp':'dataurl'},write:false})
  const r=spawnSync(process.execPath,['-'],{input:outputFiles[0].contents,cwd:'assets',encoding:'utf8'})
  if(r.status!==0){console.error(name,r.stderr,r.stdout);process.exit(1)}
  console.log(name,'✓',r.stdout.trim().split('\n').at(-1))
}
