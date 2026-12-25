// Keep coverage numbers in the guide synchronized with the release audits.
// A changed or repeated sentence needs human review before an update.
import assert from 'node:assert/strict'
import fs from 'node:fs'

const read=file=>fs.readFileSync(file,'utf8')
const portraits=JSON.parse(read('portrait-coverage.json'))
const maps=JSON.parse(read('map-coverage.json'))
const aliases=JSON.parse(read('map-names.js').trim().slice('const mapNames='.length,-1))
const v=portraits.coverageByBranch.Vertebrata
const art=portraits.modernPortraits
const waters=maps.nativeWaters
const alternate=waters.fishbaseAlternate+waters.sealifebaseAlternate
const primary=waters.fishbasePrimary+waters.sealifebasePrimary
const sum=values=>Object.values(values).reduce((a,b)=>a+b,0)
const total=maps.counts.searchable
assert.equal(v.species+v.synonyms+v.genus+v.family,v.binomials,'Check the vertebrate coverage claim')
assert.equal(portraits.painted,total,'Check the claim of universal painted examples')
const write=process.argv.includes('--write')
const changed=[]
function update(file,rules){
 const original=read(file)
 let result=original
 for(const [prefix,suffix,n] of rules){
  const candidates=Array.from(result.matchAll(/\b[0-9][0-9,]*(?=\s)/g)).filter(m=>
   result.slice(0,m.index).endsWith(prefix)&&result.startsWith(suffix,m.index+m[0].length))
  assert.equal(candidates.length,1,'Review coverage text: '+prefix+'…'+suffix)
  const left=candidates[0].index,right=left+candidates[0][0].length
  assert(Number.isSafeInteger(n)&&n>=0)
  result=result.slice(0,left)+n.toLocaleString('en-US')+result.slice(right)
 }
 if(result!==original)changed.push([file,result])
}

update('README.md',[
 ['Choose a painting to follow that species. **',' catalog entries',portraits.gallery.plates],
 ['Every searchable record has a painted example. ',' have one from',art.species+art.synonym+art.genus+art.family],
 ['That includes **all ',' vertebrates with',v.binomials],
 ['names** in this catalog. Of those, ',' have their own plate',v.species],
 ['have their own plate and ',' match a reviewed synonym',v.synonyms],
 ['match a reviewed synonym. The remaining ',' show a labeled relative',v.genus+v.family],
 ['Every searchable cellular record has a map. **',' entries**',maps.counts.direct],
 ['linked to the entry itself. Another ',' have historical maps',maps.counts.historical],
 ['For ',' entries, the source uses a different name.',maps.counts.nameLink],
 ['the label says so. For ',' entries, Eon identifies',maps.counts.relatives],
 ['For ',' entries, **Records** lets you compare',sum(maps.comparisonEntries)],
 ['This view is available for ',' species. Diamonds',alternate+primary],
 ['**Search** uses the ',' cellular entries',total],
 ['cellular entries in a snapshot of ',' [NCBI Taxonomy]',portraits.total]
])
update('docs/geography.md',[
 ['connects ',' entries to the regions in WCVP 16.',maps.plantNames.homotypic+maps.plantNames.synonym],
 ['Of these, ',' names share a type.',maps.plantNames.homotypic],
 ['In the other ',' cases, Kew treats the name',maps.plantNames.synonym],
 ['The collection index covers ',' species in',maps.directSources.museum],
 [' species in ',' reporting areas across',sum(maps.collectionAreas)],
 [' reporting areas across ',' published datasets',Object.keys(maps.collectionAreas).length],
 ['The coverage report counts ',' entries with two',sum(maps.comparisonEntries)],
 ['Of these entries, ',' have three views',sum(maps.threeViews)],
 ['The report lists ',' under `fourViews`',sum(maps.fourViews)],
 ['For ',' entries, **Show type specimen country**',sum(maps.typeCountries)],
 ['`comparisons` breakdown counts ',' additional views',sum(maps.comparisons)],
 ['For ',' living species with a comparison',maps.comparisonEntries.study],
 ['supplies the primary map for ',' entries and an alternate',primary],
 ['entries and an alternate view for ',' occurrence, marine',alternate],
 ['in `nativeWaters`. The ',' species are counted',alternate+primary],
 ['in the published map enter search. The ',' alternate names',Object.values(aliases).flat().length]
])
for(const [file,contents] of changed){
 if(!write)throw Error('Outdated counts in '+file+'. Run node tools/coverage-docs.mjs --write')
 fs.writeFileSync(file,contents)
}
console.log('Verified museum and map coverage counts. Updated',changed.length,'files.')
