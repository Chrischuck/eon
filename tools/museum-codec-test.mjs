import assert from 'node:assert/strict'
import {packMuseum,unpackMuseum} from './museum-codec.mjs'

// The shortest rows have no provenance fields. Longer rows can have
// credits only, a field note, or a status with no preceding note.
const data={
 museumPortraits:{
  5:[10000005,'Genus first','First bird','Birds',['Family'],['bird','first-bird']],
  11:[10000011,'Genus second','Genus second','Birds',['Family'],['sea','genus-second']],
  17:[87,'Another plant','Fern','Plants',[],['flora','123-1777',null,'45-6']],
  20:[10000020,'Genus bird','Bird','Birds',['Family'],null,null,'Extinct'],
  30:[10000030,'Genus small','Little bird','Birds',['Nickname','Family']],
  44:[10000044,'Genus fox','Fox’s bird','Birds',['Family'],['bird','fox-bird'],['Note','https://example.org']],
  wsc10:[20000010,'Aranea first','Spider','Arachnids',[],null,['Record','https://example.org']],
  wsc2:[20000002,'Aranea other','Other spider','Arachnids',[]]
 },
 museumBranches:{
  1:[5,'genus','Genus'],
  2:[11,'family','Family','Subfamily'],
  3:[17,'group','Ferns'],
  4:[30,'family','Family']
 },
 museumSynonyms:{10:[11,'reference','name','old name']},
 museumClades:{birds:'Aves'},
 mapNames:{5:['Old name']}
}
const original=JSON.stringify(data)
const packed=packMuseum(data)
const encoded=JSON.stringify(packed)
const restored=unpackMuseum(JSON.parse(encoded))
assert.equal(JSON.stringify(data),original)
assert.equal(JSON.stringify(restored),original)
assert.notEqual(restored.museumPortraits[5][4],restored.museumPortraits[11][4])
assert.equal(JSON.stringify(packMuseum(restored)),encoded)
const unsupported=JSON.parse(encoded)
unsupported[0]++
assert.throws(()=>unpackMuseum(unsupported),/Invalid museum/)
for(const index of [1,5]){
 const truncated=JSON.parse(encoded)
 truncated[index][2].pop()
 assert.throws(()=>unpackMuseum(truncated),/Invalid museum/)
}
console.log('Museum round trip, shared names, original keys, optional fields and damaged tables passed')
