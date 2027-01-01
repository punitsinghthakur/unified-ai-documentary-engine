import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {parse} from '../unified/story.mjs'
test('Chatterbox is an explicit story and line voice, with untouched default',()=>{
 const doc=parse(fs.readFileSync('examples/chatterbox-hindi.json','utf8'))
 assert.deepEqual(doc.scenes.flatMap(s=>s.lines.map(l=>l.voice)),['chatterbox:documentary','chatterbox:suspense'])
 const old=parse(JSON.stringify({scenes:[{text:'नमस्ते।'}]}))
 assert.equal(old.scenes[0].lines[0].voice,'mithi:satvik')
})
