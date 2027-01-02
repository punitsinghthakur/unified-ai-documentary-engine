import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
import {parse} from '../unified/story.mjs'
import {speechSignature} from '../unified/voice-cache.mjs'
import {validateAudioDirection,planAudioDirection,speechDuck,suspenseGain,pcmFacts} from '../unified/audio-direction.mjs'
import {mixStylizedFoley} from '../unified/stylized-foley.mjs'
import {refinePerceived,measurePcm} from '../unified/perceived-loudness.mjs'
import {validateTransition,planTransitions} from '../unified/transition-plan.mjs'
import {renderEditorial} from '../unified/editorial-render.mjs'
const raw=()=>fs.readFileSync('inbox/raktvan-v2-dev5b-poc.json','utf8')
const audioDir={mode:'auto',suspense:'auto',loudness:'perceived'}
test('Dev5B preserves authored speech and actual cast identity, rejects invalid audio/transition inputs',()=>{
 const a=parse(raw()),prior=fs.readFileSync('inbox/raktvan-v2-dev5a-poc.json','utf8'),b=parse(prior)
 assert.equal(speechSignature(raw()),speechSignature(prior))
 assert.deepEqual(a.scenes.map(s=>s.lines),b.scenes.map(s=>s.lines))
 assert.deepEqual(a.scenes.map(s=>s.stylized.cast),b.scenes.map(s=>s.stylized.cast))
 for(const v of [null,{mode:'bad'},{mode:'auto',suspense:'yes'},{mode:'auto',html:'x'}])assert.throws(()=>validateAudioDirection(v),/Invalid audioDirection/)
 for(const v of [null,{kind:'fade'},{kind:'auto',maxSeconds:1.1},{kind:'dip',overlap:1}])assert.throws(()=>validateTransition(v),/transition/)
 const doc=JSON.parse(raw());doc.scenes[0].editorialTransition={kind:'auto'};assert.throws(()=>parse(JSON.stringify(doc)),/previous scene/)
})
const scene=()=>({lighting:'night',weather:'clear',audioDirection:{...audioDir},stylized:{set:'devgarh-riverside',cast:[{id:'g',action:'walk',look:{requiresModel:true}}]},lines:[{start:.4,end:1.1},{start:1.55,end:2.2}]})
test('automatic approved cue and weather ambience; authored empty effects and authored ambience override automatic',()=>{
 const s=scene(),p=planAudioDirection(s,3)
 assert.equal(p.ambience,'night');assert.equal(p.ambienceSource,'auto');assert.equal(p.events[0].type,'rustle')
 assert.ok(p.suspense.length===2)
 for(const gap of p.suspense)for(const l of s.lines)assert.ok(gap.end<=l.start||gap.start>=l.end)
 s.weather='rain';assert.equal(planAudioDirection(s,3).ambience,'rain')
 s.stylized.ambience='room';s.stylized.effects=[]
 const manual=planAudioDirection(s,3);assert.equal(manual.ambience,'room');assert.deepEqual(manual.events,[])
 s.audioDirection.suspense='off';assert.deepEqual(planAudioDirection(s,3).suspense,[])
})
test('speech and suspense envelopes are bounded and do not attenuate the dry speech',()=>{
 const s=scene(),plan=planAudioDirection(s,3)
 assert.ok(speechDuck(.6,plan.speech)<.25);assert.equal(speechDuck(2.7,plan.speech),1)
 const gap=plan.suspense[0],middle=(gap.start+gap.end)/2
 assert.ok(suspenseGain(middle,plan.suspense)<.1);assert.equal(suspenseGain(.8,plan.suspense),1)
 const data=Buffer.alloc(3*48000);for(let i=9600;i<26400;i++)data.writeInt16LE(i%2?29000:-29000,i*2)
 const input=Buffer.from(data),mixed=mixStylizedFoley(data,s),again=mixStylizedFoley(data,structuredClone(s))
 assert.deepEqual(data,input);assert.deepEqual(mixed,again);assert.equal(mixed.length,data.length)
 assert.equal(pcmFacts(mixed).fullScaleSamples,0);assert.ok(pcmFacts(mixed).peakDbFS<=-1)
 s.studioAudio={sfxGain:0};assert.deepEqual(mixStylizedFoley(data,s),data)
})
test('perceived refinement measures real EBU R128, keeps narrator bytes and short-line fallback',()=>{
 const tone=(amplitude,seconds)=>{const data=Buffer.alloc(Math.round(seconds*24000)*2);for(let i=0;i<data.length/2;i++)data.writeInt16LE(Math.round(amplitude*Math.sin(i*2*Math.PI*330/24000)),2*i);return data}
 const a={line:{},data:tone(3000,1.2)},b={line:{speaker:'गौरी'},data:tone(2200,1.2)},short={line:{speaker:'अर्जुन'},data:tone(1800,.1)}
 const out=refinePerceived([a,b,short],new Set([a.line,b.line,short.line]))
 assert.equal(out[0].data,a.data);assert.equal(out[2].data,short.data);assert.equal(b.line.perceivedLevel.method,'ebu-r128-bounded')
 assert.ok(b.line.perceivedLevel.gainDb>0&&b.line.perceivedLevel.gainDb<=3)
 assert.ok(Math.abs(b.line.perceivedLevel.after.lufs-b.line.perceivedLevel.targetLufs)<Math.abs(b.line.perceivedLevel.before.lufs-b.line.perceivedLevel.targetLufs))
 assert.ok(measurePcm(out[1].data).truePeakDbTP<-1.5)
})
function timeline(){return {scenes:[{frames:48,startSeconds:0,environment:'forest',lines:[{start:.2,end:1.25}]},{frames:48,startSeconds:2,environment:'forest',continuityAsset:{entrants:['guardian']},lines:[{start:.3,end:1.5}],editorialTransition:{kind:'auto'}},{frames:48,startSeconds:4,environment:'forest',lines:[{start:.15,end:1.5}],editorialTransition:{kind:'auto'}}]}}
test('auto reveal dip, continuity cut, and no dip when actual speech space is inadequate',()=>{
 const p=timeline(),[dip,cut]=planTransitions(p,24,144)
 assert.equal(dip.kind,'dip');assert.equal(cut.kind,'cut');assert.ok(dip.startFrame/24>=p.scenes[0].lines[0].end+1/24)
 assert.ok((dip.endFrame-dip.boundaryFrame)/24<=p.scenes[1].lines[0].start-1/24)
 p.scenes[1].lines[0].start=.01;assert.equal(planTransitions(p,24,144)[0].reason,'insufficient-speech-free-frames')
 p.scenes[1].lines[0].start=NaN;assert.throws(()=>planTransitions(p,24,144),/measured dialogue/)
})
test('real FFmpeg transition-only render preserves audio, frame clock and darkens at boundary, no HyperFrames install needed',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'studio-transition-'))
 try{
  const source=path.join(dir,'source.mp4'),planFile=path.join(dir,'source.plan.json'),output=path.join(dir,'out.mp4')
  execFileSync('ffmpeg',['-v','error','-y','-f','lavfi','-i','color=c=gray:s=320x320:r=24:d=6','-f','lavfi','-i','anullsrc=r=24000:cl=mono','-t','6','-c:v','libx264','-threads','1','-pix_fmt','yuv420p','-c:a','aac',source])
  fs.writeFileSync(planFile,JSON.stringify(timeline()))
  const p=await renderEditorial({source,planFile,output,cli:path.join(dir,'missing')})
  assert.equal(p.backend,'ffmpeg');assert.equal(p.frames,144);assert.equal(p.audioUnchanged,true);assert.equal(p.appliedTransitions.length,1)
  const samples=(file,t)=>execFileSync('ffmpeg',['-v','error','-ss',String(t),'-i',file,'-vf','scale=1:1,format=gray','-frames:v','1','-f','rawvideo','-'])[0]
  assert.ok(samples(output,2)<samples(source,2)-12);assert.ok(Math.abs(samples(output,3)-samples(source,3))<=3)
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
})
