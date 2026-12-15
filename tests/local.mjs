import {spawn,execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
import {once} from 'node:events'
import {mkdtempSync} from 'node:fs'
const zip=resolve(process.argv[2]||'dist/承德三维漫游_V348_本地完整版.zip')
const tmp=mkdtempSync('build/local-')
execFileSync('python3',['-m','zipfile','-e',zip,tmp])
const service=spawn('python3',[resolve(tmp,'Chengde-V348/launch.py'),'--no-open'],{stdio:['ignore','pipe','inherit']})
try{
 const [line]=await once(service.stdout,'data')
 const url=line.toString().match(/http:\/\/127\.0\.0\.1:\d+\//)[0]
 console.log('Testing local edition',url)
 const test=spawn(process.execPath,['tests/e2e.mjs',url,'local'],{stdio:'inherit'})
 const [status]=await once(test,'exit')
 if(status!==0)throw Error('Local UI test failed')
}finally{service.kill('SIGINT')}
