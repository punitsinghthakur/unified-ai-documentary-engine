import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as T from 'three'
import {parse} from '../unified/story.mjs'
import {productionOptions,applyProductionOptions} from '../unified/studio-options.mjs'
import {searchEnvironmentKits,resolveGraphics} from '../unified/environment-kit.mjs'
import {buildRiversideV4,makeTerrain,terrainHeight,WATER_LEVEL,riverCenter,riverHalfWidth,STRUCTURES} from '../unified/riverside-v4.mjs'
import {buildStylizedWorld} from '../unified/stylized-world.mjs'

const source=()=>JSON.parse(fs.readFileSync('inbox/raktvan-v2-dev4a2-poc.json','utf8'))
const doc=()=>parse(JSON.stringify(source()))
const build=profile=>buildRiversideV4(new T.Scene(),{graphics:resolveGraphics({...doc().scenes[0].stylized,graphicsProfile:profile}),seed:291,day:true})
test('riverside registry recipe is explicit, searchable, versioned and fail closed',()=>{
 const found=searchEnvironmentKits({set:'devgarh-riverside',revision:1,tags:['terrain','water']})
 assert.equal(found.length,1);assert.equal(found[0].id,'devgarh-riverside-v4a2')
 assert.ok(found[0].license&&found[0].source)
 for(const change of [{environmentKit:undefined},{environmentKit:'devgarh-village-v4a'},{graphicsProfile:'legacy'},{graphicsProfile:'ultra'},{camera:'village'}]){
  const d=source();Object.assign(d.scenes[0].stylized,change);assert.throws(()=>parse(JSON.stringify(d)))
 }
 assert.throws(()=>applyProductionOptions(doc(),productionOptions({STUDIO_GRAPHICS:'legacy'})),/explicit registered/)
 const d=doc();applyProductionOptions(d,productionOptions({STUDIO_GRAPHICS:'balanced'}));assert.equal(resolveGraphics(d.scenes[0].stylized).profile,'balanced')
})
test('terrain is deterministic, nonflat outside level actor corridor and riverbed below water',()=>{
 const a=makeTerrain(291,0),b=makeTerrain(291,0),c=makeTerrain(292,0)
 assert.deepEqual(a.attributes.position.array,b.attributes.position.array)
 assert.deepEqual(a.attributes.color.array,b.attributes.color.array)
 assert.notDeepEqual(a.attributes.position.array,c.attributes.position.array)
 assert.equal(a.attributes.position.count,41*41);assert.ok(a.boundingBox.min.y<-.6&&a.boundingBox.max.y>.5)
 const mesh=new T.Mesh(a,new T.MeshBasicMaterial()),ray=new T.Raycaster();mesh.updateMatrixWorld()
 for(const x of [-2.6,0,2.6])for(const z of [-2.6,0,2.6]){
  assert.equal(terrainHeight(x,z),0)
  ray.set(new T.Vector3(x,5,z),new T.Vector3(0,-1,0))
  assert.ok(Math.abs(ray.intersectObject(mesh)[0].point.y)<.03)
 }
 for(const z of [-20,-5,0,10]){
  const x=riverCenter(z)
  assert.ok(terrainHeight(x,z)<WATER_LEVEL)
  assert.ok(terrainHeight(x-1.6*riverHalfWidth(z),z)>WATER_LEVEL)
 }
 for(const p of Object.values(STRUCTURES))assert.ok(Math.abs(terrainHeight(p.x,p.z)-p.y)<1e-9)
 for(const g of [a,b,c])g.dispose()
 mesh.material.dispose()
})
test('animated river can seek absolute time; real distant LOD batches switch representation',()=>{
 const b=build('balanced'),camera=new T.PerspectiveCamera()
 const water=b.root.getObjectByName('animated-river'),snapshot=()=>Array.from(water.geometry.attributes.position.array)
 assert.equal(water.geometry.attributes.position.count,369)
 camera.position.set(0,5,5);b.update(0,camera);const first=snapshot()
 b.update(1,camera);assert.notDeepEqual(snapshot(),first);assert.ok(snapshot().every(Number.isFinite))
 b.update(0,camera);assert.deepEqual(snapshot(),first)
 assert.ok(b.stats.lod.pairs>0)
 const initial={...b.stats.lod}
 const leaves=b.root.children.filter(o=>o.isInstancedMesh&&o.name==='v4:river-leaf')
 const counts=()=>leaves.filter(o=>o.visible).length
 assert.ok(leaves.length>counts())
 camera.position.set(500,500,500);b.update(0,camera)
 assert.equal(b.stats.lod.near,0);assert.equal(b.stats.lod.far,b.stats.lod.pairs)
 assert.ok(leaves.filter(o=>o.visible).every(o=>o.geometry.attributes.position.count===60))
 camera.position.set(0,5,5);b.update(0,camera)
 assert.deepEqual(b.stats.lod,initial)
 assert.equal(b.stats.lod.near+b.stats.lod.far,b.stats.lod.pairs)
 const scene=b.root.parent;b.dispose();assert.ok(!scene.children.includes(b.root))
})
test('quality profiles reuse the seeded tree layout and geometry; real world updates water',()=>{
 const fast=build('fast'),balanced=build('balanced')
 const trunks=b=>b.root.children.filter(o=>o.isInstancedMesh&&o.name==='v4:river-trunk').map(o=>Array.from(o.instanceMatrix.array))
 assert.equal(fast.stats.trees,42);assert.equal(balanced.stats.trees,42)
 assert.deepEqual(trunks(fast),trunks(balanced))
 assert.ok(fast.stats.terrainVertices<balanced.stats.terrainVertices)
 assert.ok(fast.stats.waterVertices<balanced.stats.waterVertices)
 assert.ok(fast.stats.instances>fast.stats.batches)
 assert.ok(balanced.stats.textures<=6)
 assert.equal(fast.stats.lod,undefined)
 const world=buildStylizedWorld(doc().scenes[0],9/16)
 world.update(0,0);const mesh=world.scene.getObjectByName('animated-river'),a=Array.from(mesh.geometry.attributes.position.array)
 world.update(1,.5);assert.notDeepEqual(Array.from(mesh.geometry.attributes.position.array),a)
 for(const w of [fast,balanced,world])w.dispose()
})
