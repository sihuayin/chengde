// Check the deployed codec against the original elevation bytes at build time.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {decode} from '../src/core/decode.js'

const {files}=decode(readFileSync(process.argv[2]))
for(const name of ['graded.bin','summits49.bin']){
 const original=readFileSync(new URL('../assets/'+name,import.meta.url))
 assert(original.equals(files[name]),'Elevation mismatch in '+name)
}
