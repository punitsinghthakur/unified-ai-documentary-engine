import {applyMixHeadroom} from './mix-headroom.mjs'
import {measureEncoded} from './perceived-loudness.mjs'
import {editorialSceneInput} from './editorial-plan.mjs'
import {productionOptions,applyProductionOptions} from './studio-options.mjs'
import {readRegisteredModels} from './model-assets.mjs'
import {horrorImage} from './horror-assets.mjs'
import {borders,approvedPlate,archivePhoto} from './history.mjs'
import fs from 'node:fs'
import path from 'node:path'
import {chromium} from 'playwright-core'
import {buildSync} from 'esbuild'
import {renderSceneClip} from './scene-clip.mjs'
import {workerCount,runSceneQueue,monitorRss} from './scene-workers.mjs'
import {parse,hash} from './story.mjs'
import {ff,run,cache,narrate,speechWav} from './audio.mjs'
import {applyManualChatterboxSpeed,applyNarratorOverride,shouldRetimePilot} from './voice-profile.mjs'
import {watermarkOverride} from './watermark.mjs'
import {renderFormat} from './portrait.mjs'

const runStarted=performance.now()
const [file,quality='preview',ratio='16:9']=process.argv.slice(2)
const options=productionOptions(process.env,ratio)
const preset=renderFormat(quality,ratio),portrait=preset.portrait
const [w,h]=options.resolution==='preset'?[preset.w,preset.h]:options.resolution.split('x').map(Number)
const fps=options.fps??preset.fps
const raw=fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'')
const json=!file.endsWith('.txt')
const python=process.env.PYTHON||'python'
const rigged=json&&JSON.parse(raw).scenes?.some(s=>s.background?.startsWith('bg_')&&s.speech)
const doc=rigged?parseRig():parse(raw,json)
applyProductionOptions(doc,options)
applyNarratorOverride(doc,process.env.VOICE_OVERRIDE||'original')
const modelPayloads=doc.scenes.map(s=>{
 const {models,metadata}=readRegisteredModels(s)
 if(Object.keys(metadata).length)s.modelAssets=metadata
 return models
})
const naturalChatterbox=applyManualChatterboxSpeed(doc,process.env.VOICE_OVERRIDE||'original')
for(const s of doc.scenes)s.config.watermark=watermarkOverride(s.config.watermark,{mode:process.env.WATERMARK_MODE||'original',name:process.env.WATERMARK_NAME||''})
function parseRig(){
 const plan=JSON.parse(run(python,['unified/cartoon.py','plan',file]))
 plan.scenes=plan.scenes.map(rig=>({rig,animationMode:'2d',actors:[],duration:rig.duration,
  chapter:plan.title,speech:rig.speech.map(l=>({...l,speaker:l.character??l.speaker}))}))
 return parse(JSON.stringify(plan))
}
const dest='out/'+path.parse(file).name+(portrait?'-portrait':preset.square?'-square':'')+options.suffix
fs.mkdirSync(cache,{recursive:true})
fs.writeFileSync(dest+'.plan.json',JSON.stringify(doc,null,2))
if(doc.requests.length){
 fs.mkdirSync('out/requests',{recursive:true})
 for(const request of doc.requests)fs.writeFileSync('out/requests/'+hash(JSON.stringify(request))+'.json',JSON.stringify(request,null,2))
 if(!fs.existsSync('approved'))throw Error('Review out/requests and approve backgrounds before rendering')
}
const narrationStarted=performance.now()
let {audio,srt,voiceCache,drySpeech}=narrate(doc,fps)
const voiceCachePasses=[voiceCache]
if(path.basename(file)==='hitler-ep00-introduction.json'){
 const seconds=audio.length/48000
 if(shouldRetimePilot(seconds,naturalChatterbox)){
  for(const s of doc.scenes)s.speed=Math.max(.81,Math.min(1.12,s.speed*seconds/76))
  ;({audio,srt,voiceCache,drySpeech}=narrate(doc,fps))
  voiceCachePasses.push(voiceCache)
 }
 if(audio.length<60*48000||audio.length>90*48000){
  if(naturalChatterbox)console.warn('Pilot outside review duration; preserving selected Chatterbox natural speech speed.')
  else throw Error('Pilot outside review duration. Revise pauses without cutting words.')
 }
}
let mixHeadroom
if(doc.scenes.some(s=>s.audioDirection)){
 ;({audio,drySpeech,report:mixHeadroom}=applyMixHeadroom(audio,drySpeech))
 if(mixHeadroom.applied)console.log('mixHeadroom',JSON.stringify(mixHeadroom))
}
const narrationMs=performance.now()-narrationStarted
let elapsed=0
for(const s of doc.scenes){
 s.startSeconds=elapsed
 elapsed+=s.frames/fps
 if(s.history?.plate)s.history.plateUsed=!!approvedPlate(s.history.plate)
 if(s.history?.archive)s.archiveMeta=archivePhoto(s.history.archive).meta
}
fs.writeFileSync(dest+'.plan.json',JSON.stringify(doc,null,2))
fs.writeFileSync(dest+'.pcm',audio)
if(drySpeech){
 if(drySpeech.length!==audio.length)throw Error('Speech-only stem duration mismatch')
 fs.writeFileSync(dest+'.speech.wav',speechWav(drySpeech))
}else fs.rmSync(dest+'.speech.wav',{force:true})
if(srt.trim())fs.writeFileSync(dest+'.srt',srt)
else fs.rmSync(dest+'.srt',{force:true})
const js=buildSync({entryPoints:['unified/frame.js'],bundle:true,write:false}).outputFiles[0].text
const bundle=hash(js)
const workers=workerCount(process.env.RENDER_WORKERS||'1')
const memoryMonitor=monitorRss()
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
const clips=new Array(doc.scenes.length),sceneTimings=new Array(doc.scenes.length)
const graphicsStarted=performance.now()
async function renderScene(s,index){
  const started=performance.now()
  let bg=s.horror?horrorImage(s):s.history?.plate?approvedPlate(s.history.plate):undefined
  if(s.history?.archive){const a=archivePhoto(s.history.archive);bg=a.bg;s.archiveMeta=a.meta}
  if(s.history?.set==='atlas')s.regions=borders(s.history.year)
  if(s.background){
   for(const f of fs.readdirSync('approved').filter(x=>/^[a-f0-9]{64}\.json$/.test(x))){
    const info=JSON.parse(fs.readFileSync('approved/'+f))
    if(!doc.requests.some(r=>r.prompt===s.background&&r.seed===s.backgroundSeed&&r.seed===info.request.seed&&r.prompt===info.request.prompt&&r.orientation===info.request.orientation))continue
    const data=fs.readFileSync('approved/'+f.replace('.json','.png'))
    if(hash(data)!==info.sha256)throw Error('Background hash mismatch')
    bg='data:image/png;base64,'+data.toString('base64')
   }
   if(!bg)throw Error('Background needs approval')
  }
  if(s.history?.set==='portrait1938'){
   const photo=fs.readFileSync('historical/portrait.jpg')
   if(hash(photo)!=='8c37e9b8db5d2499216e131ffac6034123d68a26d224ce60a144be2ef86c2ed0')throw Error('Archive photograph mismatch')
   bg='data:image/jpeg;base64,'+photo.toString('base64')
  }
  const input={s:editorialSceneInput(s),w,h,fps,meta:doc.meta,bg,models:modelPayloads[index]}
  const clip=cache+hash(JSON.stringify([bundle,input]))+'.mp4'
  clips[index]="file '"+path.basename(clip)+"'"
  if(fs.existsSync(clip)){
   let valid=false
   try{
    const {streams}=JSON.parse(run('ffprobe',['-v','error','-show_entries','stream=codec_type,width,height,nb_frames,r_frame_rate','-of','json',clip]))
    const v=streams[0]
    valid=streams.length===1&&v.codec_type==='video'&&v.width===w&&v.height===h&&Number(v.nb_frames)===s.frames&&v.r_frame_rate===fps+'/1'
   }catch{}
   if(valid){const now=new Date();fs.utimesSync(clip,now,now);sceneTimings[index]={index,frames:s.frames,cached:true,elapsedMs:performance.now()-started};return}
   fs.rmSync(clip,{force:true})
  }
  const effectiveGraphics=await renderSceneClip({browser,js,input,clip,python,index})
  sceneTimings[index]={index,frames:s.frames,cached:false,elapsedMs:performance.now()-started,effectiveGraphics}
  console.log('scene '+(index+1)+'/'+doc.scenes.length,s.environment,s.mode,s.frames)
}
let graphicsPeakTreeRssKiB
try{
 await runSceneQueue(doc.scenes.length,workers,index=>renderScene(doc.scenes[index],index))
}finally{await browser.close();graphicsPeakTreeRssKiB=memoryMonitor.stop()}
const graphicsMs=performance.now()-graphicsStarted,encodeStarted=performance.now()
const list=cache+hash(JSON.stringify(clips))+'.txt'
fs.writeFileSync(list,clips.join('\n'))
const mp4=dest+'.mp4'
ff('-f','concat','-safe','1','-i',list,'-f','s16le','-ar','24000','-ac','1','-i',dest+'.pcm','-c:v','copy','-c:a','aac','-movflags','+faststart',mp4)
ff('-xerror','-i',mp4,'-f','null','-')
const streams=JSON.parse(run('ffprobe',['-v','error','-show_entries','stream=codec_type,duration,width,height,nb_frames','-of','json',mp4])).streams
if(!['audio','video'].every(type=>streams.some(st=>st.codec_type===type&&Math.abs(Number(st.duration)-audio.length/48000)<1/fps)))throw Error('A/V duration mismatch')
if(!streams.some(st=>st.codec_type==='video'&&st.width===w&&st.height===h))throw Error('Video dimensions mismatch')
let peak=0,fullScaleSamples=0
for(let i=0;i<audio.length;i+=2){const sample=Math.abs(audio.readInt16LE(i));peak=Math.max(peak,sample);if(sample>=32767)fullScaleSamples++}
const encodedAudioStarted=performance.now()
const encodedAudio=doc.scenes.some(s=>s.audioDirection)?measureEncoded(mp4):undefined
const encodedAudioMs=encodedAudio?performance.now()-encodedAudioStarted:undefined
const timing={scope:'renderer process only; workflow setup and WhisperX excluded',durationSeconds:audio.length/48000,workers,voiceCachePasses,narrationMs,graphicsMs,graphicsPeakTreeRssKiB,...(encodedAudio?{encodedAudioMs}:{}),encodeAndVerifyMs:performance.now()-encodeStarted,totalMs:performance.now()-runStarted,renderedFrames:sceneTimings.filter(x=>!x.cached).reduce((n,x)=>n+x.frames,0),cachedFrames:sceneTimings.filter(x=>x.cached).reduce((n,x)=>n+x.frames,0),scenes:sceneTimings}
console.log('productionTiming',JSON.stringify(timing))
const pcmQA={peakDbFS:20*Math.log10(Math.max(1,peak)/32768),fullScaleSamples,clipReview:fullScaleSamples>0||encodedAudio?.truePeakDbTP>=0,...(encodedAudio?{encodedLoudness:encodedAudio,mixHeadroom}:{} )}
console.log(mp4,streams,pcmQA)
fs.writeFileSync(dest+'.qa.json',JSON.stringify({streams,fps,ratio,sha256:hash(fs.readFileSync(mp4)),decoded:true,pcmQA,timing,options,audioDirectionAssets:doc.scenes.flatMap((s,index)=>s.audioDirectionPlan?[{scene:index,...s.audioDirectionPlan,perceivedLines:s.lines.map(l=>l.perceivedLevel??null)}]:[]),environmentAssets:doc.scenes.flatMap(s=>s.environmentAsset?[s.environmentAsset]:[]).filter((a,i,all)=>all.findIndex(b=>b.id===a.id&&b.seed===a.seed&&b.graphicsProfile===a.graphicsProfile)===i),continuityAssets:doc.scenes.flatMap((s,index)=>s.continuityAsset?[{scene:index,...s.continuityAsset}]:[]),directorAssets:doc.scenes.flatMap((s,index)=>s.directorAsset?[{scene:index,...s.directorAsset}]:[]),atmosphereAssets:doc.scenes.flatMap((s,index)=>s.atmosphereAsset?[{scene:index,...s.atmosphereAsset}]:[]),modelAssets:doc.scenes.flatMap(s=>Object.values(s.modelAssets??{})).filter((m,i,a)=>a.findIndex(x=>x.id===m.id)===i)},null,2))

if(encodedAudio&&(encodedAudio.lufs===null||encodedAudio.truePeakDbTP===null||pcmQA.clipReview))throw Error('Directed audio failed encoded loudness/peak verification: '+JSON.stringify(pcmQA))
