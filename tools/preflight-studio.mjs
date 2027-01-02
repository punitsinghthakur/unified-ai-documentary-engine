// Fail invalid workflow choices in seconds, before Blender, models, speech or rendering.
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
import {parse} from '../unified/story.mjs'
import {productionOptions,applyProductionOptions} from '../unified/studio-options.mjs'
import {applyNarratorOverride} from '../unified/voice-profile.mjs'
import {renderFormat} from '../unified/portrait.mjs'
import {watermarkOverride} from '../unified/watermark.mjs'
const VOICES=/^(?:mithi:[a-z0-9_-]+|kokoro:[a-z0-9_-]+|chatterbox:(?:documentary|neutral|suspense))$/
export function preflight(env=process.env){
 const story=env.STORY??'',quality=env.QUALITY||'both',ratio=env.RATIO||'9:16'
 if(!/^(inbox|examples|stories)\/[a-zA-Z0-9_-]+\.json$/.test(story)||!fs.existsSync(story)||fs.lstatSync(story).isSymbolicLink())throw Error('STORY must be an existing authored JSON under inbox, examples or stories')
 if(!['both','preview','full'].includes(quality))throw Error('QUALITY must be both, preview or full')
 const formats=(quality==='both'?['preview','full']:[quality]).map(q=>renderFormat(q,ratio))
 const options=productionOptions({...env,STUDIO_FPS:env.REQUESTED_FPS&&env.REQUESTED_FPS!=='preset'?env.REQUESTED_FPS:env.STUDIO_FPS},ratio)
 if(!['auto','1','2'].includes(env.RENDER_WORKER_MODE||'auto'))throw Error('Render workers must be auto, 1 or 2')
 if(!['auto','off','native'].includes(env.STUDIO_EDITORIAL||'auto'))throw Error('Invalid STUDIO_EDITORIAL')
 if(!['original','floating','fixed','off'].includes(env.WATERMARK_MODE||'original'))throw Error('Invalid WATERMARK_MODE')
 const raw=fs.readFileSync(story,'utf8').replace(/^\uFEFF/,'')
 const report={story,ratio,quality,sizes:formats.map(f=>options.resolution==='preset'?f.w+'x'+f.h:options.resolution),options}
 // Cartoon-rig stories are expanded by Python later and keep that validator.
 if(JSON.parse(raw).scenes?.some(s=>s.background?.startsWith('bg_')&&s.speech))return {...report,scenes:'validated by cartoon rig planner'}
 const doc=applyProductionOptions(parse(raw),options)
 applyNarratorOverride(doc,env.VOICE_OVERRIDE||'original')
 for(const s of doc.scenes){
  watermarkOverride(s.config.watermark,{mode:env.WATERMARK_MODE||'original',name:env.WATERMARK_NAME||''})
  for(const l of s.lines)if(!VOICES.test(l.voice))throw Error('Voice is not installed in the V2 workflow: '+l.voice)
 }
 return {...report,scenes:doc.scenes.length,modes:[...new Set(doc.scenes.map(s=>s.mode))],voices:[...new Set(doc.scenes.flatMap(s=>s.lines.map(l=>l.voice)))]}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{console.log('studioPreflight',JSON.stringify(preflight()))}catch(e){console.error('Preflight failed: '+e.message);process.exitCode=1}
}
