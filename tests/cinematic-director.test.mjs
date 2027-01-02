import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {parse} from '../unified/story.mjs'
import {resolveDirector} from '../unified/cinematic-director.mjs'
import {readRegisteredModels} from '../unified/model-assets.mjs'
import {loadStylizedModels} from '../unified/stylized-model.mjs'
import {buildStylizedWorld} from '../unified/stylized-world.mjs'
import {cameraShots,ease} from '../unified/stylized-motion.mjs'
import {productionOptions,applyProductionOptions} from '../unified/studio-options.mjs'
import {speechSignature} from '../unified/voice-cache.mjs'
const raw=()=>JSON.parse(fs.readFileSync('inbox/raktvan-v2-dev4c1-poc.json','utf8'))
const prior=()=>JSON.parse(fs.readFileSync('inbox/raktvan-v2-dev4b4-poc.json','utf8'))
const doc=()=>parse(JSON.stringify(raw()))
const timed=(s)=>{
 s.lines.forEach((l,i)=>{l.start=.16+i*2;l.end=1.65+i*2})
 s.renderDuration=4.5;return s
}
async function make(s,aspect,t){
 if(!['arjun','gauri'].every(id=>fs.existsSync('out/assets/'+id+'-blender-v3.glb'))){
  if(process.env.STUDIO_REQUIRE_MODEL==='1')assert.fail('Required GLB missing')
  t.skip('Generate V3 models');return null
 }
 return buildStylizedWorld(s,aspect,await loadStylizedModels(readRegisteredModels(s).models))
}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`)
test('auto director chooses follow, establish, reveal and dialogue with exact previous speech/assets',()=>{
 const d=doc()
 assert.deepEqual(d.scenes.map(s=>resolveDirector(s.stylized,s.lines).shot),['follow','establish','reveal','dialogue'])
 const copy=raw();copy.meta.productionNotes=prior().meta.productionNotes
 for(const s of copy.scenes)delete s.stylized.director
 assert.deepEqual(copy,prior())
 assert.equal(speechSignature(JSON.stringify(raw())),speechSignature(JSON.stringify(prior())))
 const old=parse(JSON.stringify(prior()));assert.ok(old.scenes.every(s=>resolveDirector(s.stylized,s.lines)===null))
 applyProductionOptions(d,productionOptions({STUDIO_DIRECTOR:'off'}));assert.ok(d.scenes.every(s=>!s.directorAsset&&!s.stylized.director))
 assert.throws(()=>productionOptions({STUDIO_DIRECTOR:'unknown'}),/Invalid STUDIO_DIRECTOR/)
})
test('reject invalid preset, cue, intent and incompatible environment, no silent fallback',()=>{
 for(const mutate of [
  d=>d.scenes[0].stylized.director.preset='unknown',
  d=>d.scenes[0].stylized.director.intent='unknown',
  d=>d.scenes[2].stylized.director.reveal.line=99,
  d=>d.scenes[2].stylized.director.reveal.seconds=30,
  d=>d.scenes[2].stylized.director.reveal.target='unknown',
  d=>d.scenes[0].stylized.director.intent='dialogue'
 ]){
  const d=raw();mutate(d);assert.throws(()=>parse(JSON.stringify(d)),/Director|director|Reveal|Dialogue/)
 }
})
test('actual GLB follow tracks current cast positions and projects conservative body proxies safely in both orientations',async t=>{
 for(const aspect of [9/16,16/9]){
  const s=timed(doc().scenes[0]),w=await make(s,aspect,t);if(!w)return
  let z0
  for(let i=0;i<=20;i++){
   w.update(i*4.5/20,i/20)
   if(i===0)z0=w.directorStats.target[2]
   assert.ok(w.directorStats.maxCurrentNdc<.81)
  }
  assert.ok(z0-w.directorStats.target[2]>1.9)
  w.update(1.35,.3);const pose=w.camera.position.toArray(),q=w.camera.quaternion.toArray()
  w.update(4.5,1);w.update(1.35,.3)
  pose.forEach((n,i)=>near(n,w.camera.position.toArray()[i]));q.forEach((n,i)=>near(n,w.camera.quaternion.toArray()[i]))
  w.dispose()
 }
})
test('dialogue camera biases actual Gauri line, keeps both upper-body proxies framed and eases boundaries',async t=>{
 const s=timed(doc().scenes[3]),w=await make(s,9/16,t);if(!w)return
 w.update(.1,.1);const start=w.directorStats.target[0]
 w.update(.8,.2,s.lines[0]);assert.equal(w.directorStats.focus,'gauri');assert.ok(w.directorStats.focusWeight>.5)
 assert.ok(w.directorStats.target[0]>start+.2);assert.ok(w.directorStats.maxCurrentNdc<.83)
 w.update(1.65,.4);assert.equal(w.directorStats.focus,null);near(w.directorStats.target[0],start)
 w.dispose()
})
test('reveal is synchronized to actual line end and reaches preserved shrine shot; seek-safe',async t=>{
 const s=timed(doc().scenes[2]),w=await make(s,9/16,t);if(!w)return
 w.update(1.64,.4);assert.equal(w.directorStats.revealProgress,0)
 w.update(1.95,.5);near(w.directorStats.revealProgress,.5)
 w.update(2.25,.6);near(w.directorStats.revealProgress,1)
 assert.deepEqual(w.directorStats.target,cameraShots['shrine-bank'].to)
 w.update(1.95,.5);near(w.directorStats.revealProgress,.5);w.dispose()
})
test('manual camera path remains mathematically identical when director is absent',async t=>{
 const s=timed(parse(JSON.stringify(prior())).scenes[0]),w=await make(s,9/16,t);if(!w)return
 w.update(.9,.3);assert.equal(w.directorStats,undefined)
 const shot=cameraShots[s.stylized.camera],p=ease(.3)
 shot.from.map((x,i)=>x+shot.move[i]*p).forEach((x,i)=>near(x,w.camera.position.toArray()[i]))
 w.dispose()
})
