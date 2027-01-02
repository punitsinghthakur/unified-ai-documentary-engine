import {validateLayered} from './layered-plan.mjs'
import registry from '../asset-library/registry.json' with {type:'json'}
import {resolveGraphics} from './environment-kit.mjs'
import {resolveAtmosphere} from './atmosphere-config.mjs'
import {resolveDirector} from './cinematic-director.mjs'
import {validateExpressions} from './expression-cues.mjs'
const finite=(x,min,max)=>typeof x==='number'&&Number.isFinite(x)&&x>=min&&x<=max
const pos=p=>Array.isArray(p)&&p.length===2&&p.every(x=>finite(x,-2.6,2.6))
export function validateStylizedScene(doc,s,mode,environment){
 if(environment!=='stylized_3d'){
  if(s.stylized!==undefined)throw Error('Stylized scene requires stylized_3d environment')
  if(s.layered!==undefined)throw Error('Layered settings require 2.5d mode')
  return {}
 }
 if(s.layered!==undefined&&mode!=='2.5d')throw Error('Layered settings require 2.5d mode')
 if(doc.meta?.kind!=='fiction'||!['3d','2.5d'].includes(mode)||s.background||s.history||s.horror||s.actors?.length||s.map||s.prop||s.steps||s.rig)throw Error('Stylized 3D requires original fiction, strict 3d or 2.5d and no legacy overlays')
 const st=s.stylized
 if(!st||!Object.hasOwn(registry.environments,st.set)||!registry.cameras.includes(st.camera)||!Array.isArray(st.cast)||st.cast.length>6)throw Error('Invalid stylized 3D set, camera or cast')
 const allowedCameras={'devgarh-house':['dinner','door','warning','reaction','close-door','child','shadow'],'devgarh-village':['village','village-lamps'],'raktvan-banyan':['banyan','stone'],'raktvan-forest':['forest'],'raktvan-trail':['trail'],'devgarh-riverside':['riverside-wide','shrine-bank','river-path']}
 if(!allowedCameras[st.set].includes(st.camera))throw Error('Camera does not match stylized set')
 const layered=mode==='2.5d'?validateLayered(s.layered??{},st):undefined
 resolveAtmosphere(st,resolveGraphics(st))
 if(st.ambience!==undefined&&!registry.ambience.includes(st.ambience))throw Error('Invalid stylized ambience')
 if(st.tail!==undefined&&!finite(st.tail,0,4))throw Error('Invalid stylized tail')
 if(st.artRevision!==undefined&&st.artRevision!=='v5d')throw Error('Invalid stylized art revision')
 if(st.shadow!==undefined&&typeof st.shadow!=='boolean')throw Error('Invalid stylized shadow')
 if(st.shadowStyle!==undefined&&(st.shadowStyle!=='charcoal-v1'||st.shadow!==true||mode!=='3d'||!['raktvan-forest','devgarh-house'].includes(st.set)))throw Error('Invalid shadow style: requires an animated forest or house shadow in true 3d')
 if(st.effects!==undefined&&(!Array.isArray(st.effects)||st.effects.length>8||st.effects.some(e=>!e||!registry.effects.includes(e.type)||!finite(e.volume??1,0,1)||!(e.at==='start'||e.at==='end'||Number.isInteger(e.line)&&e.line>=0&&e.line<(s.speech??s.narration?.lines??[s.text]).length))))throw Error('Invalid stylized effect')
 const profile=st.motionProfile??'legacy'
 if(!['legacy','contact-v3'].includes(profile))throw Error('Invalid motion profile')
 const ids=new Set()
 const cast=st.cast.map(a=>{
  if(!a||!Object.hasOwn(registry.characters,a.id)||ids.has(a.id)||!pos(a.position)||!(registry.animations.includes(a.action)||registry.creatureAnimations?.includes(a.action))||!finite(a.facing??0,-360,360))throw Error('Invalid stylized 3D actor')
  if((registry.characters[a.id].requiresModel||a.action==='loom')&&!a.model)throw Error('Creature requires registered model')
  if(a.model!==undefined){
   const model=typeof a.model==='string'&&Object.hasOwn(registry.models??{},a.model)?registry.models[a.model]:null
   if(!model||model.character!==a.id||!Object.hasOwn(model.animations,a.action))throw Error('Invalid registered 3D model, character or animation')
  }
  if(a.model&&((registry.models[a.model].rigVersion===3)!==(profile==='contact-v3')))throw Error('V3 model requires contact-v3 profile and vice versa')
  if(a.focus!==undefined&&(profile!=='contact-v3'||typeof a.focus!=='string'||a.focus===a.id))throw Error('Invalid actor focus')
  if(a.action==='walk'&&!pos(a.to))throw Error('Walk requires destination')
  if(a.to!==undefined&&a.action!=='walk')throw Error('Only walk accepts destination')
  ids.add(a.id)
  return {...a,look:registry.characters[a.id]}
 })
 const byId=new Map(cast.map(a=>[a.id,a]))
 for(const a of cast)if(a.focus!==undefined&&!byId.has(a.focus))throw Error('Actor focus target must be in scene')
 if(st.interactions!==undefined){
  if(profile!=='contact-v3'||!Array.isArray(st.interactions)||st.interactions.length>12)throw Error('Invalid interaction profile')
  const used=new Set(),lineCount=(s.speech??s.narration?.lines??[s.text]).length
  for(const c of st.interactions){
   const source=byId.get(c?.actor),target=byId.get(c?.target)
   const key=c?.actor+':'+c?.line
   if(!c||c.type!=='comfort'||!source?.model||!target?.model||source===target||!['left','right'].includes(c.hand)||
     !Number.isInteger(c.line)||c.line<0||c.line>=lineCount||used.has(key))throw Error('Invalid character interaction')
   used.add(key)
  }
 }
 if(cast.some(a=>a.action==='loom')&&!st.expressions)throw Error('Loom requires timed snarl cue')
 validateExpressions(st,cast,(s.speech??s.narration?.lines??[s.text]).length)
 resolveDirector({...st,cast},(s.speech??s.narration?.lines??[s.text??s.caption]).map(l=>typeof l==='string'?{text:l}:l))
 return {stylized:{...st,cast},...(layered?{layered}:{})}
}
