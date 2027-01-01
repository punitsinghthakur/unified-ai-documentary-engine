import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {applyManualChatterboxSpeed,shouldRetimePilot} from '../unified/voice-profile.mjs'
import {parse} from '../unified/story.mjs'
test('Chatterbox is an explicit story and line voice, with untouched default',()=>{
 const doc=parse(fs.readFileSync('examples/chatterbox-hindi.json','utf8'))
 assert.deepEqual(doc.scenes.flatMap(s=>s.lines.map(l=>l.voice)),['chatterbox:documentary','chatterbox:suspense'])
 const old=parse(JSON.stringify({scenes:[{text:'नमस्ते।'}]}))
 assert.equal(old.scenes[0].lines[0].voice,'mithi:satvik')
})

test('manual Chatterbox voice uses sample natural speed without changing preset or text',()=>{
 const doc={scenes:[{speed:.84,lines:[{text:'नमस्ते।',voice:'chatterbox:documentary'}]},{speed:.88,lines:[{text:'कौन है?',voice:'chatterbox:suspense'}]},{speed:.9,lines:[{text:'ठीक है।',voice:'mithi:charvi'}]}]}
 assert.equal(applyManualChatterboxSpeed(doc,'chatterbox:documentary'),true)
 assert.deepEqual(doc.scenes.map(s=>s.speed),[1,1,.9])
 assert.equal(doc.scenes[1].lines[0].voice,'chatterbox:suspense')
 assert.equal(doc.scenes[1].lines[0].text,'कौन है?')
 assert.equal(shouldRetimePilot(55,true),false)
 assert.equal(shouldRetimePilot(95,true),false)
})
test('original selection preserves authored speed and historical duration gate',()=>{
 const doc={scenes:[{speed:.84,lines:[{voice:'chatterbox:documentary'}]}]}
 assert.equal(applyManualChatterboxSpeed(doc,'original'),false)
 assert.equal(doc.scenes[0].speed,.84)
 assert.equal(shouldRetimePilot(55,false),true)
 assert.equal(shouldRetimePilot(75,false),false)
})
