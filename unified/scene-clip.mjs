// Production image2pipe path shared by the matched worker benchmark.
import fs from 'node:fs'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
import {stageSize} from './portrait.mjs'
export async function renderSceneClip({browser,js,input,clip,python='python',index=0}){
 const {s,w,h,fps}=input
 const temp=clip+'.'+process.pid+'-'+index+'.tmp.mp4'
 const page=await browser.newPage(),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 let enc,closed,rig,finished,ok=false
 try{
  await page.addScriptTag({content:js})
  await page.evaluate(input=>window.init(input),input)
  enc=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','-','-c:v','libx264','-threads','2','-preset','veryfast','-pix_fmt','yuv420p',temp],{stdio:['pipe','inherit','inherit']})
  closed=once(enc,'close');closed.catch(()=>{})
  enc.stdin.on('error',e=>errors.push(e.message))
  rig=s.rig?spawn(python,['unified/cartoon.py','frames'],{stdio:['pipe','pipe','inherit']}):null
  finished=rig&&once(rig,'close');finished?.catch?.(()=>{})
  const frames=rig&&createInterface({input:rig.stdout})[Symbol.asyncIterator]()
  const stage=stageSize(w,h)
  if(rig){rig.stdin.on('error',e=>errors.push(e.message));rig.stdin.end(JSON.stringify([s,stage.w,stage.h,fps]))}
  for(let i=0;i<s.frames;i++){
   if(errors.length)throw Error('Scene error: '+errors.join('; '))
   const layer=frames?(await frames.next()).value:null
   if(rig&&!layer)throw Error('Missing cartoon frame')
   const jpeg=await page.evaluate(([i,layer])=>window.frame(i,layer),[i,layer])
   if(!enc.stdin.write(Buffer.from(jpeg,'base64')))await Promise.race([once(enc.stdin,'drain'),closed.then(()=>{throw Error('Encoder closed before all frames')})])
  }
  if(finished&&(await finished)[0])throw Error('Cartoon worker failed')
  if(errors.length)throw Error('Scene error: '+errors.join('; '))
  const effectiveGraphics=s.stylized?await page.evaluate(()=>window.graphicsStats?.()):undefined
  enc.stdin.end()
  if((await closed)[0]!==0)throw Error('Encoding failed')
  fs.renameSync(temp,clip);ok=true
  return effectiveGraphics
 }finally{
  if(rig&&rig.exitCode===null)rig.kill()
  if(enc&&enc.exitCode===null){enc.stdin.destroy();enc.kill();await closed?.catch(()=>{})}
  await page.close()
  if(!ok)fs.rmSync(temp,{force:true})
 }
}
