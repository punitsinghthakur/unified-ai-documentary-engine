import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
import {applyMixHeadroom} from '../unified/mix-headroom.mjs'
import {measureEncoded} from '../unified/perceived-loudness.mjs'
const tone=peak=>{const b=Buffer.alloc(24000*2*2);for(let i=0;i<b.length/2;i++){const t=i/24000;let v=0;for(let k=1;k<12;k++)v+=Math.sign(Math.sin(2*Math.PI*130*k*t))/k;b.writeInt16LE(Math.max(-32767,Math.min(32767,Math.round(v*peak*18000))),i*2)}return b}
test('full-scale speech gets one constant gain and then survives real AAC encoding; safe audio is untouched',()=>{
 const loud=tone(1),dir=fs.mkdtempSync(path.join(os.tmpdir(),'headroom-'))
 try{
  const encode=b=>{const f=path.join(dir,'a.m4a');execFileSync('ffmpeg',['-v','error','-y','-f','s16le','-ar','24000','-ac','1','-i','pipe:0','-c:a','aac',f],{input:b});return measureEncoded(f).truePeakDbTP}
  assert.ok(encode(loud)>=0,'fixture reproduces the delivery failure')
  const fixed=applyMixHeadroom(loud,loud)
  assert.ok(fixed.report.applied&&fixed.report.gainDb<0&&encode(fixed.audio)<0)
  assert.equal(fixed.audio.length,loud.length);assert.deepEqual(fixed.drySpeech,fixed.audio)
  const k=10**(fixed.report.gainDb/20)
  for(let i=0;i<loud.length;i+=998)assert.ok(Math.abs(fixed.audio.readInt16LE(i)-loud.readInt16LE(i)*k)<=.5)
  const quiet=tone(.3),same=applyMixHeadroom(quiet,null)
  assert.strictEqual(same.audio,quiet);assert.equal(same.report.applied,false)
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
})

test('missing or unsafe headroom measurements fail before graphics, with no inconsistent gain report',()=>{
 const b=Buffer.alloc(24000*2);b.writeInt16LE(32000,0)
 assert.throws(()=>applyMixHeadroom(b,null,()=>({lufs:-18,truePeakDbTP:null})),/unavailable/)
 assert.throws(()=>applyMixHeadroom(b,null,()=>({lufs:null,truePeakDbTP:-2})),/unavailable/)
 assert.throws(()=>applyMixHeadroom(b,Buffer.alloc(2)),/Invalid mix/)
 let calls=0
 assert.throws(()=>applyMixHeadroom(b,b,()=>{calls++;return {lufs:-18,truePeakDbTP:1.38}}),/four full-mix attempts/)
 assert.equal(calls,5)
})
