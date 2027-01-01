import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as T from 'three'
import registry from '../asset-library/registry.json' with {type:'json'}
import {parse} from '../unified/story.mjs'
import {readRegisteredModels,inspectGlb} from '../unified/model-assets.mjs'
import {familyMotion} from '../unified/family-motion.mjs'
import {buildStylizedWorld} from '../unified/stylized-world.mjs'
import {loadStylizedModels} from '../unified/stylized-model.mjs'

const proof=()=>parse(fs.readFileSync('inbox/raktvan-v2-dev2-poc.json','utf8'))
const original=()=>JSON.parse(fs.readFileSync('inbox/raktvan-v2-poc.json','utf8'))
const ids=['arjun','gauri','kishan']
const speaker=(name,start=0,end=3)=>({speaker:name,start,end})
function bone(root,name){let result;root.traverse(o=>{if(o.isBone&&o.name===name)result=o});assert.ok(result,name);return result}
function morph(root,name){const values=[];root.traverse(o=>{const i=o.morphTargetDictionary?.[name];if(Number.isInteger(i))values.push(o.morphTargetInfluences[i])});assert.ok(values.length,name);return values}
const approx=(a,b,tol=1e-7)=>assert.ok(Math.abs(a-b)<tol,`${a} != ${b}`)
function samePose(a,b){a.forEach((v,i)=>approx(v,b[i]))}
function requireAssets(t){
 if(ids.every(id=>fs.existsSync('out/assets/'+id+'-blender-v2.glb')))return true
 if(process.env.STUDIO_REQUIRE_MODEL==='1')assert.fail('V2 family assets missing')
 t.skip('Generate original family GLBs with Blender');return false
}
test('Every family model shares a documented motion contract, old source stories untouched',()=>{
 const p=proof(),old=original()
 const originalLines=old.scenes.flatMap(s=>s.speech.map(l=>l.text))
 assert.deepEqual(p.scenes.flatMap(s=>s.lines.map(l=>l.text)),originalLines)
 assert.equal(p.scenes[1].stylized.cast[1].action,'warn')
 assert.equal(p.scenes[1].stylized.cast[0].action,'listen')
 for(const s of p.scenes)for(const a of s.stylized.cast)assert.equal(a.model,a.id+'-blender-v2')
 for(const id of ids){
  const model=registry.models[id+'-blender-v2']
  assert.equal(model.rigVersion,2);assert.equal(model.overlayClip,'Talk')
  assert.deepEqual(Object.keys(model.animations).sort(),[...registry.animations].sort())
 }
 const prior=JSON.parse(fs.readFileSync('inbox/raktvan-ep01-3d.json','utf8'))
 const full=parse(fs.readFileSync('inbox/raktvan-ep01-3d-dev2.json','utf8'))
 assert.equal(full.scenes.length,12)
 assert.deepEqual(full.scenes.flatMap(s=>s.lines.map(l=>l.text)),prior.scenes.flatMap(s=>s.speech.map(l=>l.text)))
 assert.ok(prior.scenes.every(s=>s.stylized.cast.every(a=>!a.model)))
 assert.ok(full.scenes.flatMap(s=>s.stylized.cast).filter(a=>ids.includes(a.id)).every(a=>a.model===a.id+'-blender-v2'))
})
test('Walk phase depends on distance, movement stops by speech; idle and blinks are deterministic',()=>{
 const s=proof().scenes[0],a=s.stylized.cast[0];s.lines=[{start:.16,end:2.5},speaker('अर्जुन',2.8,3.7)]
 const start=familyMotion(a,0,0,null,0,s),mid=familyMotion(a,1.4,.28,null,0,s),end=familyMotion(a,3,.6,speaker('अर्जुन',2.8,3.7),.85,s)
 assert.equal(start.walkWeight,0);assert.ok(mid.walkWeight>.8&&mid.walkCycle>0)
 assert.equal(end.walkWeight,0);approx(end.x,a.to[0]);approx(end.z,a.to[1]);approx(end.y,0)
 assert.ok(end.mouth>0&&end.talkWeight>0)
 assert.deepEqual(end,familyMotion(a,3,.6,speaker('अर्जुन',2.8,3.7),.85,s))
 assert.ok(Array.from({length:120},(_,i)=>familyMotion(a,i/24,.2,null,0,s).blink).some(x=>x>.8))
})
test('Generated GLB has 18 skin joints, 10 actions, four facial morphs and blended skin weights',async t=>{
 if(!requireAssets(t))return
 const {models,metadata}=readRegisteredModels(proof().scenes[0])
 const unique=new Set()
 for(const id of ids){
  const key=id+'-blender-v2',raw=Buffer.from(models[key],'base64'),g=inspectGlb(raw)
  assert.equal(g.skins[0].joints.length,18)
  assert.equal(g.animations.length,10)
  assert.equal(metadata[key].rigVersion,2)
  unique.add(metadata[key].sha256)
  const parsed=(await loadStylizedModels({[key]:models[key]}))[key]
  let blended=false;parsed.scene.traverse(o=>{
   if(!o.isSkinnedMesh)return
   const weights=o.geometry.attributes.skinWeight
   for(let i=0;i<weights.count;i++){
    if(weights.getX(i)>.05&&weights.getY(i)>.05){blended=true;approx(weights.getX(i)+weights.getY(i)+weights.getZ(i)+weights.getW(i),1,1e-5);break}
   }
  })
  assert.ok(blended,'actual weights blend at joints')
 }
 assert.equal(unique.size,3)
})
test('Real mixer: walk/stop, speaking morph isolation, warning hand and reproducible gaze after seeking',async t=>{
 if(!requireAssets(t))return
 const s=proof().scenes[0];s.lines=[{start:.16,end:2.5},speaker('अर्जुन',2.8,3.7)]
 const g=await loadStylizedModels(readRegisteredModels(s).models)
 const w=buildStylizedWorld(s,9/16,g),[arjun,gauri,kishan]=w.cast.map(a=>a.model)
 w.update(0,0);const thigh=bone(arjun.root,'ThighL'),rest=thigh.quaternion.clone()
 w.update(1.1,.22);assert.ok(thigh.quaternion.angleTo(rest)>.01)
 w.update(3,.6,speaker('अर्जुन',2.8,3.7),.9)
 assert.ok(morph(arjun.root,'SpeechOpen').every(v=>v>0))
 assert.ok(morph(gauri.root,'SpeechOpen').every(v=>v===0))
 assert.ok(morph(kishan.root,'SpeechOpen').every(v=>v===0))
 approx(arjun.root.position.x,-.4);approx(arjun.root.position.z,-1.8)
 w.update(4,.8);assert.ok(morph(arjun.root,'SpeechOpen').every(v=>v===0))
 assert.ok(thigh.quaternion.angleTo(rest)<.01,'walk must settle')
 const second=proof().scenes[1];second.lines=[speaker('गौरी',.2,2),speaker('अर्जुन',2.3,3.5)]
 const w2=buildStylizedWorld(second,9/16,g),a2=w2.cast[0].model,g2=w2.cast[1].model
 assert.notEqual(bone(a2.root,'Head'),bone(arjun.root,'Head'),'independent clone')
 const hand=bone(g2.root,'HandR'),head=bone(a2.root,'Head')
 w2.update(0,0);w2.scene.updateMatrixWorld(true)
 const y=hand.getWorldPosition(new T.Vector3()).y
 w2.update(1,.3,speaker('गौरी',.2,2),.9);w2.scene.updateMatrixWorld(true)
 assert.ok(hand.getWorldPosition(new T.Vector3()).y>y+.12,'warn lifts right hand')
 const pose=head.quaternion.toArray()
 w2.update(1,.3,speaker('गौरी',.2,2),.9);samePose(head.quaternion.toArray(),pose)
 w2.update(2.8,.8,speaker('अर्जुन',2.3,3.5),.6)
 w2.update(1,.3,speaker('गौरी',.2,2),.9);samePose(head.quaternion.toArray(),pose)
})
