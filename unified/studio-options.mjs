import {resolveGraphics} from './environment-kit.mjs'
import {resolveAtmosphere} from './atmosphere-config.mjs'
import {resolveDirector} from './cinematic-director.mjs'
// Backwards-compatible production switches. Defaults in the existing renderer stay unchanged.
export function productionOptions(env=process.env,ratio='16:9'){
 const choice=(key,choices,fallback)=>{
  const v=env[key]||fallback
  if(!choices.includes(v))throw Error('Invalid '+key+': '+v)
  return v
 }
 const gain=(key,min=0)=>{
  const v=env[key]===undefined||env[key]===''?1:Number(env[key])
  if(!Number.isFinite(v)||v<min||v>1.5)throw Error('Invalid '+key+' ('+min+'–1.5)')
  return v
 }
 const subtitle=choice('STUDIO_SUBTITLES',['original','on','off'],'original')
 const mode=choice('STUDIO_MODE',['original','2d','2.5d','3d','hybrid'],'original')
 const assetBackend=choice('STUDIO_ASSET_BACKEND',['registered','procedural'],'registered')
 const directorMode=choice('STUDIO_DIRECTOR',['original','off'],'original')
 const atmosphereMode=choice('STUDIO_ATMOSPHERE',['original','off'],'original')
 const graphics=choice('STUDIO_GRAPHICS',['original','legacy','fast','balanced','cinematic'],'original')
 const renderer=choice('STUDIO_RENDERER',['auto','threejs','canvas'],'auto')
 const fps=env.STUDIO_FPS?Number(env.STUDIO_FPS):undefined
 if(fps!==undefined&&![12,24,30].includes(fps))throw Error('Invalid STUDIO_FPS (12/24/30)')
 const resolution=env.STUDIO_RESOLUTION||'preset'
 const presets=ratio==='1:1'?['540x540','720x720','1080x1080']:ratio==='9:16'?['540x960','720x1280','1080x1920']:['640x360','1280x720','1920x1080']
 if(resolution!=='preset'&&!presets.includes(resolution))throw Error('Invalid STUDIO_RESOLUTION for ratio')
 const suffix=env.STUDIO_OUTPUT_SUFFIX||''
 if(!/^(?:|-[a-z0-9_-]{1,30})$/.test(suffix))throw Error('Invalid output suffix')
 return {subtitle,mode,renderer,assetBackend,graphics,atmosphereMode,directorMode,fps,resolution,suffix,dialogueGain:gain('STUDIO_DIALOGUE_GAIN',.5),sfxGain:gain('STUDIO_SFX_GAIN')}
}
export function applyProductionOptions(doc,options){
 for(const s of doc.scenes){
  // No fake mode conversion. The authored scene and selected renderer must agree.
  if(options.mode!=='original'&&options.mode!=='hybrid'&&s.mode!==options.mode)
   throw Error('Selected mode conflicts with authored scene: '+s.mode)
  if(options.renderer==='canvas'&&s.mode!=='2d'||options.renderer==='threejs'&&s.mode==='2d')
   throw Error('Selected renderer conflicts with authored scene: '+s.mode)
  if(options.assetBackend==='procedural'){
   if(s.stylized?.expressions?.length||s.stylized?.cast?.some(a=>a.look.requiresModel)||s.stylized?.director?.intent==='closeup'||s.continuityAsset)throw Error('Creature, expression, close-up or continuity scene requires registered model backend')
   for(const a of s.stylized?.cast??[])delete a.model
  }
  if(options.graphics&&options.graphics!=='original'){
   if(!s.stylized){if(options.graphics!=='legacy')throw Error('Graphics profile requires a stylized kit scene')}
   else {resolveGraphics(s.stylized,options.graphics);s.stylized.graphicsProfile=options.graphics}
  }
  if(s.stylized){
   if(options.directorMode==='off')delete s.stylized.director
   const director=resolveDirector(s.stylized,s.lines)
   if(director)s.directorAsset=director
   else delete s.directorAsset
   const graphics=resolveGraphics(s.stylized)
   if(graphics.kit)s.environmentAsset={...graphics.kit,seed:s.config.seed,graphicsProfile:graphics.profile,graphicsSettings:graphics.settings}
   else delete s.environmentAsset
   if(options.atmosphereMode==='off'&&s.stylized.atmosphere)s.stylized.atmosphere={...s.stylized.atmosphere,features:[]}
   const atmosphere=resolveAtmosphere(s.stylized,graphics)
   if(atmosphere)s.atmosphereAsset={...atmosphere,seed:s.config.seed,graphicsProfile:graphics.profile}
   else delete s.atmosphereAsset
  }
  if(options.subtitle!=='original')s.config.subtitles=options.subtitle==='on'
  s.studioAudio={dialogueGain:options.dialogueGain,sfxGain:options.sfxGain}
 }
 return doc
}
