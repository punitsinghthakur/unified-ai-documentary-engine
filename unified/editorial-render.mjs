import {planTransitions,transitionFilters} from './transition-plan.mjs'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {execFile,execFileSync} from 'node:child_process'
import {promisify} from 'node:util'
import {createHash} from 'node:crypto'
import {chapterHtml} from './editorial-html.mjs'
import {planEditorial,EDITORIAL_VERSION} from './editorial-plan.mjs'
import {monitorRss} from './scene-workers.mjs'
const execute=promisify(execFile)
export const HYPERFRAMES_VERSION='0.10.87'
const hash=data=>createHash('sha256').update(data).digest('hex')
const readHash=async file=>{const h=createHash('sha256');for await(const chunk of fs.createReadStream(file))h.update(chunk);return h.digest('hex')}
const call=(cmd,args)=>execFileSync(cmd,args,{maxBuffer:8*1024*1024,timeout:180000})
const probe=file=>JSON.parse(call('ffprobe',['-v','error','-show_streams','-of','json',file])).streams
const ff=async(args)=>execute('ffmpeg',['-v','error','-xerror','-y',...args],{timeout:900000,maxBuffer:8*1024*1024})
const rate=s=>{const [a,b]=String(s).split('/').map(Number);return a/b}
function inspectSource(file){
 const streams=probe(file),v=streams.find(s=>s.codec_type==='video'),a=streams.find(s=>s.codec_type==='audio')
 const fps=rate(v?.avg_frame_rate),frames=Number(v?.nb_frames)
 if(streams.length!==2||!v||!a||v.codec_name!=='h264'||a.codec_name!=='aac'||!['yuv420p','yuvj420p'].includes(v.pix_fmt)||![12,24,30].includes(fps)||fps!==rate(v.r_frame_rate)||!Number.isInteger(frames)||frames<1||!([v.duration,a.duration,v.start_time,a.start_time].every(x=>x!==undefined&&Number.isFinite(Number(x))))||Math.abs(Number(v.duration)-frames/fps)>1/fps||Math.abs(Number(v.duration)-Number(a.duration))>=1/fps||Math.abs(Number(v.start_time))>1e-5||Math.abs(Number(a.start_time))>1e-5)throw Error('Editorial source must be original synchronized CFR H.264/AAC studio MP4: '+JSON.stringify({video:v&&{codec:v.codec_name,pix:v.pix_fmt,fps:v.avg_frame_rate,rate:v.r_frame_rate,frames:v.nb_frames,duration:v.duration,start:v.start_time},audio:a&&{codec:a.codec_name,duration:a.duration,start:a.start_time}}))
 return {v,a,fps,frames}
}
const audioHash=(file,decoded)=>String(call('ffmpeg',['-v','error','-i',file,'-map','0:a:0','-c:a',decoded?'pcm_s16le':'copy','-f','hash','-hash','sha256','-'])).trim()
export function filterGraph(cards,fps,transitions=[]){
 const sections=['[0:v]settb=expr=1/'+fps+',setpts=N'+(transitionFilters(transitions,fps).length?','+transitionFilters(transitions,fps).join(','):'')+'[base0]']
 for(let i=0;i<cards.length;i++){
  const c=cards[i],j=i+1,start=c.startFrame/fps,end=(c.startFrame+c.frames)/fps
  sections.push('['+j+':v]settb=expr=1/'+fps+',setpts=N+'+c.startFrame+'[card'+j+']')
  sections.push('[base'+i+'][card'+j+']overlay=eof_action=pass:repeatlast=0:shortest=0:enable=\'gte(t,'+start+')*lt(t,'+end+')\'[base'+j+']')
 }
 return sections.join(';')
}
// Reject a missing alpha channel, blank card, or opaque/full-screen overlay before it touches footage.
function validateAlpha(file,card,w,h,fps){
 const streams=probe(file),v=streams[0]
 if(streams.length!==1||v.codec_type!=='video'||v.width!==w||v.height!==h||!String(v.pix_fmt).startsWith('yuva')||Number(v.nb_frames)!==card.frames||rate(v.avg_frame_rate)!==fps)throw Error('HyperFrames alpha output does not match requested frame clock')
 const alpha=call('ffmpeg',['-v','error','-ss',String(card.seconds/2),'-i',file,'-vf','alphaextract,format=gray','-frames:v','1','-f','rawvideo','-'])
 if(alpha.length!==w*h)throw Error('Missing decoded alpha frame')
 let nonzero=0,outside=0,max=0
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const n=alpha[y*w+x];if(n>8){nonzero++;if(y<h*.035||y>h*.15)outside++}if(n>max)max=n}
 if(nonzero<.01*w*h||nonzero>.13*w*h||outside||max<128)throw Error('Editorial card alpha/safe-area validation failed')
 return {nonzeroPixels:nonzero,outsidePixels:outside,maxAlpha:max,videoFrames:Number(v.nb_frames)}
}
export async function renderEditorial({source,planFile,output,cli=process.env.STUDIO_HYPERFRAMES_CLI||path.resolve('optional/hyperframes/node_modules/.bin/hyperframes'),fallback='error'}){
 for(const p of [source,planFile,output])if(typeof p!=='string'||!p)throw Error('Provide source, plan and output')
 source=path.resolve(source);planFile=path.resolve(planFile);output=path.resolve(output)
 if(output===source||!output.endsWith('.mp4')||fs.existsSync(output)||fs.existsSync(output+'.editorial.json')||!['error','original'].includes(fallback))throw Error('Editorial output must be a fresh separate MP4; fallback error or original')
 const planBytes=fs.readFileSync(planFile),doc=JSON.parse(planBytes),info=inspectSource(source),{fps,frames,v}=info
 const cards=planEditorial(doc,fps,frames),transitions=planTransitions(doc,fps,frames),dips=transitions.filter(t=>t.kind==='dip')
 if(!cards.length&&!transitions.length)throw Error('No authored chapter cards or scene transitions')
 for(const card of cards){
  const wm=doc.scenes[card.index].config?.watermark
  // Fixed top marks may be taller on a wide canvas; never paint over them.
  if(wm?.enabled&&wm.mode==='fixed'&&wm.position?.startsWith('top')&&Math.max(4,v.height*.025)+wm.fontSize*v.width/1080*1.3>v.height*.062)throw Error('Chapter safe area conflicts with fixed top watermark; use floating or disable editorial for this shot')
 }
 const sourceSha256=await readHash(source),sourceAudioPacketHash=audioHash(source,false),sourceAudioPcmHash=audioHash(source,true)
 fs.mkdirSync(path.dirname(output),{recursive:true})
 const work=fs.mkdtempSync(path.join(os.tmpdir(),'studio-editorial-'))
 const started=performance.now(),monitor=monitorRss(),renders=[]
 let report,completed=false
 const temp=path.join(path.dirname(output),'.'+path.basename(output)+'.'+process.pid+'.tmp.mp4')
 try{
  try{
   const env={...process.env,HYPERFRAMES_NO_TELEMETRY:'1',DO_NOT_TRACK:'1',HYPERFRAMES_NO_UPDATE_CHECK:'1',CI:'1'}
   if(process.env.CHROME)env.HYPERFRAMES_BROWSER_PATH=process.env.CHROME
   let version=null;const inputs=[]
   if(cards.length){
   version=(await execute(cli,['--version'],{env,timeout:15000})).stdout.trim()
   if(version!==HYPERFRAMES_VERSION)throw Error('Expected pinned HyperFrames '+HYPERFRAMES_VERSION+', got '+version)
   const font=process.env.STUDIO_HINDI_FONT||'/usr/share/fonts/truetype/noto/NotoSansDevanagari-Bold.ttf'
   const fontHash=await readHash(font)
   for(const [i,card] of cards.entries()){
    const dir=path.join(work,'chapter-'+i),mov=path.join(work,'chapter-'+i+'.mov')
    fs.mkdirSync(dir);fs.copyFileSync(font,path.join(dir,'hindi-bold.ttf'))
    const html=chapterHtml(card,v.width,v.height,fps);fs.writeFileSync(path.join(dir,'index.html'),html)
    const at=performance.now()
    const result=await execute(cli,['render',dir,'--strict','--fps',String(fps),'--format','mov','--quality','draft','--no-browser-gpu','--workers','1','--output',mov],{env,timeout:240000,maxBuffer:8*1024*1024})
    const alpha=validateAlpha(mov,card,v.width,v.height,fps)
    renders.push({...card,renderMs:performance.now()-at,alpha,htmlSha256:hash(html),fontSha256:fontHash,bytes:fs.statSync(mov).size})
    if(result.stdout)console.log(result.stdout.split('\n').filter(s=>/rendered in|screenshot capture/.test(s)).join('\n'))
    inputs.push('-i',mov)
   }
   }
   const at=performance.now()
   if(!cards.length&&!dips.length)fs.copyFileSync(source,temp)
   else await ff(['-i',source,...inputs,'-filter_complex_threads','1','-filter_complex',filterGraph(cards,fps,transitions),'-map','[base'+cards.length+']','-map','0:a:0','-map_metadata','0','-r',String(fps),'-fps_mode','cfr','-enc_time_base','1:'+fps,'-c:v','libx264','-threads','2','-preset','veryfast','-crf','17','-pix_fmt','yuv420p','-c:a','copy','-movflags','+faststart',temp])
   report={backend:cards.length?'hyperframes':dips.length?'ffmpeg':'original',version,renderedCards:renders,transitionPlan:transitions,appliedTransitions:dips,composeMs:performance.now()-at}
  }catch(e){
   if(fallback!=='original')throw e
   console.warn('Editorial render failed; explicit original-video fallback:',e.message.slice(0,500))
   fs.copyFileSync(source,temp);report={backend:'original',version:null,reason:String(e.message).slice(0,500),renderedCards:[],transitionPlan:transitions,appliedTransitions:[],composeMs:0}
  }
  const after=inspectSource(temp)
  if(after.fps!==fps||after.frames!==frames||after.v.width!==v.width||after.v.height!==v.height||Math.abs(Number(after.a.duration)-Number(info.a.duration))>0.001||audioHash(temp,false)!==sourceAudioPacketHash||audioHash(temp,true)!==sourceAudioPcmHash)throw Error('Editorial output changed source frame count, dimensions or audio')
  if(await readHash(source)!==sourceSha256)throw Error('Source file changed during editorial render')
  await ff(['-i',temp,'-f','null','-'])
  report={...report,preset:EDITORIAL_VERSION,sourceSha256,planSha256:hash(planBytes),outputSha256:await readHash(temp),fps,width:v.width,height:v.height,frames,durationSeconds:frames/fps,audioPacketHash:sourceAudioPacketHash,audioDecodedHash:sourceAudioPcmHash,audioUnchanged:true,decoded:true,wallMs:performance.now()-started,peakTreeRssKiB:monitor.stop(),sourceBytes:fs.statSync(source).size,outputBytes:fs.statSync(temp).size}
  fs.renameSync(temp,output)
  fs.writeFileSync(output+'.editorial.json',JSON.stringify(report,null,2)+'\n',{flag:'wx'});completed=true
  console.log('editorialTiming',JSON.stringify(report))
  return report
 }finally{
  monitor.stop();fs.rmSync(work,{recursive:true,force:true});fs.rmSync(temp,{force:true})
  // A partially finalized output is not advertised as a successful render.
  if(!completed&&fs.existsSync(output)&&!fs.existsSync(output+'.editorial.json'))fs.rmSync(output,{force:true})
 }
}
