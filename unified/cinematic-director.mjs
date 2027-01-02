// Opt-in rule-driven director. All decisions sample logical time and current
// actor roots, never history/previous frame, so workers and seek stay deterministic.
import * as T from 'three'
import registry from '../asset-library/registry.json' with {type:'json'}
import {cameraShots,ease} from './stylized-motion.mjs'
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))
const recognizedSpeaker=(cast,line)=>cast.find(a=>(a.look?.name??registry.characters[a.id]?.name)===line?.speaker)
export function resolveDirector(st,lines=[]){
 const d=st.director
 if(d===undefined)return null
 if(!d||typeof d!=='object'||Array.isArray(d)||Object.keys(d).some(k=>!['preset','intent','reveal','closeups'].includes(k)))throw Error('Invalid director configuration')
 const r=typeof d.preset==='string'&&Object.hasOwn(registry.directorPresets??{},d.preset)?registry.directorPresets[d.preset]:null
 if(!r?.sets.includes(st.set)||!r.environmentKits.includes(st.environmentKit))throw Error('Director requires a compatible registered environment')
 const intent=d.intent??'auto',cast=st.cast
 if(!r.intents.includes(intent))throw Error('Invalid director intent')
 const reveal=d.reveal
 if(reveal!==undefined&&(!reveal||Array.isArray(reveal)||Object.keys(reveal).some(k=>!['target','line','seconds'].includes(k))||
    !r.revealTargets.includes(reveal.target)||!Number.isInteger(reveal.line)||reveal.line<0||reveal.line>=lines.length||
    typeof reveal.seconds!=='number'||!Number.isFinite(reveal.seconds)||reveal.seconds<.3||reveal.seconds>2))throw Error('Invalid director reveal cue')
 const shot=intent!=='auto'?intent:reveal?'reveal':lines.some(l=>recognizedSpeaker(cast,l))?'dialogue':
  cast.some(a=>a.action==='walk')?'follow':!cast.length||st.camera==='riverside-wide'?'establish':
  cast.some(a=>['fear','look','listen'].includes(a.action))?'reaction':'establish'
 if((shot==='reveal')!==!!reveal)throw Error('Reveal shot requires a timed reveal cue')
 if(shot!=='establish'&&!cast.length)throw Error('Director tracking requires cast')
 if(shot==='follow'&&!cast.some(a=>a.action==='walk'))throw Error('Follow shot requires walking cast')
 if(shot==='dialogue'&&!lines.some(l=>recognizedSpeaker(cast,l)))throw Error('Dialogue shot requires a speaking cast member')
 let closeups
 if(shot==='closeup'){
  const requested=d.closeups==='speakers'?lines.flatMap((line,i)=>{
   const a=recognizedSpeaker(cast,line)
   return a?[{line:i,actor:a.id}]:[]
  }):d.closeups
  if(!Array.isArray(requested)||!requested.length||requested.length>16)throw Error('Close-up requires timed registered subjects')
  closeups=requested.map((cue,i)=>{
   const a=cast.find(a=>a.id===cue?.actor)
   const model=registry.models[a?.model]
   if(!cue||Object.keys(cue).some(k=>!['line','actor'].includes(k))||!Number.isInteger(cue.line)||cue.line<0||cue.line>=lines.length||
      (i>0&&cue.line<=requested[i-1].line)||!a||model?.rigVersion!==3||a.action==='walk'||a.action==='sit'||
      Math.abs(((a.facing??0)+540)%360-180)>65)throw Error('Close-up requires ordered cues and standing front-facing registered subjects')
   return {line:cue.line,actor:cue.actor}
  })
 }else if(d.closeups!==undefined)throw Error('Close-up cues require closeup intent')
 return {id:d.preset,revision:r.revision,source:r.source,license:r.license,intent,shot,...(reveal?{reveal:{...reveal}}:{}),...(closeups?{closeups}:{})}
}
const v=xyz=>new T.Vector3(...xyz)
const fixed=(shot,p)=>({position:v(shot.from).addScaledVector(v(shot.move),ease(p)),target:v(shot.to)})
// Conservative authored proxy around the cast (not a costly per-frame skinned
// mesh bound). Full-body for follow/reaction; upper body for dialogue.
function proxy(cast,upper){
 const points=[],anchors=[]
 for(const {a,model} of cast){
  const root=model.root.position,h=a.look.heightScale
  const bounds=a.look.cameraProxy
  const low=root.y+(upper?.84*h:0),high=root.y+(bounds?.height??2.15)*h,rad=(bounds?.radius??.43)*h,depth=(bounds?.depth??.32)*h
  anchors.push({id:a.id,name:a.look.name,center:new T.Vector3(root.x,(low+high)/2,root.z)})
  for(const x of [-rad,rad])for(const y of [low,high])for(const z of [-depth,depth])points.push(new T.Vector3(root.x+x,y,root.z+z))
 }
 return {points,anchors}
}
function tracked(camera,cast,shot,t,p,lines){
 const dialogue=shot==='dialogue', {points,anchors}=proxy(cast,dialogue)
 const box=new T.Box3().setFromPoints(points),target=box.getCenter(new T.Vector3())
 let focus=null,weight=0
 if(dialogue){
  const active=lines.find(l=>Number.isFinite(l.start)&&l.start<=t&&t<l.end)
  focus=anchors.find(a=>a.name===active?.speaker)??null
  if(focus){
   // Eased speaker bias: no jump at a line boundary, listening cast remains in frame.
   weight=.55*ease((t-active.start)/.30)*ease((active.end-t)/.30)
   target.lerp(focus.center,weight)
  }
 }
 // Safe front corridor orientation. A slight changing angle gives a parallax
 // move while remaining on the same side of the conversation axis.
 const creature=cast.some(({a})=>a.look.requiresModel&&a.look.cameraProxy)
 const dir=new T.Vector3(shot==='follow'?.18-.10*ease(p):.12+.10*ease(p),dialogue?.10:.16,1).normalize()
 const tanV=Math.tan(T.MathUtils.degToRad(camera.fov/2)),tanH=tanV*camera.aspect
 const margin=dialogue?.82:.80
 function fit(){
  const right=new T.Vector3(0,1,0).cross(dir).normalize(),up=dir.clone().cross(right).normalize()
  let distance=dialogue?2.65:3.4
  for(const point of points){
   const q=point.clone().sub(target),depth=q.dot(dir)
   distance=Math.max(distance,depth+Math.abs(q.dot(right))/(tanH*margin),depth+Math.abs(q.dot(up))/(tanV*margin))
  }
  return distance+.12
 }
 let distance=fit()
 // The larger guardian proxy pushes a portrait camera farther back. Keep it
 // in the existing riverside foreground clearing (center x=-.8), not in a
 // tree crown near the edge. This is a set-specific corridor, not general
 // obstacle collision detection. Other existing cast retain original math.
 if(creature)for(let i=0;i<4;i++){
  dir.set((-.8-target.x)/Math.max(1,distance),dialogue?.10:.16,1).normalize()
  distance=fit()
 }
 return {position:target.clone().addScaledVector(dir,distance),target,points,focus:focus?.id??null,focusWeight:weight}
}
// Shot/reverse-shot cut at actual line start. Before the first line or during
// a pause, hold the first/last subject rather than flashing the group shot.
// Track the actual posed Head bone, not static actor entry coordinates.
function closeup(camera,cast,plan,lines,t){
 if(plan.closeups.some(c=>!Number.isFinite(lines[c.line]?.start)))throw Error('Close-up requires actual line timing')
 const cue=plan.closeups.findLast(c=>lines[c.line].start<=t)??plan.closeups[0]
 const {a,model}=cast.find(x=>x.a.id===cue.actor)
 const head=model.joint?.('Head')
 if(!head)throw Error('Close-up subject has no registered head joint')
 const h=a.look.heightScale,creature=!!model.creatureRig
 // A conservative shoulder/head/crown envelope relative to the posed neck.
 // Include the complete original guardian crown, not only eyes and chin.
 const radius=(creature?.33:.24)*h,depth=(creature?.25:.20)*h
 const min=(creature?-.13:-.13)*h,max=(creature?.84:.53)*h
 const target=head.clone().add(new T.Vector3(0,(min+max)/2,0)),points=[]
 for(const x of [-radius,radius])for(const y of [min,max])for(const z of [-depth,depth])points.push(head.clone().add(new T.Vector3(x,y,z)))
 const yaw=clamp(model.root.rotation.y+clamp(model.headYaw??0,-.25,.25),-.99,.99)
 const dir=new T.Vector3(Math.sin(yaw),.035,Math.cos(yaw)).normalize()
 const right=new T.Vector3(0,1,0).cross(dir).normalize(),up=dir.clone().cross(right).normalize()
 const tanV=Math.tan(T.MathUtils.degToRad(camera.fov/2)),tanH=tanV*camera.aspect,margin=.82
 let distance=.72*h
 for(const point of points){
  const q=point.clone().sub(target),z=q.dot(dir)
  distance=Math.max(distance,z+Math.abs(q.dot(right))/(tanH*margin),z+Math.abs(q.dot(up))/(tanV*margin))
 }
 const position=target.clone().addScaledVector(dir,distance+.07)
 if(Math.abs(position.x)>3.25||Math.abs(position.z)>4)throw Error('Close-up camera outside authored riverside clearing')
 return {position,target,points,focus:a.id,focusWeight:1,closeupLine:cue.line}
}
export function createDirector(s,camera,cast){
 const plan=resolveDirector(s.stylized,s.lines)
 if(!plan)return null
 const stats={...plan,focus:null,revealProgress:0,framesSampled:0,trackedFrames:0,focusedFrames:0,focusActors:[],maxTrackedNdc:0,maxCurrentNdc:null}
 function update(t,p){
  const shot=plan.shot
  let result,revealProgress=0
  if(shot==='closeup')result=closeup(camera,cast,plan,s.lines,t)
  else if(shot==='establish')result=fixed(cameraShots[s.stylized.camera],p)
  else if(shot==='reveal'){
   const cue=s.lines[plan.reveal.line]
   // This curve is driven by the final narrated line end, not storyboard guesses.
   if(!Number.isFinite(cue?.end))throw Error('Director reveal requires actual line timing')
   const from=tracked(camera,cast,'reaction',t,p,s.lines),to=fixed(cameraShots['shrine-bank'],p)
   revealProgress=ease((t-cue.end)/plan.reveal.seconds)
   result={position:from.position.clone().lerp(to.position,revealProgress),
    target:from.target.clone().lerp(to.target,revealProgress),points:revealProgress===0?from.points:null,focus:null,focusWeight:0}
  }else result=tracked(camera,cast,shot,t,p,s.lines)
  camera.position.copy(result.position);camera.lookAt(result.target);camera.updateMatrixWorld(true)
  stats.focus=result.focus??null;stats.focusWeight=result.focusWeight??0;stats.revealProgress=revealProgress
  if(stats.focusWeight>0){stats.focusedFrames++;if(!stats.focusActors.includes(stats.focus))stats.focusActors.push(stats.focus)}
  if(shot==='closeup')stats.closeupLine=result.closeupLine
  stats.position=camera.position.toArray();stats.target=result.target.toArray()
  stats.maxCurrentNdc=null
  if(result.points){
   const ndc=result.points.map(q=>q.clone().project(camera))
   if(ndc.some(q=>!Number.isFinite(q.x+q.y+q.z)||q.z< -1||q.z>1))throw Error('Director actor proxy outside depth range')
   stats.maxCurrentNdc=Math.max(...ndc.flatMap(q=>[Math.abs(q.x),Math.abs(q.y)]))
   stats.trackedFrames++
   stats.maxTrackedNdc=Math.max(stats.maxTrackedNdc,stats.maxCurrentNdc)
  }
  stats.framesSampled++
 }
 return {plan,stats,update}
}
