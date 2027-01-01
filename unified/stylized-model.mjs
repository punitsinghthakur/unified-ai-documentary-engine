import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import registry from '../asset-library/registry.json' with {type:'json'}

export async function loadStylizedModels(payload={}){
 const result={}
 for(const [id,encoded] of Object.entries(payload)){
  if(!Object.hasOwn(registry.models??{},id))throw Error('Unknown model payload')
  const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))
  result[id]=await new GLTFLoader().parseAsync(bytes.buffer,'')
 }
 return result
}
export function buildImportedActor(scene,actor,gltf){
 if(!gltf)throw Error('Model payload not loaded: '+actor.model)
 const definition=registry.models[actor.model]
 const root=new T.Group(),visual=clone(gltf.scene)
 root.name=actor.look.name;root.scale.setScalar(actor.look.heightScale)
 root.add(visual);scene.add(root)
 const mouth=[]
 visual.traverse(o=>{
  if(o.isMesh){o.castShadow=true;o.receiveShadow=true}
  const index=o.morphTargetDictionary?.[definition.speechMorph]
  if(Number.isInteger(index))mouth.push({mesh:o,index})
 })
 if(!mouth.length)throw Error('Missing speech morph for '+actor.model)
 const clip=T.AnimationClip.findByName(gltf.animations,definition.animations[actor.action])
 if(!clip)throw Error('Missing animation for '+actor.model)
 const mixer=new T.AnimationMixer(visual),action=mixer.clipAction(clip)
 if(actor.action==='warn'){action.setLoop(T.LoopOnce,1);action.clampWhenFinished=true}
 action.play()
 return {root,updateImported(t,pose){
  // Sample animation at render time, independent of real time and dropped preview frames.
  mixer.setTime(t)
  for(const {mesh,index} of mouth)mesh.morphTargetInfluences[index]=Math.max(0,Math.min(1,pose.mouth??0))
 }}
}
