// Review-only reframe: reuse a verified completed pilot's narration and scene timings.
// Usage: node unified/reframe-archive.mjs <story.json> <prior artifact prefix> <output prefix>
import fs from 'node:fs'
import path from 'node:path'
import {chromium} from 'playwright-core'
import {buildSync} from 'esbuild'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {parse,hash} from './story.mjs'
import {archivePhoto} from './history.mjs'
const [file,prior,dest]=process.argv.slice(2)
if(!file||!prior||!dest||path.resolve(prior)===path.resolve(dest))throw Error('Provide story, prior artifact prefix and a distinct output prefix')
const base=JSON.parse(fs.readFileSync(prior+'.plan.json','utf8'))
const oldQA=JSON.parse(fs.readFileSync(prior+'.qa.json','utf8'))
if(hash(fs.readFileSync(prior+'.mp4'))!==oldQA.sha256||!oldQA.decoded)throw Error('Prior artifact hash mismatch')
const doc=parse(fs.readFileSync(file,'utf8'))
const probe=f=>JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-of','json',f],{encoding:'utf8'})).streams
const v=probe(prior+'.mp4').find(s=>s.codec_type==='video')
const {width:w,height:h}=v,fps=oldQA.fps
if(!Number.isInteger(fps)||v.r_frame_rate!==fps+'/1'||doc.scenes.length!==base.scenes.length)throw Error('Incompatible prior timing')
let elapsed=0
for(let i=0;i<doc.scenes.length;i++){
 const s=doc.scenes[i],b=base.scenes[i]
 for(const key of ['text','speed'])if(s[key]!==b[key])throw Error('Editorial narration changed: '+i)
 if(JSON.stringify(s.lines.map(l=>[l.text,l.voice,l.speaker]))!==JSON.stringify(b.lines.map(l=>[l.text,l.voice,l.speaker])))throw Error('Narration or voice changed: '+i)
 if(!Number.isInteger(b.frames)||b.frames<1||Math.abs(elapsed/fps-b.startSeconds)>1e-6||b.lines.some(l=>!Number.isFinite(l.start)||!Number.isFinite(l.end)||l.start<0||l.end<l.start||l.end>b.frames/fps))throw Error('Invalid scene timing: '+i)
 if(!s.history?.archive){
  for(const key of Object.keys(s).filter(k=>k!=='lines'))if(JSON.stringify(s[key])!==JSON.stringify(b[key]))throw Error('Unchanged scene differs: '+i+' / '+key)
 }
 s.frames=b.frames;s.lines=b.lines;s.startSeconds=elapsed/fps
 elapsed+=s.frames
}
if(elapsed!==Number(v.nb_frames)||Math.abs(elapsed/fps-Number(v.duration))>1/fps)throw Error('Video frame count differs')
fs.mkdirSync(path.dirname(dest),{recursive:true})
const work=dest+'.cache';fs.mkdirSync(work,{recursive:true})
const js=buildSync({entryPoints:['unified/frame.js'],bundle:true,write:false}).outputFiles[0].text
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
const segments=[]
let start=0
try{
 for(const [index,s] of doc.scenes.entries()){
  if(!s.history?.archive){segments.push({start,end:start+s.frames});start+=s.frames;continue}
  const {meta,bg}=archivePhoto(s.history.archive)
  s.archiveMeta=meta
  const input={s,w,h,fps,meta:doc.meta,bg}
  const clip=path.join(work,hash(JSON.stringify([hash(js),input]))+'.mp4')
  segments.push({clip,frames:s.frames});start+=s.frames
  if(fs.existsSync(clip)&&Number(probe(clip)[0]?.nb_frames)===s.frames)continue
  const page=await browser.newPage()
  await page.addScriptTag({content:js})
  await page.evaluate(input=>window.init(input),input)
  const enc=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','-','-c:v','libx264','-threads','2','-preset','veryfast','-crf','17','-pix_fmt','yuv420p',clip+'.tmp.mp4'],{stdio:['pipe','inherit','inherit']})
  const closed=once(enc,'close')
  try{
   for(let frame=0;frame<s.frames;frame++){
    const jpeg=await page.evaluate(frame=>window.frame(frame,null),frame)
    if(!enc.stdin.write(Buffer.from(jpeg,'base64')))await once(enc.stdin,'drain')
   }
  }finally{enc.stdin.end();await page.close()}
  if((await closed)[0]!==0)throw Error('Archive encoding failed')
  fs.renameSync(clip+'.tmp.mp4',clip)
  console.log('Rendered archive scene',index+1,s.history.archive,s.frames)
 }
}finally{await browser.close()}
const args=['-v','error','-y','-threads','2','-i',prior+'.mp4']
let next=1
const filters=segments.map((s,i)=>{
 if(s.clip){args.push('-threads','2','-i',s.clip);return '['+(next++)+':v]setpts=PTS-STARTPTS[x'+i+']'}
 return '[0:v]trim=start_frame='+s.start+':end_frame='+s.end+',setpts=PTS-STARTPTS[x'+i+']'
})
filters.push(segments.map((_,i)=>'[x'+i+']').join('')+'concat=n='+segments.length+':v=1:a=0[joined];[joined]setpts=N/('+fps+'*TB)[v]')
args.push('-filter_complex_threads','2','-filter_complex',filters.join(';'),'-map','[v]','-map','0:a:0','-r',String(fps),'-fps_mode','cfr','-c:v','libx264','-threads','2','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-c:a','copy','-movflags','+faststart',dest+'.mp4')
execFileSync('ffmpeg',args,{stdio:'inherit'})
execFileSync('ffmpeg',['-v','error','-xerror','-i',dest+'.mp4','-f','null','-'],{stdio:'inherit'})
const streams=probe(dest+'.mp4').map(({codec_type,width,height,duration,nb_frames})=>({codec_type,width,height,duration,nb_frames}))
const oldAudioHash=audioHash(prior+'.mp4'),newAudioHash=audioHash(dest+'.mp4')
function audioHash(f){return execFileSync('ffmpeg',['-v','error','-i',f,'-map','0:a:0','-c','copy','-f','hash','-hash','sha256','-'],{encoding:'utf8'}).trim()}
if(oldAudioHash!==newAudioHash||Number(streams.find(s=>s.codec_type==='video').nb_frames)!==elapsed||Math.abs(Number(streams[0].duration)-elapsed/fps)>.001||Math.abs(Number(streams[0].duration)-Number(streams[1].duration))>1/fps)throw Error('A/V or audio payload mismatch')
fs.copyFileSync(prior+'.srt',dest+'.srt')
fs.writeFileSync(dest+'.plan.json',JSON.stringify(doc,null,2)+'\n')
fs.writeFileSync(dest+'.qa.json',JSON.stringify({streams,fps,sha256:hash(fs.readFileSync(dest+'.mp4')),decoded:true,originalSha256:oldQA.sha256,audioPacketHash:newAudioHash,audioIdentical:true,subtitlesIdentical:hash(fs.readFileSync(dest+'.srt'))===hash(fs.readFileSync(prior+'.srt')),archiveScenes:doc.scenes.filter(s=>s.history?.archive).length},null,2)+'\n')
console.log('Verified',dest,streams)
