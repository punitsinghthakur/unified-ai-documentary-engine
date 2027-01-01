import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {voiceFile,hasVoice,prepareVoiceJobs,speechSignature} from '../unified/voice-cache.mjs'
import {hash} from '../unified/story.mjs'
const revision='a'.repeat(64)
const s={pronunciation:{रक्तवन:'रक्त वन'}}
const l={voice:'chatterbox:documentary',text:'रक्तवन की कहानी'}
test('raw voice key preserves legacy path and separates text, engine, profile and runtime identity',()=>{
 assert.equal(voiceFile(s,l).file,'out/cache/'+hash(JSON.stringify(['chatterbox','documentary','रक्त वन की कहानी','hi-449843a-v1']))+'.wav')
 const a=voiceFile(s,l,revision)
 assert.ok(a.file.startsWith('out/voice-cache/'))
 assert.equal(voiceFile({...s,speed:1.2},{...l,studioDialogueGain:.8},revision).file,a.file)
 for(const b of [voiceFile(s,{...l,text:'नई कहानी'},revision),voiceFile(s,{...l,voice:'chatterbox:neutral'},revision),voiceFile(s,l,'b'.repeat(64))])assert.notEqual(a.file,b.file)
 assert.ok(!voiceFile(s,{...l,voice:'indic:custom'},revision).persistent)
 assert.throws(()=>voiceFile(s,l,'invalid'),/revision/)
})
test('exact voice signatures reuse audio across graphics-only story versions and distinguish override',()=>{
 const old=fs.readFileSync('inbox/raktvan-v2-dev4b2-poc.json','utf8'),next=fs.readFileSync('inbox/raktvan-v2-dev4b3-poc.json','utf8')
 assert.equal(speechSignature(old),speechSignature(next))
 assert.notEqual(speechSignature(old),speechSignature(old,'chatterbox:neutral'))
})
test('cache planning deduplicates, observes raw WAV hits, safely regenerates truncated file',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'studio-voice-test-')),cwd=process.cwd()
 try{
  process.chdir(dir)
  const doc={scenes:[{...s,lines:[{...l},{...l}]}]}
  const first=prepareVoiceJobs(doc,revision)
  assert.deepEqual(first.stats,{unique:1,hits:0,misses:1,persistentEligible:1,mode:'persistent'})
  const file=doc.scenes[0].lines[0].file
  const wave=Buffer.alloc(48);wave.write('RIFF',0);wave.writeUInt32LE(40,4);wave.write('WAVEfmt ',8)
  wave.writeUInt32LE(16,16);wave.writeUInt16LE(1,20);wave.writeUInt16LE(1,22)
  wave.writeUInt32LE(24000,24);wave.writeUInt32LE(48000,28);wave.writeUInt16LE(2,32);wave.writeUInt16LE(16,34)
  wave.write('data',36);wave.writeUInt32LE(4,40);wave.writeInt16LE(2000,44);wave.writeInt16LE(-2000,46)
  fs.writeFileSync(file,wave)
  assert.ok(hasVoice(file));assert.equal(prepareVoiceJobs(doc,revision).stats.hits,1)
  fs.writeFileSync(file,wave.subarray(0,44))
  assert.ok(!hasVoice(file));assert.equal(prepareVoiceJobs(doc,revision).stats.misses,1)
  assert.ok(!fs.existsSync(file))
 }finally{process.chdir(cwd);fs.rmSync(dir,{recursive:true,force:true})}
})
