// Explicit 2.5D: pure planning math, no WebGL, so story validation, tests and the
// browser renderer share one definition. Not a fake label on 2D or full 3D output.
const finite=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max
export const LAYERED_MOVES=Object.freeze(['still','pan-left','pan-right','push','pull','drift'])
// Static plates cannot honestly show set-owned animation (river surface, crown,
// chained stone, door shadow). Those shots stay 3D instead of silently freezing.
export const LAYERED_SHOTS=Object.freeze({
 'devgarh-house':['dinner','door','warning','reaction','close-door','child'],
 'devgarh-village':['village','village-lamps'],
 'raktvan-forest':['forest'],'raktvan-trail':['trail'],'devgarh-riverside':['river-path']
})
export const OVERSCAN=1.18
export function validateLayered(value,st){
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>!['move','strength','framing'].includes(k)))throw Error('2.5D requires a layered object: move, strength, framing')
 const move=value.move??'drift',strength=value.strength??.6,framing=value.framing??(st.cast?.length?'cast':'set')
 if(!LAYERED_MOVES.includes(move)||!finite(strength,.1,1)||!['cast','set'].includes(framing)||framing==='cast'&&!st.cast?.length)throw Error('Invalid 2.5D move, strength (0.1–1) or framing (cast/set)')
 if(!LAYERED_SHOTS[st.set]?.includes(st.camera))throw Error('This set/camera has animated geometry and needs 3d, not 2.5d: '+st.set+'/'+st.camera)
 if(st.shadow)throw Error('Animated silhouette requires 3d, not 2.5d')
 if(st.director)throw Error('Cinematic director tracks a true 3D camera; use layered.move in 2.5d')
 return {move,strength,framing}
}
// Camera-space depth ranges. Each plate is rendered complete behind nearer ones,
// so parallax never uncovers an unpainted hole. Farther plates start slightly
// nearer (overlap) to hide the ground seam while a push scales them differently.
export function depthSlices(nearCast,farCast,cameraNear=.1,cameraFar=65){
 if(!(nearCast>cameraNear&&farCast>=nearCast&&cameraFar>farCast))throw Error('Cast is outside the 2.5D camera range')
 const a=Math.max(cameraNear*1.5,nearCast-Math.min(.55,nearCast*.2)),b=Math.min(cameraFar*.8,farCast+1.6),c=Math.min(cameraFar*.9,farCast+6),o=.88
 const focus=(nearCast+farCast)/2
 return [
  {id:'far',near:Math.max(b*1.01,c*o),far:cameraFar,depth:Math.max(c*2.2,focus+1),background:true},
  {id:'middle',near:Math.max(a*1.01,b*o),far:c,depth:(b+c)/2},
  {id:'stage',near:Math.max(cameraNear,a*o),far:b,depth:focus},
  {id:'front',near:cameraNear,far:a,depth:Math.max(cameraNear*2,Math.min(a,focus*.72))}
 ]
}
// Fixed camera distance that keeps every authored mark (including a walk's end)
// inside any output ratio, leaving headroom for the full dolly.
// Points are [right, up, toward-camera] relative to the look target.
export function fitDistance(points,fovDegrees,aspect,strength){
 const tanV=Math.tan(fovDegrees*Math.PI/360),margin=.92*(1-.12*strength)
 return points.reduce((d,[x,y,z])=>Math.max(d,z+Math.abs(x)/(tanV*aspect*margin),z+Math.abs(y)/(tanV*margin)),3.2)
}
const smooth=p=>{p=Math.max(0,Math.min(1,p));return p*p*(3-2*p)}
// Planar projection of a slow lateral/dolly move about the cast plane. Returned
// x is a fraction of output width; the cast plane never slides out of its marks.
export function layerTransform({move,strength},p,depth,focus){
 const q=smooth(p),lateral=move==='pan-left'?1-2*q:move==='pan-right'?2*q-1:move==='drift'?.7*(2*q-1):0
 const dolly=(move==='push'?q:move==='pull'?1-q:move==='drift'?.4*q:0)*.12*strength*focus
 return {x:-lateral*.045*strength*(focus/depth-1),scale:depth/(depth-dolly)}
}
// True when a full-canvas overscanned plate still covers every output edge.
export function covers({x,scale}){return OVERSCAN*scale/2-Math.abs(x)>=.5}
