import fs from 'node:fs'
import path from 'node:path'
import {chromium} from 'playwright-core'
import {buildSync} from 'esbuild'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {parse,hash} from './story.mjs'
import {ff,run,cache,narrate} from './audio.mjs'

const [file,quality='preview']=process.argv.slice(2)
const full=quality==='full',fps=full?24:12,w=full?1280:640,h=w*9/16
const doc=parse(fs.readFileSync(file,'utf8'),!file.endsWith('.txt'))
const dest='out/'+path.parse(file).name
fs.mkdirSync(cache,{recursive:true})
fs.writeFileSync(dest+'.plan.json',JSON.stringify(doc,null,2))
if(doc.requests.length){
 fs.mkdirSync('out/requests',{recursive:true})
 for(const request of doc.requests)fs.writeFileSync('out/requests/'+hash(JSON.stringify(request))+'.json',JSON.stringify(request,null,2))
 if(!fs.existsSync('approved'))throw Error('Review out/requests and approve backgrounds before rendering')
}
const {audio,srt}=narrate(doc,fps)
fs.writeFileSync(dest+'.pcm',audio)
fs.writeFileSync(dest+'.srt',srt)
const js=buildSync({entryPoints:['unified/frame.js'],bundle:true,write:false}).outputFiles[0].text
const bundle=hash(js)
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
const clips=[]
try{
 for(const s of doc.scenes){
  let bg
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
  const input={s,w,h,fps,meta:doc.meta,bg}
  const clip=cache+hash(JSON.stringify([bundle,input]))+'.mp4'
  clips.push("file '"+path.basename(clip)+"'")
  if(fs.existsSync(clip))continue
  const page=await browser.newPage()
  await page.addScriptTag({content:js})
  await page.evaluate(input=>window.init(input),input)
  const enc=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','-','-c:v','libx264','-threads','2','-preset','veryfast','-pix_fmt','yuv420p',clip+'.tmp.mp4'],{stdio:['pipe','inherit','inherit']})
  const closed=once(enc,'close')
  try{
   for(let i=0;i<s.frames;i++){
    const jpeg=await page.evaluate(i=>window.frame(i),i)
    if(!enc.stdin.write(Buffer.from(jpeg,'base64')))await once(enc.stdin,'drain')
   }
  }finally{enc.stdin.end();await page.close()}
  if((await closed)[0])throw Error('Encoding failed')
  fs.renameSync(clip+'.tmp.mp4',clip)
  console.log(s.environment,s.mode,s.frames)
 }
}finally{await browser.close()}
const list=cache+hash(JSON.stringify(clips))+'.txt'
fs.writeFileSync(list,clips.join('\n'))
const mp4=dest+'.mp4'
ff('-f','concat','-safe','1','-i',list,'-f','s16le','-ar','24000','-ac','1','-i',dest+'.pcm','-c:v','copy','-c:a','aac','-movflags','+faststart',mp4)
ff('-xerror','-i',mp4,'-f','null','-')
const streams=JSON.parse(run('ffprobe',['-v','error','-show_entries','stream=codec_type,duration,width,height,nb_frames','-of','json',mp4])).streams
if(!['audio','video'].every(type=>streams.some(st=>st.codec_type===type&&Math.abs(Number(st.duration)-audio.length/48000)<1/fps)))throw Error('A/V duration mismatch')
console.log(mp4,streams)
fs.writeFileSync(dest+'.qa.json',JSON.stringify({streams,fps,sha256:hash(fs.readFileSync(mp4)),decoded:true},null,2))
