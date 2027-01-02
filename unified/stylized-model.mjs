import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import {legContact,solveTwoBone} from './contact-ik.mjs'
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
 if(definition.rigVersion>=2)return buildFamilyActor(root,visual,gltf,actor,definition)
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


// One skeleton per actor, clips blended from explicit times/weights. No wall-clock state,
// so previews, full renders and out-of-order frame requests have the same pose.
function buildFamilyActor(root,visual,gltf,actor,definition){
 const mixer=new T.AnimationMixer(visual),actions=new Map(),morphs=new Map(),bones=new Map()
 visual.traverse(o=>{
  if(o.isBone)bones.set(o.name,o)
  for(const [name,index] of Object.entries(o.morphTargetDictionary??{})){
   if(!morphs.has(name))morphs.set(name,[])
   morphs.get(name).push({o,index})
  }
 })
 const required=[...Object.values(definition.animations),definition.overlayClip]
 for(const name of new Set(required)){
  const clip=T.AnimationClip.findByName(gltf.animations,name)
  if(!clip)throw Error('Missing family animation: '+name)
  const action=mixer.clipAction(clip)
  action.play();action.paused=true;action.setEffectiveWeight(0)
  actions.set(name,{action,duration:clip.duration})
 }
 const head=bones.get('Head'),eyes=['EyeL','EyeR'].map(name=>bones.get(name)||bones.get(name.replace('Eye','Eye.')))
 if(!head||eyes.some(e=>!e))throw Error('Missing family gaze bones')
 const v3=definition.rigVersion===3
 const legs={},arms={}
 if(v3){
  root.updateWorldMatrix(true,true)
  const get=name=>{const b=bones.get(name);if(!b)throw Error('Missing contact joint '+name);return b}
  for(const side of ['L','R']){
   const end=get('Foot'+side)
   legs[side]={upper:get('Thigh'+side),lower:get('Shin'+side),end,
    restHeight:end.getWorldPosition(new T.Vector3()).y,restRotation:end.getWorldQuaternion(new T.Quaternion())}
   arms[side]={upper:get('UpperArm'+side),lower:get('Forearm'+side),end:get('Hand'+side)}
  }
 }
 // Reset all bones touched by post-mixer IK and gaze before each deterministic seek.
 const gazeBones=[head,...eyes,...Object.values(legs).flatMap(l=>[l.upper,l.lower,l.end]),
  ...Object.values(arms).flatMap(a=>[a.upper,a.lower,a.end])],gazeRest=gazeBones.map(b=>b.quaternion.clone())
 const clamp=v=>Math.max(0,Math.min(1,v))
 const sample=(name,phase,weight,loop=true)=>{
  const {action,duration}=actions.get(name)
  action.time=duration*(loop?((phase%1)+1)%1:clamp(phase))
  action.enabled=true
  action.setEffectiveWeight(clamp(weight))
 }
 const morph=(name,value)=>{
  for(const {o,index} of morphs.get(name)??[])o.morphTargetInfluences[index]=clamp(value)
 }
 const model={root,familyRig:true,contactRig:v3,creatureRig:definition.rigKind==='creature-v1',contactQA:[],interactionQA:null,
 joint(name){return bones.get(name)?.getWorldPosition(new T.Vector3())},
 applyComfort(side,target,weight){
  if(!v3||!arms[side]||weight<=0)return
  const {upper,lower,end}=arms[side]
  root.updateWorldMatrix(true,true)
  const origin=end.getWorldPosition(new T.Vector3())
  const goal=origin.clone().lerp(target,clamp(weight))
  // Down/outward elbow preference for a gentle reach, not a violent arm snap.
  const pole=new T.Vector3(side==='L'?.40:-.40,-1,.18).applyQuaternion(root.getWorldQuaternion(new T.Quaternion()))
  model.interactionQA=solveTwoBone(upper,lower,end,goal,pole)
 },updateImported(t,pose){
  // The actions are explicit absolute poses with normalized blending weights.
  for(const {action} of actions.values())action.setEffectiveWeight(0)
  const walk=clamp(pose.walkWeight??0),talk=pose.speaking?clamp(pose.talkWeight??0):0
  if(actor.action==='walk'){
   sample('Walk',pose.walkCycle??0,walk)
   sample('Idle',t/2,(1-walk)*(1-talk))
   sample('Talk',(pose.speechAge??0)/1.55,(1-walk)*talk)
  }else if(model.creatureRig&&actor.action==='loom'){
   const weight=clamp(pose.loomWeight??0)
   sample('Idle',t/2,1-weight);sample('Loom',.5,weight,false)
  }else{
   const name=definition.animations[actor.action]
   // Preserve a seated/fear/action pose when speaking; do not stand up to gesture.
   const blend=['sit','fear','chop','reach','warn'].includes(actor.action)?0:talk
   const phase=actor.action==='warn'&&pose.speaking?(pose.speechAge??0)/1.6:t/2
   if(actor.action==='warn'&&pose.hasOwnDialogue&&!pose.speaking)sample('Listen',t/2,1)
   else sample(name,phase,1-blend,actor.action!=='warn')
   if(blend)sample('Talk',(pose.speechAge??0)/1.55,blend)
  }
  // Restore the uncluttered mixer pose: Three may skip writing unchanged tracks.
  // Without this step repeated seek/render of the same frame accumulates gaze rotation.
  gazeBones.forEach((bone,i)=>bone.quaternion.copy(gazeRest[i]))
  mixer.update(0)
  gazeBones.forEach((bone,i)=>gazeRest[i].copy(bone.quaternion))
  model.headYaw=pose.headYaw??0
  head.rotateY(model.headYaw)
  if(v3&&pose.contactProfile)head.rotateX(pose.headPitch??0)
  for(const eye of eyes)eye.rotateY((pose.headYaw??0)*.22)
  morph('SpeechOpen',pose.mouth??0);morph('SpeechWide',pose.speechWide??0)
  morph('Blink',pose.blink??0);morph('Concern',pose.concern??0)
  if(v3)morph('SpeechRound',pose.speechRound??0)
  if(model.creatureRig)morph('Snarl',pose.snarl??0)
  model.contactQA=[];model.interactionQA=null
  if(v3&&pose.contactTargets){
   root.updateWorldMatrix(true,true)
   for(const side of ['L','R'])model.contactQA.push({side,...legContact(root,legs[side],pose.contactTargets[side])})
  }
 }}
 return model
}
