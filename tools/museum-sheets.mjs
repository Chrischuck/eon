// Keep the original sprite order identical in the portable edition, the
// Pages split and the relief. The first two sheets each contain four tiles.
import fs from 'node:fs'
import assert from 'node:assert/strict'

export const sheets=['specimens','amber','forms','branches','hominins','wildlife','lineages','journeys','clades','transitions','botany-fauna','wildlife-extra','mammals-extra','species-accurate','clades-accurate','diversity-plates','micro-and-icons','wildlife-plates-2','botany-inverts-2']
export const gridSize=index=>index<2?2:4
assert.ok(fs.readFileSync('lineage.js','utf8').includes(
 "const illustrations=['"+sheets.join("','")+"'].map(name=>'assets/'+name+'.png')"),
 'Sheet order differs from the local atlas')

export function tileBox(column,row,grid,width,height){
 const left=Math.round(column*width/grid),top=Math.round(row*height/grid)
 return {left,top,width:Math.round((column+1)*width/grid)-left,height:Math.round((row+1)*height/grid)-top}
}
