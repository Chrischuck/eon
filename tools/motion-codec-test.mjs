// Exercise the browser decoder with integer wraparound and invalid input.
import assert from 'node:assert/strict'
import {packMotion,unpackMotion} from './motion-codec.mjs'

const encode=a=>Buffer.from(a.buffer).toString('base64')
const source={ids:[7,10],ages:[0,2,5,8],
 points:encode(new Int16Array([32767,-32768,-1,0,1,234,-32768,32767,1,0,-17,251,0,-1,2,199,3,841])),
 indices:encode(new Uint32Array([0,1,2,65535,65536,0xffffffff,0,0x80000000,1])),
 poles:encode(Int16Array.from({length:32},(_,i)=>[32767,-32768,0,-32768,32767,1,0][i%7]))}
const bytes=packMotion(source)
const framed=Buffer.concat([Buffer.alloc(7),bytes,Buffer.alloc(3)])
const result=unpackMotion(framed.subarray(7,-3))
assert.deepEqual(result.ids,source.ids)
assert.deepEqual(result.ages,source.ages)
for(const name of ['poles','points','indices'])assert.equal(encode(result[name]),source[name],name)
for(const sample of [bytes.subarray(0,3),bytes.subarray(0,9),bytes.subarray(0,-1),framed.subarray(7)])
 assert.throws(()=>unpackMotion(sample),/motion/)
assert.throws(()=>packMotion({...source,ages:[1,2]}))
console.log('Rotation acceleration, signed vertices, large triangle indices and malformed input passed')
