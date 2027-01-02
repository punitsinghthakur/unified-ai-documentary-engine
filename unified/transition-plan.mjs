// Non-overlapping picture-only transitions based on the measured speech clock.
export function validateTransition(value){
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>!['kind','maxSeconds'].includes(k))||!['auto','cut','dip'].includes(value.kind))throw Error('Invalid editorial transition')
 const maxSeconds=value.maxSeconds??.6
 if(typeof maxSeconds!=='number'||!Number.isFinite(maxSeconds)||maxSeconds<.25||maxSeconds>1)throw Error('Invalid transition maxSeconds (.25–1)')
 return {kind:value.kind,maxSeconds}
}
function classify(prev,next){
 if(prev.environment!==next.environment||prev.location!==next.location||prev.lighting!==next.lighting||prev.stylized?.set!==next.stylized?.set)return 'location-or-lighting-change'
 if(next.continuityAsset?.entrants?.length||next.stylized?.director?.intent==='reveal')return 'suspense-reveal'
 return 'continuous-action'
}
export function planTransitions(doc,fps,frames){
 const result=[];let cursor=0
 if(![12,24,30].includes(fps)||!Number.isInteger(frames)||!Array.isArray(doc.scenes)||!doc.scenes.length)throw Error('Invalid transition timeline')
 for(const [index,s] of doc.scenes.entries()){
  if(!Number.isInteger(s.frames)||s.frames<1||!Number.isFinite(s.startSeconds)||Math.abs(s.startSeconds*fps-cursor)>1e-5)throw Error('Invalid transition scene clock')
  if(Object.hasOwn(s,'editorialTransition')){
   if(index===0)throw Error('Incoming transition needs a previous scene')
   const option=validateTransition(s.editorialTransition),prev=doc.scenes[index-1],reason=classify(prev,s)
   const r={index,boundaryFrame:cursor,requested:option.kind,kind:'cut',reason:option.kind==='cut'?'authored-cut':reason}
   if(option.kind==='dip'||(option.kind==='auto'&&reason!=='continuous-action')){
    // All lines must have valid real speech timings. Reserve one complete
    // guard frame between any transition and actual dialogue on either side.
    for(const shot of [prev,s]){
     if(!Array.isArray(shot.lines)||!shot.lines.length||shot.lines.some((l,i,a)=>!Number.isFinite(l.start)||!Number.isFinite(l.end)||l.start<0||l.end<=l.start||l.end>shot.frames/fps+1e-6||i>0&&l.start<a[i-1].end-1e-6))throw Error('Transition requires valid measured dialogue times')
    }
    const incoming=Math.min(Math.floor(s.lines[0].start*fps+1e-7)-1,Math.round(option.maxSeconds*fps/2))
    const outgoing=Math.min(prev.frames-Math.ceil(prev.lines.at(-1).end*fps-1e-7)-1,Math.floor(option.maxSeconds*fps)-incoming)
    if(incoming>=1&&outgoing>=2&&incoming+outgoing>=3){
     Object.assign(r,{kind:'dip',startFrame:cursor-outgoing,endFrame:cursor+incoming,depth:.09})
    }else r.reason='insufficient-speech-free-frames'
   }
   result.push(r)
  }
  cursor+=s.frames
 }
 if(cursor!==frames)throw Error('Transition source frame count mismatch')
 // Prevent overlapping effects in unusually short successive scenes.
 const dips=result.filter(x=>x.kind==='dip')
 for(let i=1;i<dips.length;i++)if(dips[i].startFrame<dips[i-1].endFrame)throw Error('Overlapping transition windows')
 return result
}
// A bounded luma dip, not an overlapping cross-dissolve. No source frames removed,
// speech timing and all baked graphics preserved, slight darkening includes watermark.
export function transitionFilters(transitions,fps){
 return transitions.filter(t=>t.kind==='dip').map(t=>{
  const a=t.startFrame/fps,b=t.boundaryFrame/fps,c=t.endFrame/fps
  const weight="if(lt(t,"+b+"),(t-"+a+")/("+b+"-"+a+"),("+c+"-t)/("+c+"-"+b+"))"
  return "eq=brightness='-"+t.depth+"*max(0,min(1,"+weight+"))':eval=frame:enable='gte(t,"+a+")*lt(t,"+c+")'"
 })
}
