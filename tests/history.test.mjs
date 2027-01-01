import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {parse} from '../unified/story.mjs'
import {buildSync} from 'esbuild'
const file='inbox/hitler-ep00-introduction.json'
const raw=fs.readFileSync(file,'utf8')
const pilot=JSON.parse(raw)
const change=(s,animationMode='2d')=>parse(JSON.stringify({...pilot,scenes:[{...pilot.scenes[1],animationMode,history:s}]}))
test('official Chapter 01 complete, no added or missing narration',()=>{
 const original=fs.readFileSync('scripts/hitler-ep00-narration-hi.txt','utf8').split('Chapter 02')[0].split('\n').slice(1).join(' ').trim().replace(/\s+/g,' ')
 const plan=parse(raw)
 assert.deepEqual(plan.scenes[0].lines.map(l=>l.text),['एडॉल्फ हिटलर।','कौन था यह व्यक्ति?'])
 assert.throws(()=>change({set:'portrait1938',year:1945,source:6}))
 assert.equal(plan.scenes.slice(1).flatMap(s=>s.lines.map(l=>l.text)).join(' '),original)
 assert.equal(plan.scenes.length,16)
 assert.ok(plan.scenes.every(s=>s.history&&s.lines.every(l=>l.voice==='mithi:satvik')))
})
test('reject unsupported borders, missing source, invalid ages and anachronisms',()=>{
 for(const [set,year,extra] of [['atlas',1939],['radio',1889],['street',1900,{residents:['reader']}],['street',1930,{source:78}],['ruins',1945,{plate:'austria1889'}]]){
  assert.throws(()=>change({set,year,source:0,...extra}))
 }
 for(const year of [1914,1930,1938,1945])assert.equal(change({set:'atlas',year,source:0}).scenes[0].history.year,year)
})
test('historical strict modes and browser module graph',()=>{
 for(const mode of ['2d','3d','hybrid'])assert.equal(change({set:'government',year:1933,source:0},mode).scenes[0].mode,mode)
 assert.throws(()=>change({set:'newspaper',year:1933,source:0},'3d'))
 assert.ok(buildSync({bundle:true,entryPoints:['unified/frame.js'],write:false}).outputFiles[0].contents.length>0)
})
test('archive assets are explicitly allowed by set, year and strict 2D only',()=>{
 const h={set:'ruins',year:1945,source:0,archive:'berlin-street-1945'}
 assert.equal(change(h).scenes[0].history.archive,h.archive)
 for(const mode of ['hybrid','3d'])assert.throws(()=>change(h,mode),/archive scene/)
 for(const altered of [{archive:'unknown'},{set:'street'},{year:1944},{plate:'ruins1945'},{residents:['reader']}])assert.throws(()=>change({...h,...altered}))
 const d=JSON.parse(raw)
 for(const extra of [{background:'fake'},{actors:[{asset:'reader'}]},{map:[[0,0],[1,1]]},{speech:[{speaker:'reader',text:'Hello'}]}]){
  assert.throws(()=>parse(JSON.stringify({...d,scenes:[{...d.scenes[1],...extra}]})),/archive scene/)
 }
})
test('each selected historical archival photo has a pinned source and actual date',()=>{
 const a=JSON.parse(fs.readFileSync('historical/archive.json'))
 const scenes=parse(raw).scenes.filter(s=>s.history.archive)
 assert.equal(scenes.length,8)
 for(const s of scenes){
  const row=a[s.history.archive]
  assert.match(row.sha256,/^[a-f0-9]{64}$/)
  assert.match(row.source,/^https:\/\/commons.wikimedia.org\/wiki\/File:/)
  assert.match(row.url,/^https:\/\/upload.wikimedia.org\//)
  for(const k of ['date','place','credit','license','licenseUrl','caption','note'])assert.ok(row[k])
  assert.ok(row.width>0&&row.height>0&&row.bytes>0)
 }
})
test('approved full Episode 00 preserves all eight chapters and pilot opening hook',()=>{
 const doc=parse(fs.readFileSync('inbox/hitler-ep00-full.json','utf8'))
 const source=fs.readFileSync('scripts/hitler-ep00-narration-hi.txt','utf8').replace(/^Chapter .*$/gm,'').trim().replace(/\s+/g,' ')
 const actual=doc.scenes.flatMap(s=>s.lines.map(l=>l.text)).join(' ')
 assert.equal(actual,'एडॉल्फ हिटलर। कौन था यह व्यक्ति? '+source)
 assert.equal(doc.scenes.length,90)
 assert.equal(doc.scenes.flatMap(s=>s.lines).length,96)
 assert.ok(doc.scenes.every(s=>s.lines.every(l=>l.voice==='mithi:satvik')))
 assert.ok(doc.scenes.every(s=>s.history.archive!=='ischl-1890s'))
 const ids=new Set(doc.scenes.filter(s=>s.history.archive).map(s=>s.history.archive))
 assert.equal(ids.size,29)
})
test('sourced July 1932 chart cannot be used for other years or 3D',()=>{
 assert.equal(change({set:'election1932',year:1932,source:0}).scenes[0].history.set,'election1932')
 assert.throws(()=>change({set:'election1932',year:1933,source:0}))
 assert.throws(()=>change({set:'election1932',year:1932,source:0},'3d'))
})
