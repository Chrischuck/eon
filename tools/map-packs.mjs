// Read the same small files used by the folder build without evaluating them.
// Reject changes to the contents, bucket number or opening gecko geometry.
import {readFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'

export function readMapPacks(root='.'){
 const text=path=>readFileSync(join(root,path),'utf8').trim()
 const index=text('map-index.js')
 const prefix='const mapIndex='
 assert(index.startsWith(prefix)&&index.endsWith(';'))
 const manifest=JSON.parse(index.slice(prefix.length,-1))
 assert.equal(manifest.length,1024)
 const folder='assets/geography/maps'
 assert.equal(readdirSync(join(root,folder)).filter(x=>x.endsWith('.js')).length,manifest.length)
 const hash=createHash('sha256')
 const parts=Array.from({length:manifest.length},(_,i)=>{
  const filename=folder+'/'+i+'.js'
  const record=text(filename)
  const start='mapIndex['+i+']="'
  assert(record.startsWith(start)&&record.endsWith('";'),'Wrong map file '+filename)
  const data=record.slice(start.length,-2)
  assert(data.length%4===0&&/^[A-Za-z0-9+/]+={0,2}$/.test(data),'Damaged map data in '+filename)
  hash.update(data+'\n')
  return data
 })
 assert.equal(hash.digest('hex'),manifest.sha256,'Map data changed. Rebuild the map index.')
 const id=481883
 const gecko=JSON.parse(gunzipSync(Buffer.from(parts[id%parts.length],'base64')))[id]
 assert.equal(gecko[0],'gard')
 assert.deepEqual(manifest.gecko,gecko.slice(0,4))
 return parts
}
