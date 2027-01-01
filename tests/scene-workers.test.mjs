import test from 'node:test'
import assert from 'node:assert/strict'
import {runSceneQueue,workerCount,recommendWorkers} from '../unified/scene-workers.mjs'
import {speechWav} from '../unified/audio.mjs'
test('bounded scene queue preserves index order despite out of order completion',async()=>{
 let active=0,peak=0
 const result=await runSceneQueue(4,2,async i=>{peak=Math.max(peak,++active);await new Promise(r=>setTimeout(r,(4-i)*3));active--;return i})
 assert.deepEqual(result,[0,1,2,3]);assert.equal(peak,2);assert.throws(()=>workerCount(5))
})
test('queue failure reaches caller and stops launching new jobs',async()=>{
 const seen=[]
 await assert.rejects(runSceneQueue(4,1,async i=>{seen.push(i);throw Error('failed')}),/failed/)
 assert.deepEqual(seen,[0])
})
test('automatic second worker requires actual speedup, identical decoded pixels and RAM headroom',()=>{
 const one={decoded:true,wallMs:100,frameDigests:['a','b'],peakTreeRssKiB:1000}
 const two={...one,wallMs:80}
 const host={cpus:4,ramBytes:16*1024**3}
 assert.equal(recommendWorkers(one,two,host).workers,2)
 for(const bad of [{...two,wallMs:94},{...two,frameDigests:['x']},{...two,peakTreeRssKiB:9*1024**2},{...two,decoded:false}])
  assert.equal(recommendWorkers(one,bad,host).workers,1)
 assert.equal(recommendWorkers(one,two,{...host,cpus:2}).workers,1)
})
test('speech stem WAV preserves all original sample bytes and duration',()=>{
 const pcm=Buffer.from([12,0,255,255,0,0])
 const wav=speechWav(pcm)
 assert.equal(wav.toString('ascii',0,4),'RIFF');assert.equal(wav.readUInt32LE(24),24000)
 assert.equal(wav.readUInt32LE(40),pcm.length);assert.deepEqual(wav.subarray(44),pcm)
 assert.throws(()=>speechWav(Buffer.alloc(1)),/Misaligned/)
})
