import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {parse} from '../unified/story.mjs'
import {readRegisteredModels,inspectGlb} from '../unified/model-assets.mjs'
import {loadStylizedModels} from '../unified/stylized-model.mjs'
import {buildStylizedWorld} from '../unified/stylized-world.mjs'
import {gaitTargets} from '../unified/contact-motion.mjs'

const source=()=>JSON.parse(fs.readFileSync('inbox/raktvan-v2-dev3-poc.json','utf8'))
const doc=()=>parse(JSON.stringify(source()))
const ids=['arjun','gauri','kishan']
const lines=(s)=>s.lines.map(l=>l.text)
const required=t=>{
 if(ids.every(id=>fs.existsSync('out/assets/'+id+'-blender-v3.glb')))return true
 if(process.env.STUDIO_REQUIRE_MODEL==='1')assert.fail('V3 family asset missing')
 t.skip('Generate V3 Blender models');return false
}
const morph=(model,name)=>{
 const values=[];model.root.traverse(o=>{const i=o.morphTargetDictionary?.[name];if(Number.isInteger(i))values.push(o.morphTargetInfluences[i])})
 assert.ok(values.length,name);return values
}
const speaker=(name,start,end)=>({speaker:name,start,end})
const near=(a,b,tol=1e-5)=>assert.ok(Math.abs(a-b)<tol,`${a} != ${b}`)

test('Dev.3 is explicitly opt-in; all old scripts/audio/dialogue retained; invalid cues fail closed',()=>{
 const d=doc(),prior=parse(fs.readFileSync('inbox/raktvan-v2-dev2-poc.json','utf8'))
 assert.deepEqual(d.scenes.flatMap(lines),prior.scenes.flatMap(lines))
 assert.equal(d.scenes[1].stylized.interactions[0].target,'kishan')
 assert.ok(d.scenes.every(s=>s.stylized.motionProfile==='contact-v3'))
 const full=parse(fs.readFileSync('inbox/raktvan-ep01-3d-dev3.json','utf8'))
 assert.equal(full.scenes.length,12)
 assert.deepEqual(full.scenes.flatMap(lines),parse(fs.readFileSync('inbox/raktvan-ep01-3d-dev2.json','utf8')).scenes.flatMap(lines))
 let invalid=source();invalid.scenes[0].stylized.cast[0].model='arjun-blender-v2'
 assert.throws(()=>parse(JSON.stringify(invalid)),/V3 model requires/)
 invalid=source();invalid.scenes[1].stylized.interactions[0].target='absent'
 assert.throws(()=>parse(JSON.stringify(invalid)),/interaction/)
 invalid=source();invalid.scenes[1].stylized.interactions[0].line=99
 assert.throws(()=>parse(JSON.stringify(invalid)),/interaction/)
 invalid=source();invalid.scenes[0].stylized.cast[1].focus='absent'
 assert.throws(()=>parse(JSON.stringify(invalid)),/focus/)
})
test('World-space planted targets stay fixed, alternate swing and finish at destination',()=>{
 const a=doc().scenes[0].stylized.cast[0]
 let prev=null,checks=0,swing=0
 for(let i=0;i<=500;i++){
  const targets=gaitTargets(a,i/500)
  for(const side of ['L','R']){
   const q=targets[side]
   if(!q.planted){assert.ok(q.lift>=0);swing++}
   if(prev&&prev[side].planted&&q.planted){near(prev[side].x,q.x);near(prev[side].z,q.z);checks++}
  }
  prev=targets
 }
 assert.ok(checks>300&&swing>300)
 const last=gaitTargets(a,1,1)
 near((last.L.x+last.R.x)/2,a.to[0]);near((last.L.z+last.R.z)/2,a.to[1])
 assert.ok(last.L.planted&&last.R.planted)
})
test('V3 exports real independent rounded morph, eighteen joint skeleton and ten clips',async t=>{
 if(!required(t))return
 const s=doc().scenes[0],{models,metadata}=readRegisteredModels(s)
 for(const id of ids){
  const stem=id+'-blender-v3',g=inspectGlb(Buffer.from(models[stem],'base64'))
  assert.equal(metadata[stem].rigVersion,3);assert.equal(g.skins[0].joints.length,18);assert.equal(g.animations.length,10)
  assert.ok(g.meshes.some(m=>m.extras?.targetNames?.includes('SpeechRound')))
 }
})
test('Actual skinned ankles satisfy contact targets, stay deterministic after frame seek',async t=>{
 if(!required(t))return
 const s=doc().scenes[0]
 s.lines=[{start:.16,end:2.5},speaker('अर्जुन',2.8,3.7)]
 s.renderDuration=5
 const g=await loadStylizedModels(readRegisteredModels(s).models)
 const world=buildStylizedWorld(s,9/16,g),arjun=world.cast[0].model
 let max=0,planted=0
 for(let i=0;i<=120;i++){
  const t=i/24
  world.update(t,i/120,s.lines.find(l=>t>=l.start&&t<l.end),.8,[.33,-.72])
  for(const q of arjun.contactQA){
   assert.ok(q.reachable,'proof ankle reachable')
   max=Math.max(max,q.error)
   if(q.planted){near(q.actual.y,q.target.y);planted++}
  }
 }
 assert.ok(planted>120);assert.ok(max<.0002,'sub-mm ankle target error in proof')
 world.update(1.25,.25);const pose=arjun.joint('FootL').toArray()
 world.update(4.7,.94);world.update(1.25,.25)
 arjun.joint('FootL').toArray().forEach((v,i)=>near(v,pose[i]))
 world.update(3,.6,s.lines[1],.9,[.25,-.8])
 assert.ok(morph(arjun,'SpeechRound').every(x=>x>.75));assert.ok(morph(arjun,'SpeechWide').every(x=>x===0))
 assert.ok(morph(world.cast[1].model,'SpeechRound').every(x=>x===0))
 world.update(3.2,.64,s.lines[1],.9,[0,0]);assert.ok(morph(arjun,'SpeechOpen').every(x=>x===0),'bilabial closure even with high amplitude')
 console.log('Dev.3 proof max ankle target error (m):',max)
})
test('Dialogue comfort interaction uses real arm IK while other actors retain independent poses',async t=>{
 if(!required(t))return
 const s=doc().scenes[1];s.lines=[speaker('गौरी',.2,2),speaker('अर्जुन',2.3,3.5)]
 const world=buildStylizedWorld(s,9/16,await loadStylizedModels(readRegisteredModels(s).models))
 const [a,g,k]=world.cast.map(x=>x.model)
 world.update(1,.3,s.lines[0],.7,[.26,.65])
 assert.ok(g.interactionQA?.reachable);assert.ok(g.interactionQA.error<.001)
 const wrist=g.joint('HandL'),shoulders=['UpperArmL','UpperArmR'].map(n=>k.joint(n))
 assert.ok(Math.min(...shoulders.map(p=>p.distanceTo(wrist)))<.001)
 assert.ok(!a.interactionQA&&!k.interactionQA)
 assert.ok(morph(g,'SpeechWide').every(x=>x>.6));assert.ok(morph(a,'SpeechWide').every(x=>x===0))
 const first=wrist.toArray();world.update(2.8,.8,s.lines[1],.7,[.3,-.5]);assert.equal(g.interactionQA,null)
 world.update(1,.3,s.lines[0],.7,[.26,.65]);g.joint('HandL').toArray().forEach((v,i)=>near(v,first[i]))
})
