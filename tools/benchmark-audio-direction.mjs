// Re-edit the authorized previous studio render and speech-only stem without
// re-synthesizing narration or re-rendering the underlying 3D frames. The
// CI production workflow separately exercises the full narration/render path.
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {parse} from '../unified/story.mjs'
import {mixStylizedFoley} from '../unified/stylized-foley.mjs'
import {refinePerceived,measureEncoded,measurePcm} from '../unified/perceived-loudness.mjs'
import {pcmFacts} from '../unified/audio-direction.mjs'
const [source,oldPlan,stem,target,outdir]=process.argv.slice(2)
if(!outdir)throw Error('Usage: node tools/benchmark-audio-direction.mjs SOURCE.mp4 SOURCE.plan.json SOURCE.speech.wav TARGET.json OUTPUT_DIR')
fs.mkdirSync(outdir,{recursive:true})
const doc=JSON.parse(fs.readFileSync(oldPlan)),planned=parse(fs.readFileSync(target,'utf8'))
assert.equal(doc.scenes.length,planned.scenes.length)
const run=(cmd,args)=>execFileSync(cmd,args,{maxBuffer:64*1024*1024,timeout:180000})
const fps=Number(JSON.parse(run('ffprobe',['-v','error','-select_streams','v:0','-show_entries','stream=avg_frame_rate','-of','json',source])).streams[0].avg_frame_rate.split('/')[0])
assert.ok([12,24,30].includes(fps))
const hash=b=>createHash('sha256').update(b).digest('hex')
const original=run('ffmpeg',['-v','error','-i',stem,'-ar','24000','-ac','1','-f','s16le','-'])
assert.equal(original.length,doc.scenes.reduce((n,s)=>n+s.frames/fps*48000,0))
const begin=performance.now(),entries=[],opted=new Set(),legacy=[],directed=[]
for(const [i,s] of doc.scenes.entries()){
 const next=planned.scenes[i],offset=Math.round(s.startSeconds*24000)
 assert.deepEqual(s.lines.map(l=>[l.speaker,l.text,l.voice]),next.lines.map(l=>[l.speaker,l.text,l.voice]))
 const dry=original.subarray(offset*2,(offset+s.frames*24000/fps)*2)
 legacy.push(mixStylizedFoley(dry,structuredClone(s)))
 for(const l of s.lines){
  const a=offset+Math.round(l.start*24000),b=offset+Math.round(l.end*24000),data=original.subarray(a*2,b*2)
  entries.push({line:l,data,offset:a});if(next.audioDirection?.loudness==='perceived')opted.add(l)
 }
}
const adjusted=refinePerceived(entries,opted),updated=Buffer.from(original)
for(const [i,e] of adjusted.entries()){
 const old=entries[i];assert.equal(e.data.length,old.data.length)
 if(!e.line.speaker)assert.deepEqual(e.data,old.data)
 e.data.copy(updated,old.offset*2)
}
for(const [i,s] of doc.scenes.entries()){
 const next=planned.scenes[i],offset=Math.round(s.startSeconds*24000)
 for(const k of ['audioDirection','editorialTransition','editorial'])if(next[k])s[k]=next[k]
 for(const k of ['ambience','effects']){if(next.stylized[k]===undefined)delete s.stylized[k];else s.stylized[k]=next.stylized[k]}
 directed.push(mixStylizedFoley(updated.subarray(offset*2,(offset+s.frames*24000/fps)*2),s))
}
const pcm=Buffer.concat(directed),oldMix=Buffer.concat(legacy),newFile=path.join(outdir,'remixed.mp4'),planFile=path.join(outdir,'remixed.plan.json')
assert.equal(pcm.length,original.length)
assert.equal(pcmFacts(pcm).fullScaleSamples,0)
const rms=b=>Math.sqrt(Array.from({length:b.length/2},(_,i)=>b.readInt16LE(i*2)**2).reduce((v,n)=>v+n,0)/Math.max(1,b.length/2))/32768
const gaps=doc.scenes.flatMap((s,index)=>(s.audioDirectionPlan?.suspense??[]).map(g=>{
 const a=Math.round((s.startSeconds+g.start+.055)*24000)*2,b=Math.round((s.startSeconds+g.end-.055)*24000)*2
 return {scene:index,start:g.start,end:g.end,legacyRms:rms(oldMix.subarray(a,b)),directedRms:rms(pcm.subarray(a,b))}
}))
fs.writeFileSync(path.join(outdir,'remixed.pcm'),pcm)
fs.writeFileSync(planFile,JSON.stringify(doc,null,2))
run('ffmpeg',['-v','error','-y','-i',source,'-f','s16le','-ar','24000','-ac','1','-i',path.join(outdir,'remixed.pcm'),'-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-movflags','+faststart',newFile])
const report={scope:'actual prior balanced speech stem and preserved video; no new TTS or 3D rendering',sourceSha256:hash(fs.readFileSync(source)),duration:pcm.length/48000,fps,narratorUnchanged:true,speechTimingUnchanged:true,sourceLoudness:measureEncoded(source),outputLoudness:measureEncoded(newFile),speechPcm:pcmFacts(updated),mixPcm:pcmFacts(pcm),lines:doc.scenes.flatMap(s=>s.lines.map(l=>({speaker:l.speaker??'narrator',level:l.perceivedLevel}))),audioPlans:doc.scenes.map(s=>s.audioDirectionPlan),gaps,wallMs:performance.now()-begin}
fs.writeFileSync(path.join(outdir,'audio-benchmark.json'),JSON.stringify(report,null,2))
console.log(JSON.stringify({duration:report.duration,sourceLoudness:report.sourceLoudness,outputLoudness:report.outputLoudness,mixPcm:report.mixPcm,lines:report.lines,gaps:report.gaps,wallMs:report.wallMs}))
