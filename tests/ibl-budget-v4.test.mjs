import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as T from 'three'
import {parse} from '../unified/story.mjs'
import {resolveGraphics} from '../unified/environment-kit.mjs'
import {resolveAtmosphere} from '../unified/atmosphere-config.mjs'
import {applyIblMaterials} from '../unified/ibl-v4.mjs'
import {applyProductionOptions,productionOptions} from '../unified/studio-options.mjs'
const old=JSON.parse(fs.readFileSync('inbox/raktvan-v2-dev4b2-poc.json'))
const revised=JSON.parse(fs.readFileSync('inbox/raktvan-v2-dev4b3-poc.json'))
test('v4b3 scene inputs differ only in explicit IBL scope, all previous inputs remain valid',()=>{
 const copy=structuredClone(revised)
 copy.meta.productionNotes=old.meta.productionNotes
 for(const s of copy.scenes)delete s.stylized.atmosphere.iblScope
 assert.deepEqual(copy,old)
 const d=parse(JSON.stringify(revised))
 for(const scene of d.scenes)assert.equal(resolveAtmosphere(scene.stylized,resolveGraphics(scene.stylized)).iblScope,'cast-accent')
 const legacy=parse(JSON.stringify(old)).scenes[0]
 assert.equal(resolveAtmosphere(legacy.stylized,resolveGraphics(legacy.stylized)).iblScope,undefined)
 const invalid=structuredClone(revised);invalid.scenes[0].stylized.atmosphere.iblScope='automatic'
 assert.throws(()=>parse(JSON.stringify(invalid)),/IBL scope/)
 applyProductionOptions(d,productionOptions({STUDIO_ATMOSPHERE:'off'}))
 assert.deepEqual(d.scenes[0].atmosphereAsset.features,[])
})
test('scoped map affects actual cast descendants and named accents; terrain/water/vegetation stay direct lit; release restores maps',()=>{
 const scene=new T.Scene(),cast=new T.Group(),nested=new T.Group()
 cast.userData.v4IblCast=true;scene.add(cast);cast.add(nested)
 const map=new T.Texture(),originalMap=new T.Texture(),geo=new T.BoxGeometry()
 const add=(name,parent=scene)=>{const m=new T.MeshStandardMaterial({name,envMapIntensity:.77});parent.add(new T.Mesh(geo,m));return m}
 const actor=add('skin.001',nested),trim=add('trim'),terrain=add('riverbank'),water=add('river-water'),tree=add('foliage')
 const basic=new T.MeshBasicMaterial({name:'trim'});scene.add(new T.Mesh(geo,basic))
 actor.envMap=originalMap
 const a=applyIblMaterials(scene,map,true,'cast-accent')
 assert.equal(scene.environment,null);assert.equal(a.materials,2);assert.equal(a.totalMaterials,5)
 assert.equal(actor.envMap,map);assert.equal(trim.envMap,map);assert.equal(actor.envMapIntensity,.48)
 for(const m of [terrain,water,tree]){assert.equal(m.envMap,null);assert.equal(m.envMapIntensity,.77)}
 a.dispose();assert.equal(actor.envMap,originalMap);assert.equal(actor.envMapIntensity,.77);assert.equal(trim.envMap,null)
 const b=applyIblMaterials(scene,map,false)
 assert.equal(scene.environment,map);assert.equal(b.materials,5);assert.equal(terrain.envMapIntensity,.35)
 b.dispose();assert.equal(scene.environment,null);assert.equal(terrain.envMapIntensity,.77)
 assert.throws(()=>applyIblMaterials(scene,map,true,'bad'),/scope/)
})
