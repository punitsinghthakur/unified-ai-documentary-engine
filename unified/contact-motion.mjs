// Optional deterministic contact gait; prior visual versions remain unchanged.
import {ease} from './stylized-motion.mjs'
import {familyMotion} from './family-motion.mjs'
const clamp=x=>Math.max(0,Math.min(1,x))
const angleDelta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
const lerp=(a,b,u)=>a+(b-a)*u
const offset=(center,yaw,lateral)=>[center[0]+Math.cos(yaw)*lateral,center[1]-Math.sin(yaw)*lateral]
const sides=['L','R']

// The stance anchor is constant in world space throughout each stance interval.
// Root position may ease; step timing follows travelled distance, not wall clock.
export function gaitTargets(actor,travel,turn=0){
 const [x,z]=actor.position,[tx,tz]=actor.to,dist=Math.hypot(tx-x,tz-z)
 if(dist<1e-5)return null
 const scale=actor.look.heightScale, yaw=Math.atan2(tx-x,tz-z)
 const finalYaw=(actor.facing??0)*Math.PI/180
 const delta=angleDelta(yaw,finalYaw),steps=Math.max(2,Math.ceil(dist/(.27*scale)))
 const lateral=.125*scale
 const position=(distance,side,heading=yaw)=>offset([x+(tx-x)*distance/dist,z+(tz-z)*distance/dist],heading,side==='L'?lateral:-lateral)
 if(travel>=1){
  // Pivot in four alternating foot placements instead of rotating planted feet.
  // Each side follows a half-turn arc before the next side steps; no temporal state.
  const q=clamp(turn)*4,phase=Math.min(3,Math.floor(q)),fraction=turn>=1?1:q-phase
  const state={}
  for(const side of sides){
   let angle=yaw
   for(let i=0;i<phase;i++)if(sides[i%2]===side)angle=yaw+delta*(i<2?.5:1)
   const swinging=side===sides[phase%2]&&turn>0&&turn<1
   const target=yaw+delta*(phase<2?.5:1)
   if(turn>=1)angle=yaw+delta
   else if(swinging)angle=lerp(angle,target,ease(fraction))
   const [px,pz]=position(dist,side,angle)
   state[side]={x:px,z:pz,lift:swinging ? .07*scale*Math.sin(Math.PI*fraction):0,
    yaw:angle,planted:!swinging}
  }
  return state
 }
 const q=clamp(travel)*steps,i=Math.min(steps-1,Math.floor(q)),f=q-i
 const anchor={L:0,R:0}
 const landing=k=>k>=steps-2?dist:Math.min(dist,dist*(k+1.5)/steps)
 for(let k=0;k<i;k++)anchor[sides[k%2]]=landing(k)
 const result={}
 for(const side of sides){
  const swinging=side===sides[i%2]&&f>1e-8
  const d=swinging?lerp(anchor[side],landing(i),ease(f)):anchor[side]
  const [px,pz]=position(d,side)
  result[side]={x:px,z:pz,lift:swinging ? .105*scale*Math.sin(Math.PI*f):0,yaw,planted:!swinging}
 }
 return result
}

export function contactMotion(actor,t,p,line,volume,scene,viseme){
 const base=familyMotion(actor,t,p,line,volume,scene)
 const walking=actor.action==='walk'&&Math.hypot((actor.to?.[0]??0)-actor.position[0],(actor.to?.[1]??0)-actor.position[1])>1e-5
 const duration=scene.renderDuration??(t>0&&p>0?t/p:undefined)
 const first=scene.lines?.find(l=>l.speaker===actor.look.name&&Number.isFinite(l.start))
 const end=walking&&first&&duration?Math.max(.15,Math.min(.82,(first.start-.13)/duration)):.82
 const walk=walking?clamp(p/end):0,travel=ease(walk)
 const turn=walking?ease((p-end)/Math.max(.04,Math.min(.15,1-end))):0
 const targets=walking?gaitTargets(actor,travel,turn):null
 const x=walking?lerp(actor.position[0],actor.to[0],travel):base.x
 const z=walking?lerp(actor.position[1],actor.to[1],travel):base.z
 const pathYaw=walking?Math.atan2(actor.to[0]-actor.position[0],actor.to[1]-actor.position[1]):base.yaw
 const yaw=walking?pathYaw+angleDelta(pathYaw,(actor.facing??0)*Math.PI/180)*turn:base.yaw
 // Lower pelvis only as much as the longest current leg reach requires, plus
 // a small bend margin. Avoid the old fixed lowering's excessively crouched gait.
 let gaitLower=0
 if(targets){
  const scale=actor.look.heightScale,legLength=.795*scale
  const needed=sides.map(side=>{
   const [hx,hz]=offset([x,z],yaw,(side==='L'?.125:-.125)*scale)
   const h=Math.hypot(targets[side].x-hx,targets[side].z-hz)
   return legLength-Math.sqrt(Math.max(0,legLength*legLength-h*h))-targets[side].lift
  })
  const margin=.012*Math.max(ease(walk/.12)*ease((1-walk)/.12),Math.sin(Math.PI*turn))
  gaitLower=Math.min(.15,Math.max(0,...needed)/scale+margin)
 }
 const cast=scene.stylized?.cast??[]
 const target=cast.find(a=>a.look.name===line?.speaker&&a.id!==actor.id)??cast.find(a=>a.id===actor.focus)
 let gaze=base.headYaw,pitch=base.headPitch??0
 if(target&&(!walking||walk>=1)){
  gaze=Math.max(-.72,Math.min(.72,angleDelta(yaw,Math.atan2(target.position[0]-x,target.position[1]-z))))
  pitch=Math.max(-.24,Math.min(.24,(actor.look.heightScale-target.look.heightScale)*.37))
 }
 // Speaker's subtle nod and listener response; silence does not drive a talking pose.
 const age=base.speechAge??0
 const lineAge=Number.isFinite(line?.start)?Math.max(0,t-line.start):0
 pitch+=base.speaking ? .055*Math.sin(age*5)*(base.talkWeight??0):
   (target&&line?.speaker===target.look.name) ? .035*Math.sin(lineAge*2.9)*ease(lineAge/.24):0
 const valid=Array.isArray(viseme)&&viseme.length===2&&viseme.every(Number.isFinite)
 const mouth=base.speaking?(valid?clamp(viseme[0]):base.mouth):0
 const width=base.speaking?(valid?Math.max(-1,Math.min(1,viseme[1])):base.speechWide):0
 return {...base,x,z,y:walking?-gaitLower:base.y,yaw,headYaw:gaze,headPitch:pitch,
  mouth,speechWide:Math.max(0,width),speechRound:Math.max(0,-width),contactTargets:targets,contactProfile:true}
}
