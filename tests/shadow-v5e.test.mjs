import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as T from 'three'
import {parse} from '../unified/story.mjs'
import {makeSilhouette} from '../unified/stylized-exterior.mjs'
import {buildStylizedWorld} from '../unified/stylized-world.mjs'
const baseline=JSON.parse(fs.readFileSync('inbox/raktvan-ep01-v5d-full.json','utf8'))
const candidate=JSON.parse(fs.readFileSync('inbox/raktvan-ep01-v5e-candidate.json','utf8'))
const parsed=raw=>parse(JSON.stringify(raw))
test('candidate differs only in notes and two explicitly authored shadow styles',()=>{
 const clone=structuredClone(candidate);clone.meta.productionNotes=baseline.meta.productionNotes
 assert.equal(clone.scenes.filter(s=>s.stylized.shadowStyle==='charcoal-v1').length,2)
 for(const i of [4,11]){assert.equal(clone.scenes[i].stylized.shadowStyle,'charcoal-v1');delete clone.scenes[i].stylized.shadowStyle}
 assert.deepEqual(clone,baseline)
 parsed(candidate)
 for(const edit of [s=>s.shadowStyle='random',s=>s.shadow=false,s=>s.set='devgarh-village']){
  const raw=structuredClone(candidate);edit(raw.scenes[4].stylized);assert.throws(()=>parsed(raw),/shadow style|Camera does not match/)
 }
})
test('charcoal is local, bounded geometry with a separate rim shader; legacy material is untouched',()=>{
 const scene=new T.Scene(),old=makeSilhouette(scene,1,2,.9),next=makeSilhouette(scene,1,2,.9,'charcoal-v1')
 assert.equal(old.children.length,6);assert.equal(next.children.length,12)
 assert.deepEqual(old.position.toArray(),next.position.toArray());assert.equal(old.scale.x,next.scale.x)
 assert.equal(old.children[0].material.color.getHexString(),'151919')
 for(const child of next.children){
  assert.ok(child.castShadow&&child.receiveShadow)
  const m=child.material;assert.notEqual(m,old.children[0].material);assert.ok(m.emissiveIntensity<=.12)
  const shader={fragmentShader:'#include <opaque_fragment>'};m.onBeforeCompile(shader)
  assert.match(shader.fragmentShader,/outgoingLight \+= vec3/);assert.equal(m.customProgramCacheKey(),'raktvan-charcoal-rim-v1')
 }
 assert.equal(old.children[0].material.emissiveIntensity,1)
 assert.equal(scene.children.filter(o=>o.isLight).length,0)
})
test('forest uses original animation marks and reveal timing, opt-in style only',()=>{
 const raw=[baseline,candidate].map(parsed);const worlds=raw.map(d=>buildStylizedWorld(d.scenes[4],9/16))
 const roots=worlds.map((w,i)=>w.scene.children.find(o=>o.isGroup&&(i?o.name==='raktvan-shadow-charcoal-v1':o.children.length===6&&!o.name)))
 assert.ok(roots.every(Boolean))
 for(const p of [0,.5,.51,.8,1]){
  worlds.forEach(w=>w.update(p*3,p))
  assert.equal(roots[0].visible,p>.5);assert.equal(roots[1].visible,roots[0].visible)
  assert.deepEqual(roots[0].position.toArray(),roots[1].position.toArray())
  assert.deepEqual(worlds[0].camera.position.toArray(),worlds[1].camera.position.toArray())
 }
 worlds.forEach(w=>w.dispose())
})
