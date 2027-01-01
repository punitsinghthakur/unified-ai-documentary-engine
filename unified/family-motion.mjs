// Deterministic V2-only motion control. Legacy procedural/GLB actors remain unchanged.
import {ease,actorMotion} from './stylized-motion.mjs'
const clamp=x=>Math.max(0,Math.min(1,x))
const angleDelta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))

export function familyMotion(actor,t,p,line,volume,scene){
 const speaking=line?.speaker===actor.look.name
 const base=actorMotion(actor,t,p,speaking,volume)
 const [x,z]=actor.position,[tx,tz]=actor.to??actor.position,dist=Math.hypot(tx-x,tz-z)
 const walking=actor.action==='walk'&&dist>1e-5
 const firstSpeech=scene.lines?.find(l=>l.speaker===actor.look.name&&Number.isFinite(l.start))
 const duration=t>0&&p>0?t/p:undefined
 // Finish a scripted walk before the actor begins their first dialogue where possible.
 const endP=walking&&firstSpeech&&duration?Math.max(.15,Math.min(.82,(firstSpeech.start-.13)/duration)):.82
 const walkProgress=walking?clamp(p/endP):0
 const travel=ease(walkProgress)
 const stride=.80*actor.look.heightScale
 const walkWeight=walking?ease(walkProgress/.13)*ease((1-walkProgress)/.15):0
 const targetFacing=(actor.facing??0)*Math.PI/180
 const pathFacing=walking?Math.atan2(tx-x,tz-z):targetFacing
 const turn=walking?ease((p-endP)/Math.max(.04,Math.min(.15,1-endP))):1
 const yaw=pathFacing+angleDelta(pathFacing,targetFacing)*turn
 const px=x+(tx-x)*travel,pz=z+(tz-z)*travel
 const activeSpeaker=scene.stylized?.cast?.find(a=>a.look?.name===line?.speaker&&a.id!==actor.id)
 let gaze=base.headYaw
 if(activeSpeaker&&actor.action!=='walk'){
  const dx=activeSpeaker.position[0]-px,dz=activeSpeaker.position[1]-pz
  gaze=Math.max(-.65,Math.min(.65,angleDelta(yaw,Math.atan2(dx,dz))))
 }
 // A repeatable blink offset avoids every character blinking at the same instant.
 const offset=Array.from(actor.id).reduce((a,c)=>a+c.charCodeAt(0),0)%13*.137
 const blinkPhase=(t+offset+0.43)%3.6
 const blink=blinkPhase<.19?Math.sin(Math.PI*blinkPhase/.19)**2:0
 const speechAge=speaking&&Number.isFinite(line.start)?Math.max(0,t-line.start):0
 const talkEnvelope=speaking?Math.min(1,speechAge/.16+.15,(Number.isFinite(line.end)?Math.max(0,line.end-t)/.16+.15:1)):0
 return {...base,x:px,z:pz,y:actor.action==='sit'?-.39:Math.abs(Math.sin(travel*dist/stride*2*Math.PI))*.025*walkWeight,
  yaw,walkWeight,walkCycle:travel*dist/stride,headYaw:gaze,blink,concern:['fear','warn'].includes(actor.action)?(.62+.25*talkEnvelope):0,
  speaking,hasOwnDialogue:!!scene.lines?.some(l=>l.speaker===actor.look.name),speechAge,talkWeight:talkEnvelope*(.32+.30*base.mouth),mouth:base.mouth,
  speechWide:speaking?base.mouth*(.30+.35*Math.abs(Math.cos(t*11))):0}
}
