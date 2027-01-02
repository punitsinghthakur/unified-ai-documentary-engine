// Matched scene/time/geometry/camera A/B: cue weight only. Uses the real render
// path and separately checks production QA, not synthetic voice audio.
import fs from 'node:fs'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
import {chromium} from 'playwright-core'
import {buildSync} from 'esbuild'
import {parse,hash} from '../unified/story.mjs'
import {readRegisteredModels} from '../unified/model-assets.mjs'
import {renderSceneClip} from '../unified/scene-clip.mjs'
import {monitorRss} from '../unified/scene-workers.mjs'
const source='inbox/raktvan-v2-dev4c2-poc.json',raw=fs.readFileSync(source,'utf8')
const full=process.env.BENCH_FULL==='1',w=full?1080:540,h=full?1920:960,fps=full?24:12,frames=2*fps
const root='out/dev4c2-creature'+(full?'-full':'')
fs.mkdirSync(root,{recursive:true})
const js=buildSync({entryPoints:['unified/frame.js'],bundle:true,write:false}).outputFiles[0].text
const media=(cmd,args)=>execFileSync(cmd,args,{encoding:'utf8',maxBuffer:16*1024*1024})
const results=[]
for(const mode of ['neutral','directed']){
 const dir=path.join(root,mode);fs.mkdirSync(dir,{recursive:true})
 const d=parse(raw),started=performance.now(),monitor=monitorRss()
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
 const clips=[]
 try{
  for(const index of [1,2]){
   const s=d.scenes[index]
   // Preserve guardian, camera, motion and geometry. Only remove expression cues
   // on the baseline; loom then blends to its own original Idle clip.
   if(mode==='neutral')delete s.stylized.expressions
   s.lines.forEach((l,i)=>{l.start=.1+i*.88;l.end=index===1?1.72:.90+i*.88})
   s.frames=frames;s.startSeconds=(index-1)*2;s.renderDuration=2
   s.envelope=Array(frames).fill(.5);s.familyVisemes=Array.from({length:frames},(_,i)=>[.45+.15*Math.sin(i*.75),.20])
   const clip=path.join(dir,index+'.mp4'),start=performance.now()
   const graphics=await renderSceneClip({browser,js,input:{s,w,h,fps,meta:d.meta,models:readRegisteredModels(s).models},clip,index})
   if(!graphics?.render.calls||!/swiftshader|software/i.test(graphics.backend))throw Error('Expected real software render')
   if(!graphics.director||graphics.director.maxTrackedNdc>.85)throw Error('Camera proxy clipped')
   if(mode==='neutral'&&graphics.expressions)throw Error('Neutral clip unexpectedly has expression cues')
   if(mode==='directed'&&(!graphics.expressions?.actors.gauri||index===2&&(!graphics.expressions.actors['raktvan-guardian']?.types.includes('snarl')||!graphics.director.focusActors.includes('raktvan-guardian'))))throw Error('Timed expressions/speaker missing')
   const rows=media('ffmpeg',['-v','error','-xerror','-i',clip,'-map','0:v:0','-f','framemd5','-']).split('\n').filter(l=>l&&!l.startsWith('#'))
   if(rows.length!==frames)throw Error('Unexpected decoded frame count')
   clips.push({index,clip,wallMs:performance.now()-start,frameDigest:hash(rows.map(l=>l.split(',').at(-1).trim()).join('\n')),graphics})
  }
 }finally{await browser.close()}
 const wallMs=performance.now()-started,peakTreeRssKiB=monitor.stop()
 const list=path.join(dir,'concat.txt');fs.writeFileSync(list,clips.map(c=>"file '"+path.basename(c.clip)+"'").join('\n'))
 const video=path.join(root,mode+'.mp4')
 media('ffmpeg',['-v','error','-y','-f','concat','-safe','1','-i',list,'-c','copy','-movflags','+faststart',video])
 media('ffmpeg',['-v','error','-xerror','-i',video,'-f','null','-'])
 const probe=JSON.parse(media('ffprobe',['-v','error','-show_entries','stream=codec_type,width,height,nb_frames','-of','json',video])).streams
 if(probe.length!==1||probe[0].width!==w||probe[0].height!==h||Number(probe[0].nb_frames)!==2*frames)throw Error('Unexpected output')
 results.push({mode,decoded:true,wallMs,peakTreeRssKiB,frameCount:2*frames,video,sha256:hash(fs.readFileSync(video)),clips})
 console.log(mode,JSON.stringify({wallMs,peakTreeRssKiB,frameCount:2*frames,maxTrackedNdc:clips.map(c=>c.graphics.director.maxTrackedNdc),expressions:clips.map(c=>c.graphics.expressions)}))
}
if(results[0].clips.some((c,i)=>c.frameDigest===results[1].clips[i].frameDigest))throw Error('Matched expression change not visible in decoded pixels')
fs.writeFileSync(path.join(root,'benchmark.json'),JSON.stringify({source,sourceSha256:hash(raw),resolution:[w,h],fps,notes:'Two silent 2-second shots. Synthetic line timings and visemes only in graphics benchmark; actual production TTS and QA separate. Includes browser startup and per-clip frame decode; RSS sum may count shared pages twice.',results},null,2))
