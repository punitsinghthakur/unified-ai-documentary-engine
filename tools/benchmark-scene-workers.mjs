// Matched 1080x1920/24fps proof: no changes to real geometry/profile/watermark.
// Uses the same production clip path, actual GLBs and scheduler, without TTS.
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {execFileSync} from 'node:child_process'
import {chromium} from 'playwright-core'
import {buildSync} from 'esbuild'
import {parse,hash} from '../unified/story.mjs'
import {readRegisteredModels} from '../unified/model-assets.mjs'
import {renderSceneClip} from '../unified/scene-clip.mjs'
import {runSceneQueue,monitorRss,recommendWorkers} from '../unified/scene-workers.mjs'
const seconds=Number(process.env.BENCH_SECONDS||1)
if(![.5,1,2].includes(seconds))throw Error('BENCH_SECONDS must be 0.5, 1 or 2')
const episode=process.env.BENCH_STORY==='episode'
const source=episode?'inbox/raktvan-ep01-v5d-full.json':'inbox/raktvan-v2-dev4b3-poc.json',raw=fs.readFileSync(source,'utf8'),doc=parse(raw)
const w=1080,h=1920,fps=24,frames=seconds*fps,root=(episode?'out/dev5d-workers':'out/dev4b4-workers')+(seconds===1?'':'-'+seconds+'s')
fs.mkdirSync(root,{recursive:true})
const js=buildSync({entryPoints:['unified/frame.js'],bundle:true,write:false}).outputFiles[0].text
const selected=episode?[doc.scenes[0],doc.scenes[8],doc.scenes[11]]:doc.scenes
const inputs=selected.map((s,index)=>{
 if(episode){
  const step=seconds/Math.max(1,s.lines.length)
  s.lines.forEach((l,i)=>{l.start=i*step;l.end=(i+.8)*step})
  s.renderDuration=seconds
  s.envelope=Array(frames).fill(.5)
  s.familyVisemes=Array.from({length:frames},()=>[.4,.2])
 }else s.lines=[]
 s.frames=frames;s.startSeconds=index*seconds
 return {s,w,h,fps,meta:doc.meta,models:readRegisteredModels(s).models}
})
const results=[]
const media=(cmd,args)=>execFileSync(cmd,args,{encoding:'utf8',maxBuffer:16*1024*1024})
for(const workers of [1,2]){
 const dir=path.join(root,'workers-'+workers);fs.mkdirSync(dir,{recursive:true})
 const start=performance.now(),monitor=monitorRss()
 let browser,clips,error
 try{
  browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
  clips=await runSceneQueue(inputs.length,workers,async index=>{
   const clip=path.join(dir,index+'.mp4'),started=performance.now()
   const graphics=await renderSceneClip({browser,js,input:inputs[index],clip,index})
   if(!graphics?.render.calls||!/swiftshader|software/i.test(graphics.backend))throw Error('Expected software 3D frames')
   return {index,clip,renderMs:performance.now()-started,backend:graphics.backend}
  })
 }catch(e){error=String(e.message??e)}
 finally{await browser?.close()}
 const wallMs=performance.now()-start,peakTreeRssKiB=monitor.stop()
 try{
  if(error)throw Error(error)
  for(const c of clips){
   const probe=JSON.parse(media('ffprobe',['-v','error','-show_entries','stream=codec_type,width,height,nb_frames','-of','json',c.clip])).streams
   if(probe.length!==1||probe[0].width!==w||probe[0].height!==h||Number(probe[0].nb_frames)!==frames)throw Error('Worker clip frame count/dimensions mismatch')
   const rows=media('ffmpeg',['-v','error','-xerror','-i',c.clip,'-map','0:v:0','-f','framemd5','-']).split('\n').filter(l=>l&&!l.startsWith('#'))
   if(rows.length!==frames)throw Error('Decoded frame count mismatch')
   c.frameDigest=hash(rows.map(l=>l.split(',').at(-1).trim()).join('\n'))
  }
  const list=path.join(dir,'concat.txt');fs.writeFileSync(list,clips.map(c=>"file '"+path.basename(c.clip)+"'").join('\n'))
  const video=path.join(dir,'comparison.mp4')
  media('ffmpeg',['-v','error','-y','-f','concat','-safe','1','-i',list,'-c','copy','-movflags','+faststart',video])
  media('ffmpeg',['-v','error','-xerror','-i',video,'-f','null','-'])
  results.push({workers,decoded:true,wallMs,peakTreeRssKiB,clips,frameDigests:clips.map(c=>c.frameDigest),frameCount:frames*inputs.length,video})
 }catch(e){if(workers===1)throw e;results.push({workers,decoded:false,error:String(e.message??e),wallMs,peakTreeRssKiB})}
}
const runtime={cpus:os.availableParallelism(),ramBytes:os.totalmem(),node:process.version}
const decision=recommendWorkers(results[0],results[1],runtime)
const report={source,sourceSha256:hash(raw),resolution:[w,h],fps,framesPerScene:frames,runtime,results,decision,notes:'Silent matched 3D proof through production encoder. Wall includes browser startup and per-clip encoding; excludes decode/concat check. Sampled process-tree RSS may double-count shared pages. No full-length throughput guarantee.'}
fs.writeFileSync(path.join(root,'benchmark.json'),JSON.stringify(report,null,2))
console.log('workerBenchmark',JSON.stringify({results:results.map(({workers,wallMs,peakTreeRssKiB,decoded,error})=>({workers,wallMs,peakTreeRssKiB,decoded,error})),decision}))
