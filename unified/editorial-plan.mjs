// Optional editorial metadata: does not change speech, scene duration or geometry.
const own=(o,k)=>Object.hasOwn(o,k)
function text(value,name,max){
 if(typeof value!=='string'||!value.trim()||Array.from(value).length>max||/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u.test(value))throw Error('Invalid editorial '+name)
 return value.trim()
}
export const EDITORIAL_VERSION='chapter-card-v1'
export function validateEditorial(value){
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>!['type','title','detail','seconds'].includes(k)))throw Error('Invalid editorial object')
 if(value.type!=='chapter')throw Error('Unsupported editorial type')
 if(!Number.isInteger(value.seconds)||value.seconds<2||value.seconds>4)throw Error('Editorial seconds must be an integer 2–4')
 const result={type:'chapter',title:text(value.title,'title',64),seconds:value.seconds}
 if(own(value,'detail'))result.detail=text(value.detail,'detail',64)
 return result
}
export function editorialSceneInput(scene){
 if(!own(scene,'editorial')&&!own(scene,'editorialTransition')&&!own(scene,'audioDirection')&&!own(scene,'audioDirectionPlan'))return scene
 const {editorial,editorialTransition,audioDirection,audioDirectionPlan,...graphics}=scene
 return graphics
}
export function planEditorial(doc,fps,frames){
 if(![12,24,30].includes(fps)||!Number.isInteger(frames)||frames<1||!Array.isArray(doc.scenes)||!doc.scenes.length)throw Error('Invalid rendered editorial timeline')
 const cards=[];let cursor=0
 for(const [index,scene] of doc.scenes.entries()){
  if(!Number.isInteger(scene.frames)||scene.frames<1||!Number.isFinite(scene.startSeconds)||Math.abs(scene.startSeconds*fps-cursor)>1e-5)throw Error('Editorial plan does not match rendered scene timeline')
  if(own(scene,'editorial')){
   const card=validateEditorial(scene.editorial),durationFrames=card.seconds*fps
   if(durationFrames>scene.frames)throw Error('Editorial card exceeds rendered scene duration')
   cards.push({...card,index,startFrame:cursor,frames:durationFrames})
  }
  cursor+=scene.frames
 }
 if(cursor!==frames)throw Error('Editorial plan does not match source frame count')
 if(cards.length>8)throw Error('Editorial CPU budget: maximum eight chapter cards per episode')
 return cards
}
