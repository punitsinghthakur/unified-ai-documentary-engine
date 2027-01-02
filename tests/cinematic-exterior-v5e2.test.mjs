import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as T from 'three'
import {parse} from '../unified/story.mjs'
import {resolveGraphics} from '../unified/environment-kit.mjs'
import {cinematicMaps} from '../unified/cinematic-materials-v5e.mjs'
import {buildStylizedWorld} from '../unified/stylized-world.mjs'
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'))
const previous=read('inbox/raktvan-ep01-v5e-candidate.json'),candidate=read('inbox/raktvan-ep01-v5e2-candidate.json')
const parsed=raw=>parse(JSON.stringify(raw))
test('only three exterior kits and notes changed; dialogue, actors, camera, effects and order preserved',()=>{
 const copy=structuredClone(candidate);copy.meta.productionNotes=previous.meta.productionNotes
 for(const i of [0,1,4]){copy.scenes[i].stylized= {...copy.scenes[i].stylized};for(const k of ['environmentKit','graphicsProfile']){
  if(k in previous.scenes[i].stylized)copy.scenes[i].stylized[k]=previous.scenes[i].stylized[k]
  else delete copy.scenes[i].stylized[k]
 }}
 assert.deepEqual(copy,previous)
 const doc=parsed(candidate);assert.equal(doc.scenes.length,12)
 assert.equal(resolveGraphics(doc.scenes[4].stylized).kit.id,'raktvan-forest-v5e')
 const bad=structuredClone(candidate);bad.scenes[4].stylized.environmentKit='devgarh-village-v5e'
 assert.throws(()=>parsed(bad),/incompatible/)
})
test('all six original PBR map recipes are deterministic, distinct and bounded',()=>{
 const kinds=['soil','leaf','wood','stone','plaster','roof'],maps=kinds.map(k=>cinematicMaps(k,128,291))
 for(let i=0;i<kinds.length;i++){
  const a=maps[i];assert.deepEqual(a,cinematicMaps(kinds[i],128,291))
  assert.notDeepEqual(a.colour,cinematicMaps(kinds[i],128,292).colour)
  assert.equal(a.colour.length,128*128*4);assert.equal(a.normal.length,a.colour.length);assert.equal(a.roughness.length,a.colour.length)
  assert.ok(a.colour.some((v,i)=>i%4===0&&v<160))
 }
 assert.notDeepEqual(maps[0].colour,maps[2].colour)
 assert.throws(()=>cinematicMaps('soil',4096,1),/Unsupported/)
})
test('cinematic exterior has bounded batched geometry and maps, retains original camera and forest reveal',()=>{
 const d=parsed(candidate),prev=parsed(previous)
 for(const i of [0,1,4]){
  const s=d.scenes[i],a=buildStylizedWorld(s,9/16),b=buildStylizedWorld(prev.scenes[i],9/16)
  assert.equal(a.graphicsStats.art,'cinematic-v1');assert.ok(a.graphicsStats.instances>500&&a.graphicsStats.instances<2800)
  assert.ok(a.graphicsStats.batches<a.graphicsStats.instances/2);assert.ok(a.graphicsStats.textures<=18&&a.graphicsStats.textures>0)
  const root=a.scene.children.find(x=>x.name===s.stylized.environmentKit)
  assert.ok(root.children.some(o=>o.isInstancedMesh&&o.material.map?.colorSpace===T.SRGBColorSpace&&o.material.normalMap?.colorSpace===T.NoColorSpace))
  assert.ok(root.children.filter(o=>o.isInstancedMesh).every(o=>o.instanceMatrix.array.every(Number.isFinite)))
  for(const p of [0,.51,.8,1]){
   a.update(p*5,p);b.update(p*5,p);assert.deepEqual(a.camera.position.toArray(),b.camera.position.toArray())
   if(i===4){const sh=a.scene.children.find(o=>o.name==='raktvan-shadow-charcoal-v1');assert.equal(sh.visible,p>.5)}
  }
  a.dispose();b.dispose();assert.ok(!a.scene.children.includes(root))
 }
})
test('legacy graphics bypass and texture-off profile preserve explicit fallbacks',()=>{
 const d=parsed(candidate),s=d.scenes[4];s.config.environment.textures=false;s.stylized.graphicsProfile='fast'
 const a=buildStylizedWorld(s,9/16);assert.equal(a.graphicsStats.textures,0);assert.ok(a.scene.children.filter(o=>o.isDirectionalLight).every(o=>!o.castShadow));a.dispose()
 s.stylized.graphicsProfile='legacy';const b=buildStylizedWorld(s,9/16);assert.equal(b.graphicsStats,undefined);b.dispose()
})
