// Dev.5C proof: the same authored scenes as true 3D and as 2.5D, same software
// renderer, size, FPS, synthetic speech timing and encoder. Silent graphics only.
import fs from 'node:fs'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
import {chromium} from 'playwright-core'
import {buildSync} from 'esbuild'
import {parse,hash} from '../unified/story.mjs'
import {readRegisteredModels} from '../unified/model-assets.mjs'
import {renderSceneClip} from '../unified/scene-clip.mjs'
import {renderFormat} from '../unified/portrait.mjs'
const full=process.env.BENCH_FULL==='1',ratio=process.env.BENCH_RATIO||'1:1',{w,h,fps}=renderFormat(full?'full':'preview',ratio)
const seconds=Number(process.env.BENCH_SECONDS||3),frames=seconds*fps,root='out/dev5c-layered'+(full?'-full':'')
if(!Number.isInteger(frames)||frames<2||seconds>10)throw Error('Invalid BENCH_SECONDS')
fs.mkdirSync(root,{recursive:true})
const js=buildSync({entryPoints:['unified/frame.js'],bundle:true,write:false}).outputFiles[0].text,results=[]
for(const [mode,file] of [['3d','inbox/raktvan-v2-dev5b-poc.json'],['2.5d','inbox/raktvan-v2-dev5c-poc.json']]){
 const doc=parse(fs.readFileSync(file,'utf8'))
 for(const [index,s] of doc.scenes.entries()){
  const step=(seconds-.3)/s.lines.length
  s.lines.forEach((l,i)=>{l.start=.12+i*step;l.end=l.start+step-.1})
  s.frames=frames;s.startSeconds=index*seconds;s.renderDuration=seconds
  s.envelope=Array(frames).fill(.62);s.familyVisemes=Array.from({length:frames},(_,i)=>[.45+.15*Math.sin(i*.65),.2])
  const clip=path.join(root,mode+'-'+ratio.replace(':','x')+'-'+index+'.mp4'),start=performance.now()
  const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
  let graphics
  try{graphics=await renderSceneClip({browser,js,input:{s,w,h,fps,meta:doc.meta,models:readRegisteredModels(s).models},clip,index})}finally{await browser.close()}
  const wallMs=performance.now()-start
  const v=JSON.parse(execFileSync('ffprobe',['-v','error','-count_frames','-show_entries','stream=width,height,nb_read_frames','-of','json',clip])).streams[0]
  if(v.width!==w||v.height!==h||Number(v.nb_read_frames)!==frames)throw Error('Unexpected decoded video')
  results.push({mode,scene:index,wallMs,msPerFrame:wallMs/frames,clip,sha256:hash(fs.readFileSync(clip)),backend:graphics.backend,layered:graphics.layered??null})
  console.log(mode,index,Math.round(wallMs/frames)+' ms/frame',graphics.layered?'bake '+Math.round(graphics.layered.bakeMs)+' ms, cast NDC '+graphics.layered.maxCastNdc.toFixed(2):'')
 }
}
const mean=m=>results.filter(r=>r.mode===m).reduce((n,r)=>n+r.wallMs,0)
const report={ratio,size:[w,h],fps,framesPerScene:frames,speedup:mean('3d')/mean('2.5d'),notes:'Browser start, model load, plate bake and encoding included. Camera composition differs by design. Silent proof; not an end-to-end production time.',results}
fs.writeFileSync(path.join(root,'benchmark-'+ratio.replace(':','x')+'.json'),JSON.stringify(report,null,2))
console.log('speedup',report.speedup.toFixed(2))
