// Matched four-shot preview/full HD silent camera direction proof.
// Uses actual production scene encoder and registered GLBs. Synthetic short
// line *timings only* for this graphics-only benchmark; production uses TTS.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
import {chromium} from 'playwright-core'
import {buildSync} from 'esbuild'
import {parse,hash} from '../unified/story.mjs'
import {readRegisteredModels} from '../unified/model-assets.mjs'
import {renderSceneClip} from '../unified/scene-clip.mjs'
import {monitorRss,runSceneQueue,recommendWorkers} from '../unified/scene-workers.mjs'
const source='inbox/raktvan-v2-dev4c1-poc.json',raw=fs.readFileSync(source,'utf8')
const full=process.env.BENCH_FULL==='1',w=full?1080:540,h=full?1920:960,fps=full?24:12,frames=fps
const root='out/dev4c1-director'+(full?'-full':'')
fs.mkdirSync(root,{recursive:true})
const js=buildSync({entryPoints:['unified/frame.js'],bundle:true,write:false}).outputFiles[0].text
const media=(cmd,args)=>execFileSync(cmd,args,{encoding:'utf8',maxBuffer:16*1024*1024})
const results=[]
for(const [mode,workers] of [['manual',1],['director',1],...(full?[['director',2]]:[])]){
 const label=workers===2?'director-dual':mode
 const dir=path.join(root,label);fs.mkdirSync(dir,{recursive:true})
 const d=parse(raw),started=performance.now(),monitor=monitorRss()
 let clips,error
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
 try{
  clips=await runSceneQueue(d.scenes.length,workers,async index=>{
   const s=d.scenes[index]
   if(mode==='manual')delete s.stylized.director
   s.lines.forEach((l,i)=>{l.start=i===0?.04:.76;l.end=index===2?.27:i===0?.70:.90})
   s.frames=frames;s.startSeconds=index;s.renderDuration=1
   const clip=path.join(dir,index+'.mp4'),start=performance.now()
   const graphics=await renderSceneClip({browser,js,input:{s,w,h,fps,meta:d.meta,models:readRegisteredModels(s).models},clip,index})
   if(!graphics?.render.calls||!/swiftshader|software/i.test(graphics.backend))throw Error('Expected real software render')
   const stats=graphics.director
   if(mode==='manual'&&stats)throw Error('Manual director unexpectedly active')
   if(mode==='director'){
    if(stats?.shot!==['follow','establish','reveal','dialogue'][index])throw Error('Director did not choose expected shot')
    if(stats.maxTrackedNdc>.85)throw Error('Tracking proxy clipping')
    if(index===2&&stats.revealProgress!==1)throw Error('Timed reveal incomplete')
    if(index===3&&!stats.focusActors.includes('gauri'))throw Error('Speaker focus not active')
   }
   return {index,clip,wallMs:performance.now()-start,director:stats,render:graphics.render,backend:graphics.backend}
  })
 }catch(e){error=e}finally{await browser.close()}
 const wallMs=performance.now()-started,peakTreeRssKiB=monitor.stop()
 try{
 if(error)throw error
 for(const c of clips){
  const rows=media('ffmpeg',['-v','error','-xerror','-i',c.clip,'-map','0:v:0','-f','framemd5','-']).split('\n').filter(l=>l&&!l.startsWith('#'))
  if(rows.length!==frames)throw Error('Director decoded frame count mismatch')
  c.frameDigest=hash(rows.map(l=>l.split(',').at(-1).trim()).join('\n'))
 }
 const list=path.join(dir,'concat.txt');fs.writeFileSync(list,clips.map(c=>"file '"+path.basename(c.clip)+"'").join('\n'))
 const video=path.join(root,label+'.mp4')
 media('ffmpeg',['-v','error','-y','-f','concat','-safe','1','-i',list,'-c','copy','-movflags','+faststart',video])
 media('ffmpeg',['-v','error','-xerror','-i',video,'-f','null','-'])
 const probe=JSON.parse(media('ffprobe',['-v','error','-show_entries','stream=codec_type,width,height,nb_frames','-of','json',video])).streams
 if(probe.length!==1||probe[0].width!==w||probe[0].height!==h||Number(probe[0].nb_frames)!==4*frames)throw Error('Unexpected output')
 results.push({mode,workers,decoded:true,wallMs,peakTreeRssKiB,frameCount:4*frames,video,sha256:hash(fs.readFileSync(video)),frameDigests:clips.map(c=>c.frameDigest),clips})
 console.log(label,JSON.stringify({wallMs,peakTreeRssKiB,frameCount:4*frames,shots:clips.map(c=>c.director?.shot),maxTrackedNdc:clips.map(c=>c.director?.maxTrackedNdc)}))
 }catch(e){if(workers===1)throw e;results.push({mode,workers,decoded:false,error:String(e.message??e),wallMs,peakTreeRssKiB})}
}
const runtime={cpus:os.availableParallelism(),ramBytes:os.totalmem()}
const decision=recommendWorkers(results[1],results[2],runtime)
fs.writeFileSync(path.join(root,'benchmark.json'),JSON.stringify({source,sourceSha256:hash(raw),resolution:[w,h],fps,runtime,decision,notes:'One silent second per scene, synthetic line timings for graphics-only comparison; real narrative QA separate. Includes browser start/close and encoding; RSS sum may count shared pages twice.',results},null,2))
