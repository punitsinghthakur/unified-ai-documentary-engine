import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as T from 'three'
import {parse} from '../unified/story.mjs'
import {speechSignature} from '../unified/voice-cache.mjs'
import {resolveDirector} from '../unified/cinematic-director.mjs'
import {readRegisteredModels} from '../unified/model-assets.mjs'
import {loadStylizedModels} from '../unified/stylized-model.mjs'
import {buildStylizedWorld} from '../unified/stylized-world.mjs'
import {productionOptions,applyProductionOptions} from '../unified/studio-options.mjs'
const path='inbox/raktvan-v2-dev4c3-poc.json',previous='inbox/raktvan-v2-dev4c2-poc.json'
const raw=()=>JSON.parse(fs.readFileSync(path,'utf8'))
const doc=()=>parse(JSON.stringify(raw()))
const timed=s=>{s.lines.forEach((l,i)=>{l.start=.2+i*2;l.end=1.8+i*2});s.renderDuration=4.2;return s}
const near=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<e,`${a} != ${b}`)
async function world(s,aspect,t){
 if(!['arjun-blender-v3','gauri-blender-v3','raktvan-guardian-blender-v1'].every(n=>fs.existsSync('out/assets/'+n+'.glb'))){
  if(process.env.STUDIO_REQUIRE_MODEL==='1')assert.fail('Required GLB missing')
  t.skip('Generate registered GLBs');return
 }
 return buildStylizedWorld(s,aspect,await loadStylizedModels(readRegisteredModels(s).models))
}
test('continuity proof keeps exact previous speech signature, effective cast and assets',()=>{
 const a=doc(),b=parse(fs.readFileSync(previous,'utf8'))
 assert.equal(speechSignature(fs.readFileSync(path,'utf8')),speechSignature(fs.readFileSync(previous,'utf8')))
 assert.deepEqual(a.scenes.map(s=>s.lines),b.scenes.map(s=>s.lines))
 for(let i=0;i<3;i++){
  assert.deepEqual(a.scenes[i].stylized.cast,b.scenes[i].stylized.cast)
  assert.deepEqual(a.scenes[i].config,b.scenes[i].config)
 }
 assert.deepEqual(a.scenes[1].continuityAsset.entrants,['raktvan-guardian'])
 assert.equal(a.scenes[1].continuityAsset.matched.length,2)
 assert.equal(a.scenes[2].continuityAsset.matched.length,3)
 assert.deepEqual(a.scenes[2].stylized.cast[2].position,a.scenes[1].stylized.cast[2].to)
 assert.ok(b.scenes.every(s=>!s.continuityAsset))
})
test('continuity rejects moved model, position, yaw, seed, lighting and undeclared entrants',()=>{
 for(const mutate of [
  d=>d.scenes[1].stylized.cast[0].model='arjun-blender-v2',
  d=>d.scenes[2].stylized.cast[2].position=[1,1],
  d=>d.scenes[2].stylized.cast[0].facing=120,
  d=>d.scenes[1].config={seed:293},
  d=>d.scenes[1].lighting='day',
  d=>d.scenes[1].location='अन्य स्थल',
  d=>d.scenes[1].stylized.continuity.entrants=[],
  d=>d.scenes[0].stylized.continuity={mode:'inherit'},
  d=>d.scenes[1].stylized.continuity.mode='verify',
  d=>d.scenes[2].continuityAsset={mode:'inherit'}
 ]){const d=raw();mutate(d);assert.throws(()=>parse(JSON.stringify(d)),/Continuity|continuityAsset/)}
})
test('verify mode accepts exact explicit marks and declared exits; non-opt-in story remains untouched',()=>{
 const d=raw(),s=d.scenes[2].stylized,b=doc().scenes[2].stylized
 s.continuity.mode='verify'
 for(const [i,a] of s.cast.entries()){a.position=b.cast[i].position;a.model=b.cast[i].model;a.facing=b.cast[i].facing}
 assert.equal(parse(JSON.stringify(d)).scenes[2].continuityAsset.mode,'verify')
 s.cast=s.cast.filter(a=>a.id!=='arjun');s.expressions=s.expressions.filter(c=>c.actor!=='arjun')
 // prior scene had Arjun; he is explicitly out of this cast.
 s.continuity.exits=['arjun']
 assert.deepEqual(parse(JSON.stringify(d)).scenes[2].continuityAsset.exits,['arjun'])
})
test('auto close-up chooses actual speakers, explicit reaction cue accepted, invalid order/subject rejected',()=>{
 const s=doc().scenes[2]
 assert.deepEqual(resolveDirector(s.stylized,s.lines).closeups,[{line:0,actor:'raktvan-guardian'},{line:1,actor:'gauri'}])
 const d=raw();d.scenes[2].stylized.director.closeups=[{line:0,actor:'arjun'},{line:1,actor:'gauri'}]
 assert.equal(resolveDirector(parse(JSON.stringify(d)).scenes[2].stylized,s.lines).closeups[0].actor,'arjun')
 for(const mutate of [
  d=>d.scenes[2].stylized.director.closeups=[{line:1,actor:'gauri'},{line:0,actor:'arjun'}],
  d=>d.scenes[2].stylized.director.closeups=[{line:0,actor:'unknown'}],
  d=>d.scenes[2].stylized.director.closeups=[{line:9,actor:'gauri'}],
  d=>d.scenes[2].stylized.director.preset='riverside-cinematic-v4c',
  d=>delete d.scenes[2].stylized.director.closeups
 ]){const d=raw();mutate(d);assert.throws(()=>parse(JSON.stringify(d)),/Close-up|director intent/i)}
 assert.throws(()=>applyProductionOptions(doc(),productionOptions({STUDIO_ASSET_BACKEND:'procedural'})),/registered model/)
 const off=applyProductionOptions(doc(),productionOptions({STUDIO_DIRECTOR:'off'}))
 assert.ok(off.scenes.every(s=>!s.directorAsset));assert.ok(off.scenes[2].continuityAsset)
})
test('real head-joint framed with cue cuts and hold through silence in portrait and landscape; deterministic seek',async t=>{
 for(const aspect of [9/16,16/9]){
  const s=timed(doc().scenes[2]),w=await world(s,aspect,t);if(!w)return
  const get=id=>w.cast.find(x=>x.a.id===id).model
  for(const [time,expected] of [[0,'raktvan-guardian'],[.8,'raktvan-guardian'],[1.9,'raktvan-guardian'],[2.199,'raktvan-guardian'],[2.2,'gauri'],[3.1,'gauri'],[4.2,'gauri']]){
   const line=s.lines.find(l=>l.start<=time&&time<l.end);w.update(time,time/4.2,line,.65,[.65,-.2])
   assert.equal(w.directorStats.focus,expected);assert.ok(w.directorStats.maxCurrentNdc<.83)
   const head=get(expected).joint('Head')
   assert.ok(w.camera.position.distanceTo(head)<3)
   const projected=head.clone().project(w.camera);assert.ok(Math.abs(projected.x)<.6&&Math.abs(projected.y)<.9)
  }
  w.update(.8,.8/4.2,s.lines[0],.65,[.65,-.2]);const position=w.camera.position.clone(),target=w.directorStats.target.slice()
  w.update(3.1,3.1/4.2,s.lines[1],.7,[.5,.2]);w.update(.8,.8/4.2,s.lines[0],.65,[.65,-.2])
  assert.ok(position.distanceTo(w.camera.position)<1e-6);target.forEach((x,i)=>near(x,w.directorStats.target[i]))
  w.dispose()
 }
})
test('actual contact walk exit and next scene inherited marks agree',async t=>{
 const d=doc(),s=timed(d.scenes[1]),next=timed(d.scenes[2]),a=await world(s,9/16,t);if(!a)return
 const b=await world(next,9/16,t);if(!b)return
 a.update(4.2,1);b.update(0,0)
 for(const {a:actor,model} of a.cast){
  const nextActor=b.cast.find(x=>x.a.id===actor.id).model
  assert.ok(model.root.position.distanceTo(nextActor.root.position)<1e-6)
  near(model.root.rotation.y,nextActor.root.rotation.y)
 }
 a.dispose();b.dispose()
})
