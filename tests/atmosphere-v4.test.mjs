import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as T from 'three'
import {parse} from '../unified/story.mjs'
import {productionOptions,applyProductionOptions} from '../unified/studio-options.mjs'
import {resolveAtmosphere,wetnessAt} from '../unified/atmosphere-config.mjs'
import {resolveGraphics} from '../unified/environment-kit.mjs'
import {buildStylizedWorld} from '../unified/stylized-world.mjs'
import {mixStylizedFoley} from '../unified/stylized-foley.mjs'

const source=()=>JSON.parse(fs.readFileSync('inbox/raktvan-v2-dev4b1-poc.json','utf8'))
const doc=()=>parse(JSON.stringify(source()))
const make=(s)=>buildStylizedWorld(s,9/16)
test('explicit versioned weather recipes validate profile and feature subset; old stories unchanged',()=>{
 const d=doc(),s=d.scenes[0],a=resolveAtmosphere(s.stylized,resolveGraphics(s.stylized))
 assert.equal(a.id,'monsoon-v4b');assert.equal(a.revision,1);assert.ok(a.license&&a.source)
 assert.deepEqual(a.features,['lighting','wetness','rain'])
 for(const bad of [null,{preset:'unknown'},{preset:'monsoon-v4b',features:['lamp']},{preset:'monsoon-v4b',features:['rain','rain']},{preset:'monsoon-v4b',wetness:[-.1,1]},{preset:'monsoon-v4b',weather:'snow'}]){
  const q=source();q.scenes[0].stylized.atmosphere=bad;assert.throws(()=>parse(JSON.stringify(q)),/atmosphere|Atmosphere|wetness/)
 }
 const prev=parse(fs.readFileSync('inbox/raktvan-v2-dev4a2-poc.json','utf8'))
 assert.equal(resolveAtmosphere(prev.scenes[0].stylized,resolveGraphics(prev.scenes[0].stylized)),null)
 const incompatible=source();incompatible.scenes[1].stylized.set='devgarh-village';incompatible.scenes[1].stylized.camera='village';incompatible.scenes[1].stylized.environmentKit='devgarh-village-v4a';assert.throws(()=>parse(JSON.stringify(incompatible)),/Atmosphere/)
 applyProductionOptions(d,productionOptions({STUDIO_GRAPHICS:'balanced'}));assert.equal(d.scenes[0].atmosphereAsset.graphicsProfile,'balanced');assert.equal(d.scenes[1].atmosphereAsset.id,'after-rain-v4b')
 const disabled=doc();applyProductionOptions(disabled,productionOptions({STUDIO_ATMOSPHERE:'off'}));assert.deepEqual(disabled.scenes[0].atmosphereAsset.features,[]);assert.equal(disabled.scenes[0].stylized.ambience,'rain')
 assert.throws(()=>productionOptions({STUDIO_ATMOSPHERE:'on'}),/Invalid/)
 applyProductionOptions(prev,productionOptions({}));assert.equal(prev.scenes[0].atmosphereAsset,undefined)
})
test('rain pool is bounded, deterministic under absolute seek, and reuses GPU/CPU buffers',()=>{
 const s=doc().scenes[0];s.startSeconds=3
 const w=make(s),rain=w.scene.getObjectByName('v4b-rain'),geometry=rain.geometry,attr=geometry.attributes.position
 assert.equal(w.atmosphereStats.particles.rain,600);assert.equal(attr.count,1200)
 const at=(t,p)=>{w.update(t,p);return Array.from(attr.array)}
 const initial=at(1,.25);assert.notDeepEqual(at(2,.8),initial);assert.deepEqual(at(1,.25),initial)
 assert.equal(geometry.attributes.position,attr);assert.ok(initial.every(Number.isFinite));assert.ok(!rain.material.depthWrite)
 const b=make({...s,startSeconds:4});b.update(0,.25)
 assert.deepEqual(Array.from(b.scene.getObjectByName('v4b-rain').geometry.attributes.position.array),initial)
 w.dispose();b.dispose();assert.equal(w.scene.getObjectByName('v4b-atmosphere'),undefined)
})
test('wet masks affect only exterior surface materials; wetness continuity and shader uniform seek',()=>{
 const d=doc(),a=make(d.scenes[0]),b=make(d.scenes[1])
 a.update(2,1);b.update(0,0)
 assert.equal(a.atmosphereStats.wetness,.9);assert.equal(b.atmosphereStats.wetness,.9)
 b.update(2,1);assert.ok(Math.abs(b.atmosphereStats.wetness-.6)<1e-9)
 const collect=(world,name)=>{let m;world.scene.traverse(o=>{if(o.material?.name===name)m=o.material});return m}
 const ground=collect(a,'riverbank'),water=collect(a,'river-water'),leaf=collect(a,'river-leaf')
 assert.match(ground.customProgramCacheKey(),/v4b-wet/);assert.doesNotMatch(water.customProgramCacheKey(),/v4b-wet/);assert.doesNotMatch(leaf.customProgramCacheKey(),/v4b-wet/)
 const shader={uniforms:{},vertexShader:'#include <project_vertex>',fragmentShader:'#include <color_fragment>\n#include <roughnessmap_fragment>'}
 ground.onBeforeCompile(shader)
 assert.match(shader.vertexShader,/instanceMatrix\*wetPosition/);assert.match(shader.fragmentShader,/roughnessFactor=mix/)
 assert.equal(shader.uniforms.v4Wetness.value,.9);a.update(0,0);assert.equal(shader.uniforms.v4Wetness.value,.15)
 assert.equal(wetnessAt([0,1],.5),.5);a.dispose();b.dispose()
})
test('lamp smoke/embers and flicker are bounded; fog switch and optional feature isolation honored',()=>{
 const s=doc().scenes[1],w=make(s),smoke=w.scene.getObjectByName('v4b-smoke'),embers=w.scene.getObjectByName('v4b-embers')
 assert.ok(smoke.isPoints&&embers.isPoints);assert.equal(w.atmosphereStats.lights,1)
 assert.equal(w.atmosphereStats.particles.smoke,18);assert.equal(w.atmosphereStats.particles.embers,22)
 let light;w.scene.traverse(o=>{if(o.isPointLight)light=o})
 w.update(0,0);const orig=light.intensity,first=Array.from(smoke.geometry.attributes.position.array)
 w.update(1,.5);assert.notEqual(light.intensity,orig)
 w.update(0,0);assert.equal(light.intensity,orig);assert.deepEqual(Array.from(smoke.geometry.attributes.position.array),first)
 const clean=doc().scenes[0];clean.stylized.atmosphere.features=[];const baseline=make(clean),old=make(parse(fs.readFileSync('inbox/raktvan-v2-dev4a2-poc.json','utf8')).scenes[0])
 assert.deepEqual(baseline.scene.background.toArray(),old.scene.background.toArray());assert.deepEqual(baseline.atmosphereStats.particles,{})
 assert.equal(baseline.atmosphereStats.wetMaterials,0);assert.equal(baseline.scene.getObjectByName('v4b-rain'),undefined)
 const noFog=doc().scenes[0];noFog.config.environment.fog=false;const disabled=make(noFog);assert.equal(disabled.scene.fog,null)
 for(const a of [w,baseline,old,disabled])a.dispose()
})
test('original rain Foley uses existing audio path, can be muted and leaves no new full-scale samples',()=>{
 const s=doc().scenes[0],pcm=Buffer.alloc(24000*2)
 for(let i=0;i<24000;i++)pcm.writeInt16LE(i%2?32750:-32750,i*2)
 s.studioAudio={sfxGain:1};const mixed=mixStylizedFoley(pcm,s)
 assert.equal(mixed.length,pcm.length);assert.notDeepEqual(mixed,pcm)
 assert.ok(Array.from({length:24000},(_,i)=>Math.abs(mixed.readInt16LE(i*2))).every(v=>v<32767))
 s.studioAudio.sfxGain=0;assert.deepEqual(mixStylizedFoley(pcm,s),pcm)
})
