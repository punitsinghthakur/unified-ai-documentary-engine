// Render the exact same authored camera paths in legacy and V4 kit modes.
// This short silent visual benchmark deliberately skips TTS; main workflow
// separately renders the same authored story with narration at preview/full.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {performance} from 'node:perf_hooks'
import {createHash} from 'node:crypto'
import {chromium} from 'playwright-core'
import {buildSync} from 'esbuild'
import {readRegisteredModels} from '../unified/model-assets.mjs'
import {parse} from '../unified/story.mjs'
import {resolveAtmosphere} from '../unified/atmosphere-config.mjs'
import {resolveGraphics} from '../unified/environment-kit.mjs'

const fixture=process.env.BENCH_STORY||'village'
if(!['village','riverside','weather','air','budget'].includes(fixture))throw Error('Invalid benchmark fixture')
const proof=fixture==='budget'?'inbox/raktvan-v2-dev4b3-poc.json':fixture==='air'?'inbox/raktvan-v2-dev4b2-poc.json':fixture==='weather'?'inbox/raktvan-v2-dev4b1-poc.json':fixture==='riverside'?'inbox/raktvan-v2-dev4a2-poc.json':'inbox/raktvan-v2-dev4a-poc.json',source=fs.readFileSync(proof,'utf8')
const profiles=(process.env.BENCH_PROFILES||(fixture==='budget'||fixture==='air'||fixture==='weather'?'fast':fixture==='riverside'?'fast,balanced':'legacy,balanced')).split(',')
if(profiles.some(p=>!['legacy','fast','balanced','cinematic'].includes(p)||(fixture!=='village'&&p==='legacy')))throw Error('Invalid benchmark profile')
const variants=fixture==='budget'?(process.env.BENCH_VARIANTS||'ibl-off,ibl-full,ibl-scoped').split(','):fixture==='air'?(process.env.BENCH_VARIANTS||'off,ibl,dust,leaves,shafts,combined').split(','):fixture==='weather'?(process.env.BENCH_VARIANTS||'off,lighting,wetness,particles,combined').split(','):['original']
if(variants.some(v=>!['off','lighting','wetness','particles','combined','original','ibl','dust','leaves','shafts','shadow','ibl-off','ibl-full','ibl-scoped'].includes(v)))throw Error('Invalid benchmark variant')
const featureSubset={off:[],lighting:['lighting'],wetness:['wetness'],particles:['rain','lamp']}
const airVariants={off:[],ibl:['ibl'],dust:['dust'],leaves:['leaves'],shafts:['shafts'],shadow:['shadow']}
const full=process.env.BENCH_FULL==='1',w=full?1080:540,h=full?1920:960,fps=full?24:12
const seconds=Number(process.env.BENCH_SECONDS||2)
if(![.5,1,2].includes(seconds))throw Error('BENCH_SECONDS must be 0.5, 1 or 2')
const frames=seconds*fps,root=(fixture==='budget'?'out/dev4b3-benchmark':fixture==='air'?'out/dev4b2-benchmark'+(profiles.length===1&&profiles[0]==='balanced'?'-balanced':''):fixture==='weather'?'out/dev4b1-benchmark':fixture==='riverside'?'out/dev4a2-benchmark':'out/dev4-benchmark')+(full?'-full':'')+(seconds!==2?'-'+seconds+'s':'')
fs.mkdirSync(root,{recursive:true})
const bundle=buildSync({entryPoints:['unified/frame.js'],bundle:true,write:false}).outputFiles[0].text
const hash=x=>createHash('sha256').update(x).digest('hex')
const median=xs=>{const a=[...xs].sort((x,y)=>x-y);return (a[Math.floor((a.length-1)/2)]+a[Math.ceil((a.length-1)/2)])/2}
const rss=()=>{
 // Sum RSS for this Node process tree, including Chromium & FFmpeg children.
 // Shared pages can be counted twice; samples are approximate, not cgroup peaks.
 const all=[]
 try{for(const p of fs.readdirSync('/proc').filter(s=>/^\d+$/.test(s)))try{
  const status=fs.readFileSync('/proc/'+p+'/status','utf8')
  all.push({pid:Number(p),ppid:Number(status.match(/^PPid:\s+(\d+)/m)?.[1]),kb:Number(status.match(/^VmRSS:\s+(\d+)/m)?.[1]??0)})
 }catch{}}catch{return null}
 const ids=new Set([process.pid]);let change=true
 while(change){const n=ids.size;for(const p of all)if(ids.has(p.ppid))ids.add(p.pid);change=ids.size!==n}
 return all.filter(p=>ids.has(p.pid)).reduce((n,p)=>n+p.kb,0)
}
const results=[]
for(const profile of profiles)for(const variant of variants){
 const label=variant==='original'?profile:profile+'-'+variant
 const doc=parse(source)
 // Match the day moving-cast shot and night shrine shot; full narrated proof has four scenes.
 if(fixture==='air'||fixture==='budget')doc.scenes=[doc.scenes[0],doc.scenes[2]]
 const started=performance.now(),timings=[],scenes=[]
 let peak=rss()
 const sampler=setInterval(()=>{const x=rss();if(x!==null)peak=Math.max(peak??0,x)},400)
 let browser,enc,closed
 const video=path.join(root,label+'.mp4')
 try{
  browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
  enc=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','-','-c:v','libx264','-threads','2','-preset','veryfast','-pix_fmt','yuv420p','-movflags','+faststart',video],{stdio:['pipe','inherit','inherit']})
  closed=once(enc,'close')
  for(const [index,s] of doc.scenes.entries()){
   s.stylized.graphicsProfile=profile;s.frames=frames;s.startSeconds=index*frames/fps
   if(fixture==='weather'&&Object.hasOwn(featureSubset,variant)){const allowed=index===0?['lighting','wetness','rain']:['lighting','wetness','lamp'];s.stylized.atmosphere.features=featureSubset[variant].filter(f=>allowed.includes(f))}
   if(fixture==='air'&&Object.hasOwn(airVariants,variant))s.stylized.atmosphere.features=['lighting','wetness',...(index===1?['lamp']:[]),...airVariants[variant]]
   if(fixture==='budget'){
    // All other features stay identical, including shadow budget, particles, wetness and lamp.
    const a=s.stylized.atmosphere
    if(variant==='ibl-off'){
     const features=resolveAtmosphere(s.stylized,resolveGraphics(s.stylized)).features
     a.features=features.filter(f=>f!=='ibl')
    }
    a.iblScope=variant==='ibl-scoped'?'cast-accent':'full'
   }
   // No line timings in this geometry-only benchmark; actual TTS is unchanged.
   s.lines=[]
   const page=await browser.newPage(),errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
   let start=performance.now()
   await page.addScriptTag({content:bundle})
   const {models}=readRegisteredModels(s)
   await page.evaluate(input=>window.init(input),{s,w,h,fps,meta:doc.meta,models})
   const initMs=performance.now()-start,times=[],stats=[]
   for(let i=0;i<frames;i++){
    start=performance.now()
    const jpeg=await page.evaluate(i=>window.frame(i),i)
    times.push(performance.now()-start)
    const st=await page.evaluate(()=>window.graphicsStats())
    if(!st.render.calls||!st.render.triangles)throw Error('Empty frame detected')
    stats.push(st)
    if(i===Math.floor(frames/2))fs.writeFileSync(path.join(root,label+'-'+index+'.jpg'),Buffer.from(jpeg,'base64'))
    if(!enc.stdin.write(Buffer.from(jpeg,'base64')))await once(enc.stdin,'drain')
   }
   if(errors.length)throw Error('Browser render errors: '+errors.join('; '))
   if(profile!=='legacy'&&!stats[0].kit)throw Error('V4 kit did not activate')
   if(profile==='legacy'&&stats[0].kit)throw Error('Legacy unexpectedly uses V4 kit')
   if(fixture==='weather'||fixture==='air'||fixture==='budget'){
    const a=stats[0].atmosphere;if(!a)throw Error('Atmosphere not registered');
    if(a.features.includes('rain')&&(!a.particles.rain||!stats.some(s=>s.render.lines>=a.particles.rain)))throw Error('Rain not rendered');
    if(a.features.includes('lamp')&&(!a.particles.smoke||!a.particles.embers||!stats.some(s=>s.render.points>0)))throw Error('Lamp particles not rendered');
    if(a.features.includes('wetness')&&(!a.wetMaterials||a.wetness===stats.at(-1).atmosphere.wetness))throw Error('Wetness not animated');
    if(a.features.includes('lighting')&&!a.fog)throw Error('Fog not enabled');
    if(a.features.includes('ibl')&&(!a.ibl?.active||a.ibl.peakRadiance<=1||!a.ibl.materials))throw Error('HDR/IBL not active');
    if(fixture==='budget'){
     if(variant==='ibl-off'&&a.ibl)throw Error('IBL not off')
     if(variant==='ibl-full'&&(a.ibl.scope!=='full'||a.ibl.materials!==a.ibl.totalMaterials))throw Error('Full IBL incomplete')
     if(variant==='ibl-scoped'&&(a.ibl.scope!=='cast-accent'||a.ibl.materials>=a.ibl.totalMaterials||!a.ibl.materialNames.some(n=>/^skin/.test(n))||a.ibl.materialNames.includes('riverbank')))throw Error('Scoped IBL selection invalid')
    }
    if(a.features.includes('dust')&&(!a.particles.dust||!stats.some(s=>s.render.points>=a.particles.dust)))throw Error('Dust not rendered');
    if(a.features.includes('leaves')&&!a.particles.leaves)throw Error('Leaf pool not active');
    if(a.features.includes('shafts')&&!a.shafts)throw Error('Light shafts not active');
    if(a.features.includes('shadow')&&profile!=='fast'&&!a.shadowBudget?.active)throw Error('Shadow budget not active');
   }
   const first=stats[0],avg=key=>Math.round(stats.reduce((n,s)=>n+s.render[key],0)/frames)
   if(!/swiftshader|software/i.test(first.backend))throw Error('Expected actual software renderer: '+first.backend)
   // Excludes shadow-pass counts if renderer resets counters before main render;
   // render wall time includes full render, shadow pass and JPEG readback.
   scenes.push({index,lighting:s.lighting,initMs,frames,firstFrameMs:times[0],medianWarmFrameMs:median(times.slice(1)),
    meanMainPassDrawCalls:avg('calls'),meanMainPassTriangles:avg('triangles'),graphics:first.kit,lodRange:first.kit?.lod?{nearMin:Math.min(...stats.map(x=>x.kit.lod.near)),nearMax:Math.max(...stats.map(x=>x.kit.lod.near)),farMin:Math.min(...stats.map(x=>x.kit.lod.far)),farMax:Math.max(...stats.map(x=>x.kit.lod.far))}:null,
    resourceCounts:first.memory,atmosphere:first.atmosphere,atmosphereEnd:stats.at(-1).atmosphere,meanMainPassLines:avg('lines'),meanMainPassPoints:avg('points'),backend:first.backend})
   timings.push(...times)
   await page.evaluate(()=>window.frame.dispose?.());await page.close()
  }
  enc.stdin.end()
  if((await closed)[0]!==0)throw Error('FFmpeg benchmark failed')
 }finally{clearInterval(sampler);if(enc?.exitCode===null)enc.kill();await browser?.close()}
 const probe=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries','stream=codec_type,width,height,nb_frames,duration','-of','json',video],{encoding:'utf8'}))
 const v=probe.streams.find(s=>s.codec_type==='video')
 if(!v||v.width!==w||v.height!==h||Number(v.nb_frames)!==frames*doc.scenes.length||probe.streams.length!==1)throw Error('Benchmark video shape mismatch')
 execFileSync('ffmpeg',['-v','error','-xerror','-i',video,'-f','null','-'])
 results.push({profile,variant,scenes,probe,frameCount:frames*doc.scenes.length,medianFrameMs:median(timings),
  totalMs:performance.now()-started,peakTreeRssKiB:peak,video,videoBytes:fs.statSync(video).size,sha256:hash(fs.readFileSync(video))})
 console.log(label,JSON.stringify(results.at(-1)))
}
const baseline=results.find(x=>(fixture==='budget'||fixture==='weather'||fixture==='air')?x.variant===(fixture==='budget'?'ibl-off':'off')&&x.profile===profiles[0]:x.profile===(fixture==='riverside'?'fast':'legacy'))
const report={fixture,baselineProfile:baseline?.profile??null,baselineVariant:baseline?.variant??null,source:proof,sourceSha256:hash(source),resolution:[w,h],fps,framesPerScene:frames,notes:'Silent matched-shot graphics-only proof. One run per profile; frame-time includes browser render/readback, not encode; process-tree RSS samples every 400ms sum shared pages. Main-pass calls/triangles, not all shadow passes. Weather variants isolate feature groups on the same shots. Air variants keep existing lighting/wetness/lamp and isolate added effects; only day and night representative shots. Budget variants isolate HDR scope with all other authored effects unchanged. Other fixtures compare quality, not isolated features. No production default approval.',runtime:{node:process.version,os:os.release(),cpus:os.availableParallelism(),totalRAM:os.totalmem(),three:'0.160.1'},results:results.map(x=>({...x,relativeMedianFrameTime:(()=>{const b=(fixture==='budget'||fixture==='weather'||fixture==='air')?results.find(r=>r.profile===x.profile&&r.variant===(fixture==='budget'?'ibl-off':'off')):baseline;return b?x.medianFrameMs/b.medianFrameMs:null})()}))}
fs.writeFileSync(path.join(root,'benchmark.json'),JSON.stringify(report,null,2))
