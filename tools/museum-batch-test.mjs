// Exercise the renderer protocol, negative paths and resume behavior using
// the bundled 2x2 PNG solely as a format fixture, in an isolated checkout.
// No renderer, generated output or fake assignments touch the real gallery.
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import assert from 'node:assert/strict'
import {plan,jobFolders,survey} from './museum-plan.mjs'
import {render,review,apply,remaining} from './museum-batch.mjs'
import {readPaintings} from './museum-art.mjs'
import {checkTransparency,cellBackground} from './pack-museum.mjs'
const root=process.cwd(),tmp=fs.mkdtempSync(path.join(os.tmpdir(),'eon-studio-'))
try{
 process.chdir(tmp)
 for(const name of ['catalog.js','catalog-names-0.js','catalog-names-1.js','museum-index.js']){
  fs.symlinkSync(path.join(root,name),name)
 }
 const plates='assets/museum/plates.tsv'
 fs.mkdirSync('assets/museum/paintings',{recursive:true})
 fs.writeFileSync(plates,'')
 const bad='invalid.tsv'
 for(const text of ['6883','99883','10239','0','131567']){
  fs.writeFileSync(bad,text+'\n')
  assert.throws(()=>plan('blocked',{input:bad,grid:1}))
 }
 await assert.rejects(survey(10239),/cellular/)
 await assert.rejects(survey(131567,{limit:0}),/positive limit/)
 const deathstalkers=await survey(6882)
 assert.ok(deathstalkers.species>=6&&deathstalkers.waiting===0)
 const puffers=await survey(31031)
 assert.equal(puffers.records,puffers.binomials+puffers.otherNames)
 assert.equal(puffers.binomials,puffers.species+puffers.synonyms)
 assert.equal(puffers.waiting,0)
 const dir='jobs'
 plan(dir,{grid:2,branch:6855})
 plan(dir,{grid:2,branch:6855})
 const [first,second]=jobFolders(dir)
 const read=f=>JSON.parse(fs.readFileSync(f,'utf8'))
 const all=[first,second].flatMap(folder=>read(folder+'/plan.json').cells.map(c=>c.id))
 assert.equal(new Set(all).size,8)
 assert.throws(()=>checkTransparency(Buffer.from([255,255,255,69,255,255,255,255])),/transparent background/)
 checkTransparency(Buffer.from([0,0,0,0,255,255,255,255]))
 assert.equal(remaining(dir).awaitingRender,8)
 // A transparent neighbor should never hide a bad crop.
 const split=Buffer.alloc(4*96*48)
 for(let j=0;j<48*96;j++)if(j%96<48)split[j*4+3]=69
 checkTransparency(split)
 assert.equal(cellBackground(split,96,0,0,48,48),false)
 assert.equal(cellBackground(split,96,48,0,96,48),true)
 const renderer=path.resolve('fixture.cjs')
 fs.writeFileSync(renderer,'#!/usr/bin/env node\nprocess.stdout.write("invalid")\n',{mode:0o755})
 await assert.rejects(render(dir,renderer))
 assert.ok(!fs.existsSync(first+'/atlas.png'))
 const fixture=JSON.stringify(path.join(root,'assets/amber.png'))
 fs.writeFileSync(renderer,'#!/usr/bin/env node\nconst fs=require("node:fs")\n'+
  'const job=JSON.parse(fs.readFileSync(process.env.EON_PLAN))\n'+
  'if(process.env.EON_GRID!=="2"||fs.readFileSync(0,"utf8")!==job.prompt+"\\n")process.exit(9)\n'+
  'process.stdout.write(fs.readFileSync('+fixture+'))\n')
 assert.deepEqual(await render(dir,renderer),{created:2,retained:0})
 assert.deepEqual(await render(dir,renderer),{created:0,retained:2})
 assert.equal((await review(dir)).sheets,2)
 const blank=read(dir+'/blank-review.json')
 assert.ok(blank.approvals.every(d=>d.ids.length===0))
 const file='approved.json'
 function run(entries){
  fs.writeFileSync(file,JSON.stringify({version:1,approvals:entries}))
  return apply(dir,file)
 }
 const [a,b]=blank.approvals
 await assert.rejects(run([{...a,ids:[all[4]]}]),/Unknown/)
 await assert.rejects(run([{...a,ids:[all[0]],digest:'stale'}]),/changed/)
 await assert.rejects(run([{...a,sheet:'../',ids:[all[0]]}]),/Invalid/)
 await assert.rejects(run([{...a,ids:[all[0]]},{...b,ids:[all[4]]}]),/Duplicate painting/)
 assert.equal(Object.keys(readPaintings()).length,0)
 const approved=[{...a,ids:[all[0]]},{...b,ids:[all[5]]}]
 assert.deepEqual(await run(approved),{added:2,retained:0})
 assert.deepEqual(await run(approved),{added:0,retained:2})
 assert.equal(Object.keys(readPaintings()).length,2)
 assert.equal(fs.readFileSync(plates,'utf8').trim().split('\n').length,2)
 let tsv=''
 const statsAfterApply=await survey(6855,{limit:4},chunk=>{tsv+=chunk})
 assert.equal(statsAfterApply.broader,0)
 assert.equal(statsAfterApply.waiting,statsAfterApply.genus+statsAfterApply.family)
 assert.ok(statsAfterApply.species>=59)
 assert.equal(tsv.match(/^# /gm).length,4)
 fs.writeFileSync('gaps.tsv',tsv)
 const [batch]=plan('from-gaps',{input:'gaps.tsv',branch:6855,grid:2})
 const cells=read(batch+'/plan.json').cells
 assert.equal(cells.length,4)
 assert.ok(cells.every(c=>c.id!==all[0]&&c.id!==all[5]&&tsv.includes('# '+c.latin+' · ')))
 const {rows,...stats}=remaining(dir)
 assert.deepEqual(stats,{sheets:2,total:8,covered:2,awaitingRender:0,awaitingReviewOrRetry:6})
 assert.deepEqual(rows.map(r=>Number(r.split('\t')[0])),all.filter((id,k)=>k!==0&&k!==5))
 fs.writeFileSync('redraw.tsv',rows.join('\n')+'\n')
 plan('retry',{input:'redraw.tsv',grid:2})
 assert.deepEqual(jobFolders('retry').map(f=>read(f+'/plan.json').grid),[2,1,1])
 fs.appendFileSync(first+'/labels.tsv','changed\n')
 await assert.rejects(run(approved),/Changed labels/)
 console.log('Batch renderer, checks, partial review, duplicate rejection and replay passed')
}finally{
 process.chdir(root)
 fs.rmSync(tmp,{recursive:true,force:true})
}
