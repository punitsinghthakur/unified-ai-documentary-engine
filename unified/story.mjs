import {validateTransition} from './transition-plan.mjs'
import {validateAudioDirection} from './audio-direction.mjs'
import {validateEditorial} from './editorial-plan.mjs'
import {validateStylizedScene} from './stylized-schema.mjs'
import {resolveContinuity} from './scene-continuity.mjs'
import {validateHorrorScene} from './horror-schema.mjs'
import {historicalScene} from './history.mjs'
import {configFor,modeFor,studioModes} from '../scripts/config.mjs'
import {createHash} from 'node:crypto'
export const hash=data=>createHash('sha256').update(data).digest('hex')
export function parse(raw,json=true){
 const doc=json?JSON.parse(raw):{scenes:raw.trim().split(/\n+/).map(line=>{
  const [,speaker,text]=line.match(/^(?:([^:：]{1,30})[:：])?(.+)$/u)||[]
  return {speech:[{speaker,text}],location:/पहाड़|बर्फ|कारगिल/.test(line)?'highlands':'mountain_valley'}
 })}
 if(!doc.scenes?.length)throw Error('No scenes')
 if(doc.meta?.kind==='documentary'&&!doc.meta.sources?.every?.(s=>/^https:\/\//.test(s.url)))throw Error('Missing sources')
 if(doc.meta?.kind==='documentary'&&!doc.meta.sources.length)throw Error('Empty sources')
 const legacy={kokoro:'kokoro:hf_alpha','mithi-satvik':'mithi:satvik','mithi-charvi':'mithi:charvi','indic-male':'indic:male','indic-female':'indic:female'}
 if(doc.voiceMode&&!Object.hasOwn(legacy,doc.voiceMode))throw Error('Use legacy npm run render for this voice mode')
 const cast=new Map(),requests=new Map()
 const scenes=[]
 for(let s of doc.scenes){
  if(Object.hasOwn(s,'archiveMeta'))throw Error('archiveMeta is renderer-owned; use history.archive')
  if(Object.hasOwn(s,'continuityAsset'))throw Error('continuityAsset is renderer-owned; use stylized.continuity')
  if(Object.hasOwn(s,'audioDirectionPlan')||Object.hasOwn(s,'perceivedLevel'))throw Error('Audio direction report is renderer-owned')
  if(Object.hasOwn(s,'editorialTransition')){if(!scenes.length)throw Error('Incoming transition needs a previous scene');s={...s,editorialTransition:validateTransition(s.editorialTransition)}}
  if(Object.hasOwn(s,'editorial'))s={...s,editorial:validateEditorial(s.editorial)}
  const mode=modeFor(doc,s,studioModes),environment=s.environment??(s.location==='mountain_valley'?'mountain_valley':'highlands')
  if(Object.hasOwn(s,'audioDirection')){if(environment!=='stylized_3d')throw Error('Audio direction requires stylized 3D');s={...s,audioDirection:validateAudioDirection(s.audioDirection)}}
  if(!['highlands','mountain_valley','industrial_city','coal_mine','historical','stylized_3d'].includes(environment))throw Error('Unsupported environment')
  if(mode==='2.5d'&&environment!=='stylized_3d')throw Error('2.5d requires a registered stylized_3d set')
  if(environment==='historical')s=historicalScene(doc,s,mode)
  else if(s.history)throw Error('Historical set needs historical environment')
  if(environment==='coal_mine'&&mode!=='2d')throw Error('Mine requires 2d')
  if(mode==='3d'&&(s.actors?.length||s.background||s.map||s.prop))throw Error('2D elements in strict 3d')
  const lines=(s.speech??s.narration?.lines??[s.text??s.caption]).map(entry=>{
   const {speaker,text,voice}=typeof entry==='string'?{text:entry}:entry
   if(!text?.trim())throw Error('Empty line')
   if(speaker&&!cast.has(speaker))cast.set(speaker,cast.size)
   const female=/woman|female|माँ|रीना/.test(speaker)||cast.get(speaker)%2===1
   return {text,speaker,voice:voice??doc.voices?.[speaker]??doc.voice??legacy[doc.voiceMode]??(female?'mithi:charvi':'mithi:satvik')}
  })
  const actors=s.actors??(environment==='stylized_3d'?[]:[...new Set(lines.map(l=>l.speaker).filter(Boolean))].map(asset=>({asset})))
  if(mode==='3d'&&actors.length)throw Error('Cast requires 2d or hybrid')
  if(s.background)requests.set(JSON.stringify([s.background,s.config?.seed??doc.config?.seed??42]),{prompt:s.background,orientation:'landscape',seed:s.config?.seed??doc.config?.seed??42})
  const config=configFor(doc,s,studioModes)
  const continuity=resolveContinuity(s,scenes.at(-1),config);s=continuity.scene
  scenes.push({weather:'clear',lighting:'day',camera:'push',flood:0,...s,lines,actors,mode,environment,backgroundSeed:s.config?.seed??doc.config?.seed??42,config,...validateHorrorScene(doc,s,mode),...validateStylizedScene(doc,s,mode,environment),...(continuity.report?{continuityAsset:continuity.report}:{})})
 }
 return {meta:doc.meta,cast:[...cast.keys()],requests:[...requests.values()],scenes}
}
