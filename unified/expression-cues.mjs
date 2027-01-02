// Authored, bounded facial/body cues driven by actual speech line intervals.
import registry from '../asset-library/registry.json' with {type:'json'}
import {ease} from './stylized-motion.mjs'
export function validateExpressions(st,cast,lineCount){
 const cues=st.expressions
 if(cues===undefined)return
 if(st.motionProfile!=='contact-v3'||!Array.isArray(cues)||cues.length>18)throw Error('Invalid expression cue profile')
 const used=new Set()
 for(const c of cues){
  const a=cast.find(x=>x.id===c?.actor),d=registry.models[a?.model]
  const key=c?.actor+':'+c?.line
  if(!c||Object.keys(c).some(k=>!['actor','line','type','strength'].includes(k))||!d||d.rigVersion!==3||
   !['fear','alert','snarl'].includes(c.type)||c.type==='snarl'&&d.rigKind!=='creature-v1'||
   !Number.isInteger(c.line)||c.line<0||c.line>=lineCount||!Number.isFinite(c.strength)||c.strength<=0||c.strength>1||used.has(key))
    throw Error('Invalid expression cue')
  used.add(key)
 }
 for(const a of cast)if(a.action==='loom'&&!cues.some(c=>c.actor===a.id&&c.type==='snarl'))throw Error('Loom requires timed snarl cue')
}
export function expressionAt(s,actor,t){
 const cue=s.stylized.expressions?.find(c=>{
  const l=s.lines[c.line]
  return c.actor===actor.id&&Number.isFinite(l?.start)&&Number.isFinite(l?.end)&&t>=l.start&&t<l.end
 })
 if(!cue)return null
 const {start,end}=s.lines[cue.line],fade=Math.min(.28,(end-start)/2)
 return {...cue,weight:cue.strength*ease((t-start)/fade)*ease((end-t)/fade)}
}
export function applyExpression(pose,cue){
 if(!cue)return pose
 const w=cue.weight
 return {...pose,expression:cue,concern:Math.max(pose.concern??0,cue.type==='snarl'?0:w),
  headPitch:Math.max(-.32,Math.min(.32,(pose.headPitch??0)+(cue.type==='fear'?-.12:cue.type==='alert'?.08:-.05)*w)),
  // Lip-sync has priority; brow expression can remain active while speaking.
  snarl:cue.type==='snarl'?w*(pose.speaking?.32:1):0,loomWeight:cue.type==='snarl'?w:0}
}
