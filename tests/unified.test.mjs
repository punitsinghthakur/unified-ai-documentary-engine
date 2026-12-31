import {test} from 'node:test'
import assert from 'node:assert/strict'
import {parse} from '../unified/story.mjs'
import fs from 'node:fs'
test('Hindi dialogue tracks names across scenes and generates explicit voices',()=>{
 const plan=parse('मोहन: नमस्ते।\nरीना: कैसे हो?\nमोहन: अच्छा हूँ।',false)
 assert.deepEqual(plan.cast,['मोहन','रीना'])
 assert.deepEqual(plan.scenes.map(s=>s.lines[0].voice),['mithi:satvik','mithi:charvi','mithi:satvik'])
})
test('strict modes and documentary evidence',()=>{
 assert.throws(()=>parse('{"config":{"animationMode":"3d"},"scenes":[{"animationMode":"2d","text":"x"}]}'))
 assert.throws(()=>parse('{"meta":{"kind":"documentary"},"scenes":[{"text":"x"}]}'))
})
test('all mine views and legacy narration survive normalization',()=>{
 const p=parse(fs.readFileSync('examples/raniganj-1989-2d.json','utf8'))
 assert.equal(new Set(p.scenes.map(s=>s.mineView)).size,19)
 assert.ok(p.scenes.every(s=>s.mode==='2d'&&s.lines.length))
})
test('deduplicate asset requests',()=>{
 const p=parse(JSON.stringify({scenes:Array(2).fill({text:'x',background:'ridge'})}))
 assert.equal(p.requests.length,1)
})
test('legacy narrator choices cannot silently switch engines',()=>{
 const story=voiceMode=>JSON.stringify({voiceMode,scenes:[{text:'नमस्ते'}]})
 assert.equal(parse(story('indic-female')).scenes[0].lines[0].voice,'indic:female')
 assert.throws(()=>parse(story('auto')))
})
