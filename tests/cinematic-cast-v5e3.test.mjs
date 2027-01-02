import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import registry from '../asset-library/registry.json' with {type:'json'}
import {parse} from '../unified/story.mjs'
import {inspectGlb,readRegisteredModels} from '../unified/model-assets.mjs'
const old=JSON.parse(fs.readFileSync('inbox/raktvan-ep01-v5e2-candidate.json','utf8'))
const next=JSON.parse(fs.readFileSync('inbox/raktvan-ep01-v5e3-candidate.json','utf8'))
const ids=['arjun','gauri','kishan','worker']
test('new cast is opt-in, all accepted environment kits, story, dialogue and marks unchanged',()=>{
 const c=structuredClone(next);c.meta.productionNotes=old.meta.productionNotes
 c.scenes.forEach((s,i)=>s.stylized.cast.forEach((a,j)=>{
  assert.equal(a.model,a.id+'-blender-v4')
  const original=old.scenes[i].stylized.cast[j]
  if(original.model)a.model=original.model;else delete a.model
 }))
 assert.deepEqual(c,old)
 const d=parse(JSON.stringify(next));assert.equal(d.scenes.length,12)
 for(const id of ids){const m=registry.models[id+'-blender-v4'];assert.equal(m.rigVersion,3);assert.equal(m.visualRevision,4);assert.equal(m.character,id)}
 const wrong=structuredClone(next);wrong.scenes[4].stylized.cast[0].model='arjun-blender-v4'
 assert.throws(()=>parse(JSON.stringify(wrong)),/Invalid registered/)
})
test('generated models have original embedded cloth maps, 18 joints, 10 clips and five face morphs',t=>{
 if(!ids.every(id=>fs.existsSync('out/assets/'+id+'-blender-v4.glb'))){
  if(process.env.STUDIO_REQUIRE_MODEL==='1')assert.fail('V4 cast missing')
  t.skip('Generate original Blender visual revision 4');return
 }
 const doc=parse(JSON.stringify(next)),seen=new Set()
 for(const scene of doc.scenes)for(const [id,b] of Object.entries(readRegisteredModels(scene).models)){
  if(seen.has(id))continue;seen.add(id)
  const g=inspectGlb(Buffer.from(b,'base64'));assert.equal(g.skins[0].joints.length,18);assert.equal(g.animations.length,10)
  assert.ok(g.images.length>=2&&g.images.every(i=>Number.isInteger(i.bufferView)&&!i.uri))
  assert.ok(g.materials.filter(m=>m.pbrMetallicRoughness?.baseColorTexture).length>=2)
  for(const morph of registry.models[id].morphs)assert.ok(g.meshes.some(m=>m.extras?.targetNames?.includes(morph)),morph)
  const v3=id.replace('v4','v3')
  if(fs.existsSync('out/assets/'+v3+'.glb')){
   const prior=inspectGlb(fs.readFileSync('out/assets/'+v3+'.glb'))
   assert.deepEqual(g.skins[0].joints.map(j=>g.nodes[j].name),prior.skins[0].joints.map(j=>prior.nodes[j].name))
  }
  if(id.startsWith('worker'))assert.ok(g.nodes.some(n=>n.name?.includes('Axe iron head')))
 }
 assert.equal(seen.size,4)
})
