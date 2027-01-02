// Same original cast, speech windows, set and animation; group framing vs
// close-up camera. This is a shot-quality/time comparison, not equal pixels.
import fs from 'node:fs'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
import {chromium} from 'playwright-core'
import {buildSync} from 'esbuild'
import {parse,hash} from '../unified/story.mjs'
import {readRegisteredModels} from '../unified/model-assets.mjs'
import {renderSceneClip} from '../unified/scene-clip.mjs'
import {monitorRss} from '../unified/scene-workers.mjs'
const source='inbox/raktvan-v2-dev4c3-poc.json',raw=fs.readFileSync(source,'utf8')
const full=process.env.BENCH_FULL==='1',w=full?1080:540,h=full?1920:960,fps=full?24:12,frames=3*fps
const root='out/dev4c3-closeup'+(full?'-full':'')
fs.mkdirSync(root,{recursive:true})
const js=buildSync({entryPoints:['unified/frame.js'],bundle:true,write:false}).outputFiles[0].text
const media=(cmd,args)=>execFileSync(cmd,args,{encoding:'utf8',maxBuffer:16*1024*1024})
const results=[]
for(const mode of ['group','closeup']){
 const d=parse(raw),s=d.scenes[2]
 if(mode==='group')s.stylized.director={preset:'riverside-cinematic-v4c',intent:'dialogue'}
 s.lines.forEach((l,i)=>{l.start=.12+i*1.4;l.end=1.38+i*1.4})
 s.frames=frames;s.startSeconds=0;s.renderDuration=3
 s.envelope=Array(frames).fill(.62);s.familyVisemes=Array.from({length:frames},(_,i)=>[.45+.15*Math.sin(i*.65),.2])
 const start=performance.now(),monitor=monitorRss(),clip=path.join(root,mode+'.mp4')
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
 let graphics
 try{graphics=await renderSceneClip({browser,js,input:{s,w,h,fps,meta:d.meta,models:readRegisteredModels(s).models},clip,index:0})}
 finally{await browser.close()}
 const wallMs=performance.now()-start,peakTreeRssKiB=monitor.stop()
 if(!graphics?.render.calls||!/swiftshader|software/i.test(graphics.backend))throw Error('Expected software WebGL renderer')
 if(!graphics.director||graphics.director.maxTrackedNdc>.85||graphics.director.shot!==(mode==='group'?'dialogue':'closeup')||
   !['raktvan-guardian','gauri'].every(id=>graphics.director.focusActors.includes(id)))throw Error('Director shot/focus or proxy verification failed')
 if(!graphics.expressions?.actors['raktvan-guardian']?.types.includes('snarl'))throw Error('Guardian expression missing')
 const rows=media('ffmpeg',['-v','error','-xerror','-i',clip,'-map','0:v:0','-f','framemd5','-']).split('\n').filter(l=>l&&!l.startsWith('#'))
 const probe=JSON.parse(media('ffprobe',['-v','error','-show_entries','stream=codec_type,width,height,nb_frames','-of','json',clip])).streams
 if(rows.length!==frames||probe.length!==1||probe[0].width!==w||probe[0].height!==h||Number(probe[0].nb_frames)!==frames)throw Error('Unexpected decoded video')
 results.push({mode,decoded:true,wallMs,peakTreeRssKiB,frameCount:frames,video:clip,sha256:hash(fs.readFileSync(clip)),frameDigest:hash(rows.map(l=>l.split(',').at(-1).trim()).join('\n')),graphics})
 console.log(mode,JSON.stringify({wallMs,peakTreeRssKiB,frameCount:frames,focusActors:graphics.director.focusActors,maxTrackedNdc:graphics.director.maxTrackedNdc,render:graphics.render}))
}
if(results[0].frameDigest===results[1].frameDigest)throw Error('Close-up shot did not change decoded pixels')
fs.writeFileSync(path.join(root,'benchmark.json'),JSON.stringify({source,sourceSha256:hash(raw),resolution:[w,h],fps,notes:'Three silent seconds of identical geometry, camera source scene, actors, synthetic line timings and visemes; intended camera composition differs. Browser startup and encoding included; AWS/GitHub CPU varies. No speedup guarantee.',results},null,2))
