// Node-only asset boundary: local generated assets, no arbitrary URL or path from story.
import fs from 'node:fs'
import path from 'node:path'
import {createHash} from 'node:crypto'
import registry from '../asset-library/registry.json' with {type:'json'}

export function modelDefinition(id,character,action) {
 const definition=Object.hasOwn(registry.models??{},id)?registry.models[id]:null
 if(!definition||definition.character!==character||!Object.hasOwn(definition.animations,action))
  throw Error('Invalid registered 3D model, character or animation: '+id)
 return definition
}
export function inspectGlb(bytes){
 if(bytes.length<20||bytes.toString('ascii',0,4)!=='glTF'||bytes.readUInt32LE(4)!==2||bytes.readUInt32LE(8)!==bytes.length)
  throw Error('Invalid GLB header')
 const size=bytes.readUInt32LE(12)
 if(bytes.readUInt32LE(16)!==0x4e4f534a||size>bytes.length-20)throw Error('Invalid GLB JSON chunk')
 const gltf=JSON.parse(bytes.subarray(20,20+size).toString('utf8'))
 if(gltf.buffers?.some(b=>b.uri)||gltf.images?.some(i=>i.uri))throw Error('External GLB references prohibited')
 return gltf
}
export function readRegisteredModels(scene,root='out/assets'){
 const models={},metadata={}
 for(const actor of scene.stylized?.cast??[]){
  if(!actor.model||Object.hasOwn(models,actor.model))continue
  const d=modelDefinition(actor.model,actor.id,actor.action)
  const file=path.join(root,d.file),manifestFile=path.join(root,d.manifest)
  if(!fs.existsSync(file)||!fs.existsSync(manifestFile))
   throw Error('Generated model missing: '+actor.model+'; build with Blender before rendering')
  const manifest=JSON.parse(fs.readFileSync(manifestFile,'utf8'))
  const bytes=fs.readFileSync(file)
  const sha256=createHash('sha256').update(bytes).digest('hex')
  if(manifest.id!==actor.model||manifest.character!==actor.id||manifest.filename!==d.file||manifest.sha256!==sha256||manifest.license!==d.license||manifest.generator!==d.generator)
   throw Error('Generated model integrity/provenance mismatch: '+actor.model)
  const gltf=inspectGlb(bytes)
  const clips=[...Object.values(d.animations),...(d.overlayClip?[d.overlayClip]:[])]
  const morphs=d.morphs??[d.speechMorph]
  if(!gltf.skins?.length||!clips.every(name=>gltf.animations?.some(a=>a.name===name))||
     !morphs.every(name=>gltf.meshes?.some(m=>m.extras?.targetNames?.includes(name))))throw Error('GLB missing required rig, clips or speech morph')
  if(d.rigKind&&manifest.rigKind!==d.rigKind)throw Error('GLB creature rig kind mismatch: '+actor.model)
  if(d.visualRevision&&manifest.visualRevision!==d.visualRevision)throw Error("GLB visual revision mismatch: "+actor.model)
  if(d.rigVersion&&(manifest.rigVersion!==d.rigVersion||!gltf.skins?.some(s=>s.joints?.length>=18)))
   throw Error('GLB rig version or joint contract mismatch: '+actor.model)
  models[actor.model]=bytes.toString('base64')
  metadata[actor.model]=manifest
 }
 return {models,metadata}
}
