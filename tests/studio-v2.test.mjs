import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {parse} from '../unified/story.mjs'
import {productionOptions,applyProductionOptions} from '../unified/studio-options.mjs'
import {applyNarratorOverride} from '../unified/voice-profile.mjs'
import {readRegisteredModels,inspectGlb} from '../unified/model-assets.mjs'
import {balanceDialogue} from '../unified/dialogue-level.mjs'

const story=()=>JSON.parse(fs.readFileSync('inbox/raktvan-v2-poc.json','utf8'))
test('V2 restores stable 2D chronological script; 3D source remains strict',()=>{
 const two=parse(fs.readFileSync('inbox/raktvan-ep01.json','utf8'))
 assert.equal(two.scenes.length,10)
 assert.ok(two.scenes[0].lines[0].text.startsWith('साल'))
 assert.ok(two.scenes.every(s=>s.mode==='2d'&&!s.config.subtitles))
 const three=parse(fs.readFileSync('inbox/raktvan-ep01-3d.json','utf8'))
 assert.equal(three.scenes.length,12)
 assert.ok(three.scenes.every(s=>s.mode==='3d'&&s.stylized))
})
test('Opt-in GLB is registered and preserves identity across scenes; reject unknown or mismatched model',()=>{
 const d=parse(JSON.stringify(story()))
 assert.equal(d.scenes.length,2)
 assert.ok(d.scenes.every(s=>s.stylized.cast[0].id==='arjun'&&s.stylized.cast[0].model==='arjun-blender-v1'))
 const bad=story();bad.scenes[0].stylized.cast[0].model='../invalid.glb'
 assert.throws(()=>parse(JSON.stringify(bad)),/Invalid registered/)
 const other=story();other.scenes[0].stylized.cast[1].model='arjun-blender-v1'
 assert.throws(()=>parse(JSON.stringify(other)),/Invalid registered/)
})
test('Runtime options preserve authored defaults, validate FPS/resolution and prevent fake mode conversion',()=>{
 const o=productionOptions({STUDIO_FPS:'24',STUDIO_RESOLUTION:'1080x1920',STUDIO_SUBTITLES:'on',STUDIO_MODE:'3d',STUDIO_RENDERER:'threejs',STUDIO_SFX_GAIN:'.65'},'9:16')
 const d=parse(JSON.stringify(story()));applyProductionOptions(d,o)
 assert.equal(o.fps,24);assert.equal(o.resolution,'1080x1920')
 assert.ok(d.scenes.every(s=>s.config.subtitles&&s.studioAudio.sfxGain===.65))
 assert.throws(()=>productionOptions({STUDIO_RESOLUTION:'1080x1920'},'16:9'),/Resolution/i)
 assert.throws(()=>productionOptions({STUDIO_FPS:'29.97'}),/FPS/)
 assert.throws(()=>productionOptions({STUDIO_DIALOGUE_GAIN:'2'}),/GAIN/)
 assert.throws(()=>applyProductionOptions(d,productionOptions({STUDIO_MODE:'2d'})),/conflicts/)
 assert.throws(()=>applyProductionOptions(d,productionOptions({STUDIO_RENDERER:'canvas'})),/conflicts/)
})
test('Override only narrator, not explicit character voices',()=>{
 const d=parse(JSON.stringify(story())),before=d.scenes.flatMap(s=>s.lines.filter(l=>l.speaker).map(l=>l.voice))
 applyNarratorOverride(d,'chatterbox:suspense')
 assert.equal(d.scenes[0].lines[0].voice,'chatterbox:suspense')
 assert.deepEqual(d.scenes.flatMap(s=>s.lines.filter(l=>l.speaker).map(l=>l.voice)),before)
 assert.throws(()=>applyNarratorOverride(d,'invalid'),/Invalid/)
})
test('Model missing/corruption is an explicit error, no substitution with a generic actor',()=>{
 const d=parse(JSON.stringify(story()))
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'studio-model-'))
 try{assert.throws(()=>readRegisteredModels(d.scenes[0],temp),/Generated model missing/)}
 finally{fs.rmSync(temp,{recursive:true,force:true})}
 assert.throws(()=>inspectGlb(Buffer.from('invalid')),/header/)
})
test('Generated GLB integrity, actual skin/AnimationMixer and speech morph, when built',async t=>{
 if(!fs.existsSync('out/assets/arjun-blender-v1.glb')){
  if(process.env.STUDIO_REQUIRE_MODEL==='1')assert.fail('Required generated Blender asset not built')
  return t.skip('Build asset with Blender')
 }
 const d=parse(JSON.stringify(story())),{models,metadata}=readRegisteredModels(d.scenes[0])
 const {loadStylizedModels}=await import('../unified/stylized-model.mjs')
 const {buildStylizedWorld}=await import('../unified/stylized-world.mjs')
 const parsed=await loadStylizedModels(models)
 const g=parsed['arjun-blender-v1']
 assert.ok(g.animations.some(a=>a.name==='Walk'))
 assert.match(metadata['arjun-blender-v1'].sha256,/^[a-f0-9]{64}$/)
 const world=buildStylizedWorld(d.scenes[0],9/16,parsed),actor=world.cast[0].model
 let skin,bone,mouth
 actor.root.traverse(o=>{if(o.isSkinnedMesh)skin=o;if(o.isBone&&o.name==='ThighL')bone=o;if(o.morphTargetDictionary?.SpeechOpen!==undefined)mouth=o})
 assert.ok(skin);assert.ok(bone);assert.ok(mouth)
 world.update(0,0);const q=bone.quaternion.clone()
 world.update(.25,.4,{speaker:'अर्जुन'},.9)
 assert.notDeepEqual(bone.quaternion.toArray(),q.toArray())
 assert.ok(mouth.morphTargetInfluences[mouth.morphTargetDictionary.SpeechOpen]>0)
 world.update(.5,.8,undefined,0)
 assert.equal(mouth.morphTargetInfluences[mouth.morphTargetDictionary.SpeechOpen],0)
})
test('Dialogue volume adjustment preserves narrator PCM and permits muting explicitly',()=>{
 const data=Buffer.alloc(24000*2)
 for(let i=0;i<data.length;i+=2)data.writeInt16LE(Math.round(10000*Math.sin(i*.1)),i)
 const a={line:{},data},b={line:{speaker:'गौरी',studioDialogueGain:0},data}
 const output=balanceDialogue([a,b]);assert.strictEqual(output[0].data,data)
 assert.ok(output[1].data.every(x=>x===0));assert.equal(output[1].line.audioLevel.matched,true)
})
