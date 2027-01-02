// Frame-synchronous before/after evidence for one episode. Refuses to compare
// stories that differ in script, voices, scene order or measured timing.
import fs from 'node:fs'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
const run=(cmd,args)=>execFileSync(cmd,args,{encoding:'utf8',maxBuffer:32*1024*1024})
export function comparable(a,b){
 if(a.scenes.length!==b.scenes.length)throw Error('Scene count differs')
 for(const [i,x] of a.scenes.entries()){
  const y=b.scenes[i],lines=s=>JSON.stringify(s.lines.map(l=>[l.speaker??null,l.text,l.voice,path.basename(l.file),l.start,l.end])),cast=s=>JSON.stringify((s.stylized?.cast??[]).map(c=>c.id))
  if(lines(x)!==lines(y))throw Error('Script, voice audio or line timing differs in scene '+(i+1))
  if(cast(x)!==cast(y))throw Error('Cast differs in scene '+(i+1))
  if(x.frames!==y.frames||x.startSeconds!==y.startSeconds)throw Error('Frame count differs in scene '+(i+1))
 }
 return a.scenes.reduce((n,s)=>n+s.frames,0)
}
export function timingReport(q){
 const t=q.timing,rendered=t.renderedFrames
 return {durationSeconds:t.durationSeconds,workers:t.workers,narrationMs:t.narrationMs,voiceCache:t.voiceCachePasses,graphicsMs:t.graphicsMs,renderedFrames:rendered,cachedFrames:t.cachedFrames,
  graphicsMsPerFrame:rendered&&!t.cachedFrames?t.graphicsMs/rendered:null,totalMs:t.totalMs,peakTreeRssKiB:t.graphicsPeakTreeRssKiB,peakDbFS:q.pcmQA.peakDbFS,loudness:q.pcmQA.encodedLoudness??null,
  sceneMsPerFrame:t.scenes.map(s=>s.cached?null:s.elapsedMs/s.frames)}
}
export function compareEpisode({before,after,edited,out}){
 const load=b=>({plan:JSON.parse(fs.readFileSync(b+'.plan.json')),qa:JSON.parse(fs.readFileSync(b+'.qa.json')),video:b+'.mp4'})
 const a=load(before),b=load(after),frames=comparable(a.plan,b.plan),fps=a.qa.fps,afterVideo=edited||b.video
 if(fps!==b.qa.fps)throw Error('FPS differs')
 const sha=f=>createHash('sha256').update(fs.readFileSync(f)).digest('hex')
 if(!a.qa.decoded||!b.qa.decoded||sha(a.video)!==a.qa.sha256||sha(b.video)!==b.qa.sha256)throw Error('Source video QA/hash mismatch')
 if(edited){
  const q=JSON.parse(fs.readFileSync(edited+'.editorial.json'))
  if(!q.decoded||!q.audioUnchanged||q.frames!==frames||q.sourceSha256!==b.qa.sha256||q.outputSha256!==sha(edited))throw Error('Edited video evidence mismatch')
 }
 const media=f=>{
  const streams=JSON.parse(run('ffprobe',['-v','error','-show_entries','stream=codec_type,width,height,r_frame_rate,nb_frames,duration','-of','json',f])).streams
  const v=streams.find(s=>s.codec_type==='video'),audio=streams.find(s=>s.codec_type==='audio')
  if(!v||!audio||Number(v.nb_frames)!==frames||v.r_frame_rate!==fps+'/1'||Math.abs(Number(audio.duration)-frames/fps)>=1/fps||Math.abs(Number(v.duration)-frames/fps)>=1/fps)throw Error('Rendered frame/timing mismatch: '+f)
  return [v.width,v.height]
 }
 const size=media(a.video)
 if(JSON.stringify(size)!==JSON.stringify(media(b.video))||JSON.stringify(size)!==JSON.stringify(media(afterVideo)))throw Error('Video dimensions differ')
 fs.mkdirSync(out,{recursive:true})
 const side=path.join(out,'before-after.mp4'),sheet=path.join(out,'contact-sheet.jpg')
 const ff=(...x)=>run('ffmpeg',['-v','error','-y','-filter_complex_threads','2',...x])
 // Left = before, right = after; same frame number, upgraded soundtrack.
 ff('-i',a.video,'-i',afterVideo,'-filter_complex','[0:v]scale=540:-2,setsar=1[a];[1:v]scale=540:-2,setsar=1[b];[a][b]hstack=inputs=2[v]','-map','[v]','-map','1:a:0','-c:v','libx264','-preset','veryfast','-crf','20','-pix_fmt','yuv420p','-c:a','copy','-movflags','+faststart',side)
 let at=0;const picks=a.plan.scenes.map(s=>{const k=at+Math.floor(s.frames*.72);at+=s.frames;return k}),expr=picks.map(k=>'eq(n\\,'+k+')').join('+')
 const row=(i,l)=>'['+i+':v]select='+expr+',scale=270:-2,setsar=1,tile='+picks.length+'x1['+l+']'
 ff('-i',a.video,'-i',afterVideo,'-filter_complex',row(0,'a')+';'+row(1,'b')+';[a][b]vstack=inputs=2[v]','-map','[v]','-frames:v','1','-q:v','3',sheet)
 const x=timingReport(a.qa),y=timingReport(b.qa)
 ff('-xerror','-i',side,'-f','null','-')
 if(JSON.stringify(media(side))!==JSON.stringify([1080,Math.round(size[1]*540/size[0]/2)*2]))throw Error('Side-by-side dimensions mismatch')
 const report={frames,fps,size,durationSeconds:frames/fps,sameScriptVoicesTiming:true,before:x,after:y,
  beforeSha256:a.qa.sha256,afterRawSha256:b.qa.sha256,afterFinalSha256:sha(afterVideo),
  graphicsSpeedup:x.graphicsMs&&y.graphicsMs&&!x.cachedFrames&&!y.cachedFrames?x.graphicsMs/y.graphicsMs:null,
  notes:'Before and after may run on different hosted machines; treat speed as indicative. Art, lighting and hearing quality need human review.',files:{side,sheet}}
 fs.writeFileSync(path.join(out,'comparison.json'),JSON.stringify(report,null,2))
 return report
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [before,after,out,edited]=process.argv.slice(2)
 const r=compareEpisode({before,after,out,edited})
 console.log('episodeComparison',JSON.stringify({...r,before:{...r.before,sceneMsPerFrame:undefined},after:{...r.after,sceneMsPerFrame:undefined}}))
}
