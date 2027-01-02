import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import * as T from 'three'
import {parse} from '../unified/story.mjs'
import {speechSignature} from '../unified/voice-cache.mjs'
import {buildStylizedWorld} from '../unified/stylized-world.mjs'
import {installRenderBudget,opaqueOrder} from '../unified/render-budget.mjs'
import {hostWorkers} from '../tools/select-workers.mjs'
import {comparable,timingReport,compareEpisode} from '../tools/compare-episode.mjs'
const read=f=>fs.readFileSync(f,'utf8'),before=read('inbox/raktvan-ep01-3d.json'),after=read('inbox/raktvan-ep01-v5d-full.json')
test('full V5D episode keeps every line, voice, mark, action and sound tail of the original',()=>{
 const a=parse(before),b=parse(after)
 assert.equal(b.scenes.length,12);assert.equal(speechSignature(before,'chatterbox:documentary'),speechSignature(after,'chatterbox:documentary'))
 for(const [i,x] of a.scenes.entries()){
  const y=b.scenes[i]
  assert.deepEqual(y.lines,x.lines);assert.equal(y.config.subtitles,false)
  for(const k of ['set','camera','tail','ambience','shadow'])assert.deepEqual(y.stylized[k],x.stylized[k],k+' '+i)
  assert.deepEqual(y.stylized.effects,x.stylized.effects)
  const mark=s=>s.stylized.cast.map(c=>[c.id,c.position,c.action,c.facing,c.to])
  assert.deepEqual(mark(y),mark(x))
  assert.ok(y.stylized.cast.every(c=>c.id==='worker'||c.model===c.id+'-blender-v3'))
 }
 assert.ok(b.scenes.some(s=>s.stylized.cast.some(c=>c.id==='kishan')))
 const d=JSON.parse(after);d.scenes[0].stylized.artRevision='v9';assert.throws(()=>parse(JSON.stringify(d)),/art revision/)
})
test('ceiling and hairline are opt-in; the original set and actor geometry stay unchanged',()=>{
 const world=(raw,i)=>{const d=parse(raw),s=d.scenes[i];s.lines[0].start=0;s.lines[0].end=1;return buildStylizedWorld(s,9/16)}
 const count=w=>{let n=0;w.scene.traverse(o=>{if(o.isMesh)n++});return n}
 const old=world(before,7),next=world(after,7);assert.equal(count(next)-count(old),14)
 let blocked=0;next.scene.children.forEach(o=>{if(o.isMesh&&o.position.y>3.45&&o.castShadow)blocked++});assert.equal(blocked,0,'ceiling must not block key light')
 const hair=w=>{let cap;w.cast[0].model.head.traverse(o=>{if(o.geometry?.parameters?.thetaLength<Math.PI*.6)cap=o});return cap.rotation.x}
 assert.equal(hair(world(before,2)),0);assert.ok(hair(world(after,2))<0)
})
test('render budget sorts near to far and only skips shadow lookups on unlit sides',()=>{
 const item=(z,id,renderOrder=0)=>({groupOrder:0,renderOrder,z,id})
 assert.deepEqual([item(5,1),item(2,2),item(2,1),item(9,3,-1)].sort(opaqueOrder).map(x=>[x.z,x.id]),[[9,3],[2,1],[2,2],[5,1]])
 let sort;const r={setOpaqueSort:f=>{sort=f}};installRenderBudget(r);installRenderBudget(r)
 assert.equal(sort,opaqueOrder)
 const chunk=T.ShaderChunk.lights_fragment_begin
 assert.equal(chunk.split('dot( geometryNormal, directLight.direction ) > 0.0 ) ? getShadow( directionalShadowMap').length,2)
 assert.ok(chunk.includes('( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap'))
})
test('second worker needs CPU, memory and more than one scene',()=>{
 const gb=1024**3
 assert.equal(hostWorkers({cpus:4,ramBytes:16*gb,scenes:12}),2)
 for(const x of [{cpus:2,ramBytes:16*gb,scenes:12},{cpus:4,ramBytes:8*gb,scenes:12},{cpus:4,ramBytes:16*gb,scenes:1}])assert.equal(hostWorkers(x),1)
})
test('comparison refuses different speech, timing or cast and never reports speed from cached frames',()=>{
 const scene=()=>({frames:48,lines:[{speaker:'गौरी',text:'x',voice:'mithi:charvi',file:'out/voice-cache/a.wav',start:.1,end:1}],stylized:{cast:[{id:'gauri'}]}})
 const plan=()=>({scenes:[scene()]})
 assert.equal(comparable(plan(),plan()),48)
 for(const f of [p=>{p.scenes[0].frames=47},p=>{p.scenes[0].lines[0].end=1.1},p=>{p.scenes[0].lines[0].file='b.wav'},p=>{p.scenes[0].stylized.cast=[]},p=>{p.scenes.push(scene())}]){const p=plan();f(p);assert.throws(()=>comparable(plan(),p),/differs/)}
 const r=timingReport({timing:{durationSeconds:2,workers:1,narrationMs:1,voiceCachePasses:[],graphicsMs:5,renderedFrames:0,cachedFrames:48,totalMs:9,graphicsPeakTreeRssKiB:1,scenes:[{cached:true,frames:48}]},pcmQA:{peakDbFS:-3}})
 assert.equal(r.graphicsMsPerFrame,null);assert.deepEqual(r.sceneMsPerFrame,[null])
})

test('actual FFmpeg comparison verifies full frames, matching duration, media hash and contact sheet',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'episode-proof-'))
 try{
  const build=(name,color)=>{
   const stem=path.join(dir,name),video=stem+'.mp4'
   execFileSync('ffmpeg',['-v','error','-y','-f','lavfi','-i','color=c='+color+':s=96x160:r=24:d=1','-f','lavfi','-i','sine=frequency=440:sample_rate=24000:duration=1','-c:v','libx264','-pix_fmt','yuv420p','-c:a','aac','-shortest',video])
   const plan={scenes:[{frames:24,startSeconds:0,lines:[{text:'test',voice:'mithi:satvik',file:'voice.wav',start:.1,end:.8}],stylized:{cast:[]}}]}
   const q={decoded:true,sha256:createHash('sha256').update(fs.readFileSync(video)).digest('hex'),fps:24,pcmQA:{peakDbFS:-4},timing:{durationSeconds:1,workers:1,renderedFrames:24,cachedFrames:0,graphicsMs:1000,scenes:[{cached:false,frames:24,elapsedMs:1000}]}}
   fs.writeFileSync(stem+'.plan.json',JSON.stringify(plan));fs.writeFileSync(stem+'.qa.json',JSON.stringify(q));return stem
  }
  const a=build('before','red'),b=build('after','blue'),out=path.join(dir,'compare')
  const report=compareEpisode({before:a,after:b,out})
  assert.equal(report.frames,24);assert.deepEqual(report.size,[96,160])
  assert.ok(fs.statSync(path.join(out,'before-after.mp4')).size>0)
  assert.ok(fs.statSync(path.join(out,'contact-sheet.jpg')).size>0)
  fs.appendFileSync(b+'.mp4','changed')
  assert.throws(()=>compareEpisode({before:a,after:b,out}),/hash mismatch/)
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
})
