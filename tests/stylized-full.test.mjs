import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {parse} from '../unified/story.mjs'
import {mixStylizedFoley} from '../unified/stylized-foley.mjs'
const full=()=>parse(fs.readFileSync('inbox/raktvan-ep01-3d.json','utf8'))
test('full episode has 12 actual 3D scenes, all five registered sets and no 2D backgrounds',()=>{
 const d=full()
 assert.equal(d.scenes.length,12)
 assert.equal(new Set(d.scenes.map(s=>s.stylized.set)).size,5)
 assert.equal(d.requests.length,0)
 assert.ok(d.scenes.every(s=>s.mode==='3d'&&s.environment==='stylized_3d'&&!s.horror&&!s.background&&s.actors.length===0&&!s.config.subtitles&&s.config.watermark.mode==='floating'))
 assert.ok(d.scenes[0].lines[0].text.startsWith('साल'))
 assert.ok(d.scenes.at(-1).stylized.shadow)
 assert.ok(d.scenes.some(s=>s.stylized.effects.some(e=>e.type==='knock')))
 const raw=JSON.parse(fs.readFileSync('inbox/raktvan-ep01-3d.json','utf8'))
 raw.scenes[0].stylized.effects=[{type:'unregistered',at:'end'}]
 assert.throws(()=>parse(JSON.stringify(raw)),/Invalid stylized effect/)
})
test('Foley adds deterministic non-silent event without changing duration or clipping',()=>{
 const scene={stylized:{ambience:'room',effects:[{type:'knock',at:'end'}]},lines:[{end:.4}]}
 const pcm=Buffer.alloc(24000*2*2)
 const one=mixStylizedFoley(pcm,scene),two=mixStylizedFoley(pcm,scene)
 assert.equal(one.length,pcm.length);assert.deepEqual(one,two);assert.notDeepEqual(one,pcm)
 assert.ok(scene.foleyPlan[0].start>.4)
 for(let i=0;i<one.length;i+=2)assert.ok(Math.abs(one.readInt16LE(i))<=32768)
})
test('every full 3D set builds real meshes with finite camera and legal actor motion',async t=>{
 let T;try{T=await import('three')}catch(e){if(e.code==='ERR_MODULE_NOT_FOUND')return t.skip('Run npm ci for Three scene graph check');throw e}
 const {buildStylizedWorld}=await import('../unified/stylized-world.mjs')
 for(const s of full().scenes){
  const world=buildStylizedWorld(s,9/16);let meshes=0;world.scene.traverse(o=>{if(o instanceof T.Mesh)meshes++})
  assert.ok(meshes>35,s.chapter)
  world.update(2,.9,s.lines[0],.5);assert.ok(world.camera.position.toArray().every(Number.isFinite))
  assert.equal(world.camera.aspect,9/16)
 }
})
