import * as T from 'three'
import {installRenderBudget} from './render-budget.mjs'
import {installIbl} from './ibl-v4.mjs'
import {loadStylizedModels} from './stylized-model.mjs'
import {buildStylizedWorld} from './stylized-world.mjs'
import {drawWatermark} from './watermark.mjs'
import {wrapLines} from './portrait.mjs'

// Shared by true 3D and 2.5D: captions, shadow fade, watermark and JPEG output.
export function stylizedOverlay(output,c,{s,w,h,t,p,line}){
  if(s.config.subtitles&&line){
   const size=w*(h>w?.043:h===w?.038:.032),maxWidth=w*.80
   c.save();c.font='600 '+size+'px "Noto Sans Devanagari", sans-serif'
   c.textAlign='center';c.textBaseline='middle'
   const rows=wrapLines(line.text,maxWidth,v=>c.measureText(v).width)
   const step=size*1.35,y=h*.83-(rows.length*step)/2
   c.fillStyle='#101010ce';c.fillRect(w*.08,y-size*.25,w*.84,rows.length*step+size*.5)
   c.fillStyle='#fff';rows.forEach((r,j)=>c.fillText(r,w/2,y+(j+.5)*step,maxWidth));c.restore()
  }
  if(s.stylized.camera==='shadow'&&p>.93){
   c.save();c.globalAlpha=Math.min(1,(p-.93)/.07);c.fillStyle='#080a0c';c.fillRect(0,0,w,h);c.restore()
  }
  drawWatermark(output,s.config.watermark,(s.startSeconds??0)+t)
  return output.toDataURL('image/jpeg',.935).split(',')[1]
}
export async function makeStylizedFrame({s,w,h,fps,models}){
 const output=document.createElement('canvas');output.width=w;output.height=h
 const c=output.getContext('2d')
 const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
 renderer.setSize(w,h,false);renderer.shadowMap.enabled=s.config.environment.shadows
 renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputColorSpace=T.SRGBColorSpace
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.22
 const budget=s.stylized.artRevision==='v5d'?installRenderBudget(renderer):null
 const world=buildStylizedWorld(s,w/h,await loadStylizedModels(models))
 const ibl=world.atmosphereStats?.features.includes('ibl')?installIbl(renderer,world.scene,s.lighting==='day',world.atmosphereStats.iblScope??'full'):null
 if(ibl)world.atmosphereStats.ibl=ibl.stats
 const frame=i=>{
  const t=i/fps,p=i/Math.max(1,s.frames-1),line=s.lines.find(l=>l.start<=t&&t<l.end)
  world.update(t,p,line,s.envelope?.[i]??0,s.familyVisemes?.[i])
  renderer.render(world.scene,world.camera)
  if(!renderer.info.render.calls)throw Error('Stylized 3D scene rendered no meshes')
  c.drawImage(renderer.domElement,0,0,w,h)
  return stylizedOverlay(output,c,{s,w,h,t,p,line})
 }
 frame.stats=()=>({render:{...renderer.info.render},memory:{...renderer.info.memory},kit:world.graphicsStats??null,atmosphere:world.atmosphereStats??null,director:world.directorStats??null,expressions:world.expressionStats??null,budget,
  backend:(()=>{const gl=renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info');return debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)})()})
 frame.dispose=()=>{ibl?.dispose();world.dispose();renderer.dispose()}
 return frame
}
