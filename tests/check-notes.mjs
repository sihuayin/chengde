import {notebook} from '../src/ui/notes.js'
import assert from 'node:assert/strict'
let value=JSON.stringify({stars:[1,1,500,-3,'a'],route:7,last:{i:0}})
const memory=()=>({getItem:()=>value,setItem:(k,v)=>{value=v}})
const a=notebook(120,memory)
assert.deepEqual(a.book.stars,[1]);assert.equal(a.book.last,null)
for(const i of [1,2,3,2])a.visit(i)
for(const i of [0,48,119])a.toggle('route',i)
a.move(1,-1);a.move(2,1)
const b=notebook(120,memory)
assert.deepEqual(b.book.route,[48,0,119]);assert.deepEqual(b.book.seen,[2,3,1])
const c=notebook(120,()=>{throw Error('disabled')})
c.toggle('stars',8);assert.equal(c.persistent,false);assert.deepEqual(c.book.stars,[8])
console.log('Book, local persistence, order, invalid input and unavailable storage passed')
