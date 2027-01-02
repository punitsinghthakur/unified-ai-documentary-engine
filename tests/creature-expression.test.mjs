import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as T from 'three'
import {parse} from '../unified/story.mjs'
import {expressionAt,applyExpression} from '../unified/expression-cues.mjs'
import {readRegisteredModels,inspectGlb} from '../unified/model-assets.mjs'
import {loadStylizedModels} from '../unified/stylized-model.mjs'
import {buildStylizedWorld} from '../unified/stylized-world.mjs'
import {productionOptions,applyProductionOptions} from '../unified/studio-options.mjs'
const raw=()=>JSON.parse(fs.readFileSync('inbox/raktvan-v2-dev4c2-poc.json','utf8'))
const doc=()=>parse(JSON.stringify(raw()))
const timed=s=>{s.lines.forEach((l,i)=>{l.start=.2+2*i;l.end=1.8+2*i});s.renderDuration=4.2;return s}
const id='raktvan-guardian',model=id+'-blender-v1'
const meshMorph=(m,name)=>{let result=[];m.root.traverse(o=>{const i=o.morphTargetDictionary?.[name];if(Number.isInteger(i))result.push(o.morphTargetInfluences[i])});return result}
const near=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<e,`${a} != ${b}`)
async function world(s,aspect,t){
 if(![model,'arjun-blender-v3','gauri-blender-v3'].every(n=>fs.existsSync('out/assets/'+n+'.glb'))){
  if(process.env.STUDIO_REQUIRE_MODEL==='1')assert.fail('Required original generated GLB missing')
  t.skip('Generate creature and family models');return
 }
 return buildStylizedWorld(s,aspect,await loadStylizedModels(readRegisteredModels(s).models))
}
test('new creature proof preserves previous dialogue, set, seed and adjacent cast positions',()=>{
 const d=raw(),old=JSON.parse(fs.readFileSync('inbox/raktvan-v2-dev4c1-poc.json','utf8'))
 assert.deepEqual(d.scenes[0],old.scenes[3]);assert.deepEqual(d.config,old.config)
 assert.deepEqual(d.scenes[1].stylized.cast[2].to,d.scenes[2].stylized.cast[2].position)
 for(const i of [0,1])assert.deepEqual(d.scenes[1].stylized.cast[i].position,d.scenes[2].stylized.cast[i].position)
 assert.deepEqual(doc().scenes.map(s=>s.mode),['3d','3d','3d'])
})
test('invalid unregistered creature, unsupported action/expression and missing loom cue reject',()=>{
 for(const mutate of [
  d=>delete d.scenes[1].stylized.cast[2].model,
  d=>d.scenes[1].stylized.cast[2].model='arjun-blender-v3',
  d=>d.scenes[1].stylized.cast[2].action='chop',
  d=>d.scenes[1].stylized.expressions[0].type='snarl',
  d=>d.scenes[2].stylized.expressions[0].line=99,
  d=>d.scenes[2].stylized.expressions[0].strength=2,
  d=>d.scenes[2].stylized.expressions.push({...d.scenes[2].stylized.expressions[0]}),
  d=>delete d.scenes[2].stylized.expressions
 ]){const d=raw();mutate(d);assert.throws(()=>parse(JSON.stringify(d)),/model|Model|expression|Loom|destination/i)}
 assert.throws(()=>applyProductionOptions(doc(),productionOptions({STUDIO_ASSET_BACKEND:'procedural'})),/requires registered model/)
})
test('expression envelope tied to timed line and independent of viseme; no persistent cue',()=>{
 const s=timed(doc().scenes[2]),a=s.stylized.cast[2]
 assert.equal(expressionAt(s,a,.1),null)
 near(expressionAt(s,a,.34).weight,.425)
 const cue=expressionAt(s,a,.8);near(cue.weight,.85)
 const pose=applyExpression({speaking:true,mouth:.63,speechRound:.4},cue)
 near(pose.mouth,.63);near(pose.speechRound,.4);near(pose.snarl,.272);near(pose.loomWeight,.85)
 assert.equal(expressionAt(s,a,1.8),null)
})
test('generated guardian has authored skin, clips, morphs and provenance',async t=>{
 if(!fs.existsSync('out/assets/'+model+'.glb')){if(process.env.STUDIO_REQUIRE_MODEL==='1')assert.fail('missing guardian');t.skip();return}
 const s=doc().scenes[2],{models,metadata}=readRegisteredModels(s)
 const g=inspectGlb(Buffer.from(models[model],'base64'))
 assert.equal(metadata[model].rigKind,'creature-v1');assert.equal(metadata[model].license,'Original asset authored for this project')
 assert.ok(g.skins.some(x=>x.joints.length>=18));assert.ok(g.animations.some(x=>x.name==='Loom'))
 assert.ok(g.meshes.some(x=>x.extras?.targetNames?.includes('Snarl')))
 assert.ok(g.meshes.some(x=>x.primitives.some(y=>y.attributes.JOINTS_0!==undefined)))
})
test('real GLB guardian walk uses contact gait, gaze and bounded camera in portrait and landscape',async t=>{
 for(const aspect of [9/16,16/9]){
  const s=timed(doc().scenes[1]),w=await world(s,aspect,t);if(!w)return
  const m=w.cast.find(x=>x.a.id===id).model
  assert.ok(m.creatureRig&&m.contactRig)
  const start=m.root.position.clone()
  w.update(s.renderDuration*.35,.35,s.lines[0]);assert.ok(m.root.position.distanceTo(start)>.18)
  assert.equal(m.contactQA.length,2);assert.ok(w.directorStats.maxCurrentNdc<.81)
  const middle=m.root.position.clone(),joint=m.joint('HandL')
  w.update(s.renderDuration,1);assert.ok(m.root.position.distanceTo(middle)>.1)
  near(m.root.position.x,1.65);near(m.root.position.z,-1.10)
  w.update(s.renderDuration*.35,.35,s.lines[0])
  assert.ok(m.root.position.distanceTo(middle)<1e-6);assert.ok(m.joint('HandL').distanceTo(joint)<1e-5)
  for(let j=0;j<=16;j++){w.update(s.renderDuration*j/16,j/16);assert.ok(w.directorStats.maxCurrentNdc<.81);assert.ok(w.camera.position.x> -1.4&&w.camera.position.x<.1)}
  w.dispose()
 }
})
test('actual guardian loom clip and snarl morph respond to line timing, with real human fear and speaker framing',async t=>{
 const s=timed(doc().scenes[2]),w=await world(s,9/16,t);if(!w)return
 const m=w.cast.find(x=>x.a.id===id).model,g=w.cast.find(x=>x.a.id==='gauri').model
 w.update(.1,.02);const rest=m.joint('HandL');assert.ok(meshMorph(m,'Snarl').every(x=>x===0))
 w.update(.85,.2,s.lines[0],.7,[.65,-.3])
 assert.ok(m.joint('HandL').distanceTo(rest)>.08);const mid=m.joint('HandL')
 assert.ok(meshMorph(m,'Snarl').some(x=>x>.25));assert.ok(meshMorph(m,'SpeechOpen').some(x=>x>.6))
 assert.ok(meshMorph(g,'Concern').some(x=>x>.95));assert.equal(w.directorStats.focus,id)
 assert.ok(w.directorStats.maxCurrentNdc<.83);assert.ok(w.camera.position.x> -1.4&&w.camera.position.x<.1)
 w.update(1.9,.45);assert.ok(meshMorph(m,'Snarl').every(x=>x===0));assert.ok(meshMorph(m,'SpeechOpen').every(x=>x===0))
 w.update(.85,.2,s.lines[0],.7,[.65,-.3]);assert.ok(m.joint('HandL').distanceTo(mid)<1e-5)
 w.update(2.8,.67,s.lines[1],.5,[.6,.2]);assert.equal(w.directorStats.focus,'gauri')
 assert.ok(w.expressionStats.actors[id].types.includes('snarl'));assert.ok(w.expressionStats.actors.gauri.types.includes('alert'));w.dispose()
})
