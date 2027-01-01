import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {parse} from '../unified/story.mjs'
import {actorMotion,cameraShots} from '../unified/stylized-motion.mjs'

const pilot=()=>parse(fs.readFileSync('inbox/raktvan-3d-pilot.json','utf8'))
test('stylized pilot is 3D, no generic fallback or 2D puppets, with stable cast',()=>{
 const p=pilot();assert.equal(p.scenes.length,3);assert.equal(p.requests.length,0)
 assert.ok(p.scenes.every(s=>s.mode==='3d'&&s.environment==='stylized_3d'&&s.actors.length===0&&s.config.subtitles===false))
 const arjun=p.scenes.map(s=>s.stylized.cast.find(a=>a.id==='arjun').look)
 assert.deepEqual(arjun[0],arjun[1]);assert.deepEqual(arjun[1],arjun[2])
 assert.ok(p.scenes[2].lines.some(l=>l.speaker==='गौरी'))
 const old=parse(JSON.stringify({scenes:[{text:'नमस्ते'}]}));assert.equal(old.scenes[0].stylized,undefined)
})
test('unknown assets and invalid walking destination are rejected',()=>{
 const d=JSON.parse(fs.readFileSync('inbox/raktvan-3d-pilot.json','utf8'))
 d.scenes[0].stylized.cast[0].id='missing';assert.throws(()=>parse(JSON.stringify(d)),/Invalid stylized 3D actor/)
 const e=JSON.parse(fs.readFileSync('inbox/raktvan-3d-pilot.json','utf8'))
 delete e.scenes[1].stylized.cast[0].to;assert.throws(()=>parse(JSON.stringify(e)),/Walk requires destination/)
})
test('walking changes position, poses are deterministic and talking drives mouth',()=>{
 const p=pilot(),a=p.scenes[1].stylized.cast[0]
 const start=actorMotion(a,0,0),middle=actorMotion(a,1.1,.5),end=actorMotion(a,4,1)
 assert.deepEqual([start.x,start.z],a.position)
 assert.deepEqual([end.x,end.z],a.to)
 assert.notEqual(middle.z,start.z)
 assert.notEqual(middle.thighL,middle.thighR)
 assert.deepEqual(actorMotion(a,1.1,.5),middle)
 const g=p.scenes[2].stylized.cast[1]
 assert.ok(actorMotion(g,1,.5,true,.6).mouth>0)
 assert.equal(actorMotion(g,1,.5,false,.6).mouth,0)
 assert.ok(actorMotion(g,1,.5).armL<0)
 assert.equal(Object.keys(cameraShots).length,4)
})
test('Three world has real geometry, original cast and a native portrait camera',async t=>{
 let T;try{T=await import('three')}catch(e){if(e.code==='ERR_MODULE_NOT_FOUND')return t.skip('Run npm ci for Three scene graph check');throw e}
 const {buildStylizedWorld}=await import('../unified/stylized-world.mjs')
 const s=pilot().scenes[1],world=buildStylizedWorld(s,9/16)
 let meshes=0;world.scene.traverse(o=>{if(o instanceof T.Mesh)meshes++})
 assert.ok(meshes>65)
 assert.equal(world.cast.length,3)
 assert.equal(world.camera.aspect,9/16)
 world.update(0,0);const a=world.cast[0].model.root.position.clone()
 world.update(2,.8);assert.notEqual(world.cast[0].model.root.position.z,a.z)
})
