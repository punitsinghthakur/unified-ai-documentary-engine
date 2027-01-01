import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as T from 'three'
import {parse} from '../unified/story.mjs'
import {resolveGraphics} from '../unified/environment-kit.mjs'
import {resolveAtmosphere} from '../unified/atmosphere-config.mjs'
import {buildStylizedWorld} from '../unified/stylized-world.mjs'
import {hdrPixels} from '../unified/ibl-v4.mjs'
import {productionOptions,applyProductionOptions} from '../unified/studio-options.mjs'
const src=()=>JSON.parse(fs.readFileSync('inbox/raktvan-v2-dev4b2-poc.json','utf8'))
const doc=()=>parse(JSON.stringify(src()))
const make=s=>{s.stylized.cast=[];return buildStylizedWorld(s,9/16)}
test('registered day/night recipes and intermediate cast continuity',()=>{
 const d=doc()
 assert.equal(d.scenes.length,4)
 for(const s of d.scenes){
  const spec=resolveAtmosphere(s.stylized,resolveGraphics(s.stylized))
  assert.equal(spec.revision,1);assert.ok(spec.license&&spec.features.includes('ibl'))
  assert.deepEqual(s.stylized.cast.map(a=>a.model),['arjun-blender-v3','gauri-blender-v3'])
 }
 for(let i=1;i<d.scenes.length;i++){
  assert.equal(d.scenes[i-1].stylized.atmosphere.wetness[1],d.scenes[i].stylized.atmosphere.wetness[0])
  for(let j=0;j<2;j++){const a=d.scenes[i-1].stylized.cast[j];assert.deepEqual(a.to??a.position,d.scenes[i].stylized.cast[j].position)}
 }
 const invalid=src();invalid.scenes[0].stylized.atmosphere.features=['rain'];assert.throws(()=>parse(JSON.stringify(invalid)),/Invalid atmosphere/)
 const off=doc();applyProductionOptions(off,productionOptions({STUDIO_ATMOSPHERE:'off'}));assert.deepEqual(off.scenes[0].atmosphereAsset.features,[])
 const old=parse(fs.readFileSync('inbox/raktvan-v2-dev4b1-poc.json','utf8'));assert.ok(!resolveAtmosphere(old.scenes[0].stylized,resolveGraphics(old.scenes[0].stylized)).features.includes('ibl'))
})
test('procedural HDR pixels are deterministic, genuinely high dynamic range, small and linear',()=>{
 const a=hdrPixels(true),b=hdrPixels(true),n=hdrPixels(false)
 assert.equal(a.width,64);assert.equal(a.height,32);assert.equal(a.data.byteLength,16384)
 assert.deepEqual(a.data,b.data);assert.notDeepEqual(a.data,n.data)
 assert.ok(a.peak>1&&n.peak>1);assert.ok(a.peak>n.peak)
 for(let i=0;i<a.data.length;i++){const v=T.DataUtils.fromHalfFloat(a.data[i]);assert.ok(Number.isFinite(v)&&v>=0);if(i%4===3)assert.equal(v,1)}
 assert.throws(()=>hdrPixels(true,4096),/size/)
})
test('dust and real instanced leaves update bounded buffers deterministically on seek',()=>{
 const s=doc().scenes[0];s.stylized.graphicsProfile='fast';s.startSeconds=5
 const w=make(s),dust=w.scene.getObjectByName('v4b-dust'),leaves=w.scene.getObjectByName('v4b2-leaves')
 assert.ok(dust.isPoints&&leaves.isInstancedMesh);assert.equal(leaves.count,24);assert.equal(w.atmosphereStats.particles.dust,72)
 const attr=dust.geometry.attributes.position,array=leaves.instanceMatrix.array
 const read=()=>[Array.from(attr.array),Array.from(array)]
 w.update(0,0);const orig=read();w.update(1,.5);assert.notDeepEqual(read(),orig);w.update(0,0);assert.deepEqual(read(),orig)
 assert.equal(dust.geometry.attributes.position,attr);assert.equal(leaves.instanceMatrix.array,array);assert.ok(array.every(Number.isFinite))
 assert.ok(!leaves.castShadow&&!dust.material.depthWrite);w.dispose();assert.equal(w.scene.getObjectByName('v4b2-leaves'),undefined)
})
test('shaft geometry stays in scene, depth-tested, bounded and deterministic as camera moves',()=>{
 const w=make(doc().scenes[0]),mesh=w.scene.getObjectByName('v4b2-light-shafts'),attr=mesh.geometry.attributes.position
 assert.equal(w.atmosphereStats.shafts,3);assert.equal(attr.count,12);assert.equal(mesh.geometry.index.count,18)
 assert.ok(mesh.material.depthTest&&!mesh.material.depthWrite)
 w.update(0,0);const before=Array.from(attr.array);w.update(2,1);assert.notDeepEqual(Array.from(attr.array),before)
 w.update(0,0);assert.deepEqual(Array.from(attr.array),before)
 const night=make(doc().scenes[2]);assert.equal(night.atmosphereStats.shafts,2)
 w.dispose();night.dispose()
})
test('shadow budget remains explicit and preserves coverage, respects Fast/global off',()=>{
 const s=doc().scenes[0],budget=make(structuredClone(s)),key=budget.scene.children.find(o=>o.isDirectionalLight)
 assert.equal(key.shadow.mapSize.x,512);assert.equal(key.shadow.camera.left,-9);assert.equal(key.shadow.camera.right,9)
 assert.deepEqual(budget.atmosphereStats.shadowBudget,{active:true,previousSize:1024,effectiveSize:512,mode:'smaller-dynamic-map'})
 const baseline=structuredClone(s);baseline.stylized.atmosphere.features=['lighting'];const old=make(baseline)
 assert.equal(old.scene.children.find(o=>o.isDirectionalLight).shadow.mapSize.x,1024)
 s.stylized.graphicsProfile='fast';const fast=make(structuredClone(s));assert.equal(fast.atmosphereStats.shadowBudget.active,false)
 s.stylized.graphicsProfile='balanced';s.config.environment.shadows=false;const disabled=make(s);assert.equal(disabled.atmosphereStats.shadowBudget.active,false)
 for(const w of [budget,old,fast,disabled])w.dispose()
})
