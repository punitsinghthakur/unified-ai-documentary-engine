import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as T from 'three'
import {parse} from '../unified/story.mjs'
import {productionOptions,applyProductionOptions} from '../unified/studio-options.mjs'
import {searchEnvironmentKits,resolveEnvironmentKit,resolveGraphics} from '../unified/environment-kit.mjs'
import {materialMaps,buildVillageV4} from '../unified/village-v4.mjs'
import {buildStylizedWorld} from '../unified/stylized-world.mjs'
import {VILLAGE_HUTS} from '../unified/village-layout.mjs'
const source=()=>JSON.parse(fs.readFileSync('inbox/raktvan-v2-dev4a-poc.json','utf8'))
const doc=()=>parse(JSON.stringify(source()))
test('reuse first: registry search returns pinned compatible original recipe, misses fail closed',()=>{
 const found=searchEnvironmentKits({set:'devgarh-village',tags:['houses','fiction'],revision:1})
 assert.equal(found.length,1);assert.equal(found[0].id,'devgarh-village-v4a')
 assert.equal(found[0].revision,1);assert.ok(found[0].license&&found[0].source)
 assert.deepEqual(searchEnvironmentKits({set:'raktvan-forest',revision:1}),[])
 assert.throws(()=>resolveEnvironmentKit('../nope','devgarh-village'),/Unregistered/)
 const d=source();d.scenes[0].stylized.environmentKit='unknown'
 assert.throws(()=>parse(JSON.stringify(d)),/Unregistered/)
})
test('explicit opt-in and legacy override preserve scene speech and settings; unsupported profile rejected',()=>{
 const d=doc(),lines=structuredClone(d.scenes.map(s=>s.lines))
 assert.equal(resolveGraphics(d.scenes[0].stylized).profile,'balanced')
 const namedOnly={...d.scenes[0].stylized};delete namedOnly.graphicsProfile
 assert.equal(resolveGraphics(namedOnly).profile,'legacy')
 applyProductionOptions(d,productionOptions({STUDIO_GRAPHICS:'legacy'},'9:16'))
 assert.equal(resolveGraphics(d.scenes[0].stylized).kit,null)
 assert.deepEqual(d.scenes.map(s=>s.lines),lines)
 const selected=doc();applyProductionOptions(selected,productionOptions({STUDIO_GRAPHICS:"fast"}))
 assert.equal(selected.scenes[0].environmentAsset.id,"devgarh-village-v4a");assert.equal(selected.scenes[0].environmentAsset.graphicsProfile,"fast")
 assert.throws(()=>productionOptions({STUDIO_GRAPHICS:'ultra'}),/Invalid/)
 const bad=source();bad.scenes[0].stylized.graphicsProfile='ultra';assert.throws(()=>parse(JSON.stringify(bad)),/Unsupported/)
 const old=parse(fs.readFileSync('inbox/raktvan-v2-dev3-poc.json','utf8'))
 assert.equal(resolveGraphics(old.scenes[0].stylized).profile,'legacy')
 assert.throws(()=>applyProductionOptions(old,productionOptions({STUDIO_GRAPHICS:'balanced'})),/requires|needs/)
})
test('deterministic PBR texture buffers, valid roughness/normal values, bounded sizes',()=>{
 const a=materialMaps('stone',64,291),b=materialMaps('stone',64,291),c=materialMaps('stone',64,292)
 assert.deepEqual(a,b);assert.notDeepEqual(a.colour,c.colour)
 assert.equal(a.normal.length,64*64*4)
 for(let i=0;i<a.normal.length;i+=4){assert.ok(a.normal[i+2]>220);assert.equal(a.normal[i+3],255);assert.ok(a.roughness[i+1]>=180)}
 assert.throws(()=>materialMaps('stone',4096,1),/Unsupported/)
})
test('real instanced meshes, reusable maps and finite transforms, stable layout',()=>{
 const d=doc(),s=d.scenes[0],graphics=resolveGraphics(s.stylized)
 const make=()=>buildVillageV4(new T.Scene(),{graphics,seed:s.config.seed,textures:true,day:true})
 const a=make(),b=make()
 assert.ok(a.stats.instances>300);assert.ok(a.stats.batches<a.stats.instances/2);assert.equal(a.stats.geometries,5)
 assert.equal(a.stats.textures,18)
 const instances=a.root.children.filter(o=>o.isInstancedMesh)
 assert.ok(instances.every(o=>o.boundingBox&&!o.boundingBox.isEmpty()&&o.instanceMatrix.array.every(Number.isFinite)))
 assert.deepEqual(instances.map(o=>Array.from(o.instanceMatrix.array)),b.root.children.filter(o=>o.isInstancedMesh).map(o=>Array.from(o.instanceMatrix.array)))
 const m=instances.find(o=>o.material.map).material
 assert.equal(m.map.colorSpace,T.SRGBColorSpace);assert.equal(m.normalMap.colorSpace,T.NoColorSpace)
 assert.ok(m.roughnessMap);assert.ok(VILLAGE_HUTS.every(([x,z,k])=>Math.abs(x)-1.5*k>1.3))
 const parent=a.root.parent;a.dispose();b.dispose();assert.ok(!parent.children.includes(a.root))
})
test('renderer profile and no-texture switch are isolated; old route unchanged',()=>{
 const s=doc().scenes[0];s.config.environment.textures=false;s.stylized.graphicsProfile='fast'
 const a=buildStylizedWorld(s,9/16)
 assert.equal(a.graphicsStats.textures,0)
 assert.ok(a.scene.children.filter(o=>o.isDirectionalLight).every(o=>!o.castShadow))
 s.stylized.graphicsProfile='legacy';const b=buildStylizedWorld(s,9/16)
 assert.equal(b.graphicsStats,undefined);assert.ok(b.scene.children.some(o=>o.isDirectionalLight&&o.castShadow))
 a.update(1,.5);b.update(1,.5);assert.deepEqual(a.camera.position.toArray(),b.camera.position.toArray())
 a.dispose()
})
