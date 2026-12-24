// Transport only. The renderer still consumes the original integer arrays.
// The geometry is smoothest along a vertex attribute, or along the history
// of one component of one plate's rotation. Store changes down those columns,
// with low and high bytes in separate planes so gzip can find repeated runs.
// The decoder is also embedded in the standalone GitHub Pages bootstrap.
import assert from 'node:assert/strict'
import {Buffer} from 'node:buffer'

export function packMotion({ids,ages,points,indices,poles}){
 const array=(text,T)=>{
  const bytes=Buffer.from(text,'base64')
  assert.equal(bytes.length%T.BYTES_PER_ELEMENT,0)
  return new T(bytes.buffer,bytes.byteOffset,bytes.length/T.BYTES_PER_ELEMENT)
 }
 const vertices=array(points,Int16Array),faces=array(indices,Uint32Array)
 const rotations=array(poles,Int16Array)
 assert.equal(vertices.length%6,0)
 assert.equal(faces.length%3,0)
 assert.equal(rotations.length,4*ids.length*ages.length)
 const header=Buffer.from(JSON.stringify([ids,ages,vertices.length,faces.length]))
 const bytes=Buffer.alloc(4+header.length+vertices.byteLength+faces.byteLength+rotations.byteLength)
 bytes.writeUInt32LE(header.length)
 bytes.set(header,4)
 let offset=4+header.length
 function write(values,stride,accelerate=false){
  const n=values.length,width=values.BYTES_PER_ELEMENT,shift=32-width*8
  let cursor=offset
  for(let field=0;field<stride;field++){
   let last=0,change=0
   for(let i=field;i<n;i+=stride){
    const diff=values[i]-last
    // Wrap in the source word size BEFORE zigzag, including signed overflow.
    const delta=(diff-change)<<shift>>shift
    const code=(delta<<1)^(delta>>31)
    for(let b=0;b<width;b++)bytes[cursor+b*n]=code>>>(8*b)
    cursor++
    if(accelerate)change=diff
    last=values[i]
   }
  }
  offset+=values.byteLength
 }
 write(vertices,6)
 write(faces,1)
 write(rotations,4*ids.length,true)
 assert.equal(offset,bytes.length)
 return bytes
}

export function unpackMotion(bytes){
 if(bytes.length<4)throw Error('Missing motion header')
 const size=new DataView(bytes.buffer,bytes.byteOffset,4).getUint32(0,true)
 let offset=4+size
 if(offset>bytes.length)throw Error('Truncated motion header')
 const [ids,ages,points,indices]=JSON.parse(new TextDecoder().decode(bytes.subarray(4,offset)))
 const poles=4*ids.length*ages.length
 if(!Array.isArray(ids)||!ids.length||!Array.isArray(ages)||ages.length<2||
   !Number.isSafeInteger(points)||points<=0||points%6||
   !Number.isSafeInteger(indices)||indices<=0||indices%3||
   offset+2*points+4*indices+2*poles!==bytes.length)throw Error('Invalid motion dimensions')
 function read(T,n,stride,accelerate=false){
  const values=new T(n),width=T.BYTES_PER_ELEMENT
  let cursor=offset
  for(let field=0;field<stride;field++){
   let last=0,change=0
   for(let i=field;i<n;i+=stride){
    let code=0
    for(let b=0;b<width;b++)code|=bytes[cursor+b*n]<<(8*b)
    cursor++
    const delta=(code>>>1)^-(code&1)
    values[i]=last+change+delta
    if(accelerate)change=values[i]-last
    last=values[i]
   }
  }
  offset+=values.byteLength
  return values
 }
 return {ids,ages,points:read(Int16Array,points,6),indices:read(Uint32Array,indices,1),
  poles:read(Int16Array,poles,4*ids.length,true)}
}
