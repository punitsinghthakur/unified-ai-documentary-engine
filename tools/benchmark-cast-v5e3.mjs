// Silent matched CPU graphics proof using actual episode shots and registered episode cast.
// It does not synthesize narration or certify full episode timing.
import fs from 'node:fs'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
import {chromium} from 'playwright-core'
import {buildSync} from 'esbuild'
import {parse,hash} from '../unified/story.mjs'
import {readRegisteredModels} from '../unified/model-assets.mjs'
import {renderSceneClip} from '../unified/scene-clip.mjs'
const full=process.env.BENCH_FULL==='1',w=full?1080:540,h=full?1920:960,fps=full?24:12,seconds=5,frames=seconds*fps
const root='out/dev5e3-cast'+(full?'-full':'')
fs.mkdirSync(root,{recursive:true})
const js=buildSync({entryPoints:['unified/frame.js'],bundle:true,write:false}).outputFiles[0].text
const media=(cmd,args)=>execFileSync(cmd,args,{encoding:'utf8',maxBuffer:16*1024*1024})
const results=[]
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
 for(const [name,file] of [['before','inbox/raktvan-ep01-v5e2-candidate.json'],['after','inbox/raktvan-ep01-v5e3-candidate.json']]){
  const dir=path.join(root,name);fs.mkdirSync(dir,{recursive:true})
  const raw=fs.readFileSync(file,'utf8'),d=parse(raw),clips=[]
  for(const index of [4,9,10]){
   const s=d.scenes[index]
   s.lines.forEach((l,i)=>{l.start=.1+i*(4.5/s.lines.length);l.end=(i+1)*(4.5/s.lines.length)})
   s.frames=frames;s.startSeconds=index*seconds;s.renderDuration=seconds
   s.envelope=Array(frames).fill(.4);s.familyVisemes=Array.from({length:frames},()=>[.3,.15])
   const input={s,w,h,fps,meta:d.meta,models:readRegisteredModels(s).models}
   const clip=path.join(dir,index+'.mp4'),start=performance.now()
   const graphics=await renderSceneClip({browser,js,input,clip,index})
   if(!graphics?.render.calls||!/swiftshader|software/i.test(graphics.backend))throw Error('Expected CPU software WebGL')
   if(name==='after'&&s.stylized.cast.some(a=>!a.model?.endsWith('-blender-v4')))throw Error('Missing cinematic cast')
   const rows=media('ffmpeg',['-v','error','-xerror','-i',clip,'-map','0:v:0','-f','framemd5','-']).split('\n').filter(l=>l&&!l.startsWith('#'))
   if(rows.length!==frames)throw Error('Unexpected decoded frame count')
   clips.push({index,clip,wallMs:performance.now()-start,frameDigest:hash(rows.map(l=>l.split(',').at(-1).trim()).join('\n')),graphics})
   console.log(name,index,Math.round(clips.at(-1).wallMs)+'ms',graphics.backend)
  }
  const list=path.join(dir,'concat.txt');fs.writeFileSync(list,clips.map(c=>"file '"+path.basename(c.clip)+"'").join('\n'))
  const video=path.join(root,name+'.mp4')
  media('ffmpeg',['-v','error','-y','-f','concat','-safe','1','-i',list,'-c','copy','-movflags','+faststart',video])
  results.push({name,sourceSha256:hash(raw),video,clips})
 }
}finally{await browser.close()}
if(results[0].clips.some((c,i)=>c.frameDigest===results[1].clips[i].frameDigest))throw Error('No visible change in matched shot')
const comparison=path.join(root,'before-after.mp4')
media('ffmpeg',['-v','error','-y','-i',results[0].video,'-i',results[1].video,'-filter_complex','[0:v][1:v]hstack=inputs=2[v]','-map','[v]','-c:v','libx264','-pix_fmt','yuv420p','-movflags','+faststart',comparison])
const stream=JSON.parse(media('ffprobe',['-v','error','-show_entries','stream=width,height,nb_frames','-of','json',comparison])).streams[0]
if(stream.width!==2*w||stream.height!==h||Number(stream.nb_frames)!==3*frames)throw Error('Invalid comparison')
media('ffmpeg',['-v','error','-xerror','-i',comparison,'-f','null','-'])
fs.writeFileSync(path.join(root,'benchmark.json'),JSON.stringify({resolution:[w,h],fps,framesPerShot:frames,notes:'Silent matched graphics test; synthetic timings and visemes, no claim about full production performance or narration.',comparison,results},null,2))
