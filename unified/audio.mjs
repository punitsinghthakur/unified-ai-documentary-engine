import {refinePerceived} from './perceived-loudness.mjs'
import {mixStylizedFoley} from './stylized-foley.mjs'
import {balanceDialogue} from './dialogue-level.mjs'
import {captionSegments} from './horror-captions.mjs'
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {hash} from './story.mjs'
import {prepareVoiceJobs} from './voice-cache.mjs'
export const run=(cmd,args)=>execFileSync(cmd,args,{maxBuffer:32000000})
export const ff=(...args)=>run('ffmpeg',['-loglevel','error','-y',...args])
export const cache='out/cache/'
// Canonical PCM speech-only stem: same balanced speech, duration and sample
// clock as final mix, before Foley. Only exported by explicit QA request.
export function speechWav(pcm){
 if(pcm.length%2)throw Error('Misaligned mono PCM')
 const h=Buffer.alloc(44)
 h.write('RIFF');h.writeUInt32LE(pcm.length+36,4);h.write('WAVEfmt ',8)
 h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(1,22)
 h.writeUInt32LE(24000,24);h.writeUInt32LE(48000,28)
 h.writeUInt16LE(2,32);h.writeUInt16LE(16,34);h.write('data',36);h.writeUInt32LE(pcm.length,40)
 return Buffer.concat([h,pcm])
}
export function narrate(doc,fps){
 const {jobs,stats:voiceCache}=prepareVoiceJobs(doc,process.env.STUDIO_VOICE_CACHE_REV||'')
 console.log('voiceCache',JSON.stringify(voiceCache))
 if(jobs.size){
  const file=cache+hash(JSON.stringify([...jobs]))+'.json'
  fs.writeFileSync(file,JSON.stringify([...jobs.values()]))
  for(const group of ['default','indic','chatterbox']){
   const batch=[...jobs.values()].filter(j=>(['indic','chatterbox'].includes(j[0])?j[0]:'default')===group)
   if(!batch.length)continue
   fs.writeFileSync(file,JSON.stringify(batch))
   execFileSync((group==='indic'?process.env.INDIC_PYTHON:group==='chatterbox'?process.env.CHATTERBOX_PYTHON:process.env.PYTHON)||'python',['unified/voice.py','batch',file],{stdio:'inherit'})
  }
 }
 // Decode every utterance first so the reference is the actual narrator in this render.
 const prepared=[],perceivedLines=new Set()
 for(const s of doc.scenes)for(const l of s.lines){
  const speed=Number(s.speed??1)
  if(!(speed>=.65&&speed<=1.5))throw Error('Invalid speed')
  const data=ff('-i',l.file,'-af','atempo='+speed,'-ar','24000','-ac','1','-f','s16le','-')
  if(data.length<2400)throw Error('Empty audio')
  if(s.studioAudio?.dialogueGain!==undefined)l.studioDialogueGain=s.studioAudio.dialogueGain
  if(s.audioDirection?.loudness==='perceived')perceivedLines.add(l)
  prepared.push({line:l,data})
 }
 const clips=new Map(refinePerceived(balanceDialogue(prepared),perceivedLines).map(({line,data})=>[line,data]))
 const rate=24000,pcm=[],subs=[],dry=process.env.STUDIO_QA_STEM==='1'?[]:null
 let offset=0
 for(const s of doc.scenes){
  let at=.16
  const samples=[]
  for(const l of s.lines){
   if(s.rig)at=Math.max(at,s.rig.speech[samples.length].start)
   const data=clips.get(l)
   l.start=at;l.end=at+data.length/(2*rate)
   samples.push([Math.round(at*rate),data])
   if(s.config.subtitles)for(const cap of s.horror?captionSegments(l):[l])subs.push({...cap,start:offset+cap.start,end:offset+cap.end})
   at=l.end+.32
  }
  s.cues=s.narration?.actions?.map(a=>({...a,at:Math.ceil(fps*s.lines[a.lineIndex].end)/fps,duration:a.duration??3}))??s.cues??[]
  s.frames=Math.ceil(fps*Math.max(at+(s.stylized?.tail??0),s.rig?s.duration:0,...s.cues.map(a=>a.at+a.duration)))
  const buf=Buffer.alloc(2*rate*s.frames/fps)
  for(const [i,data] of samples)data.copy(buf,i*2)
  s.envelope=Array.from({length:s.frames},(_,i)=>{
   let sum=0
   for(let j=i*rate/fps;j<(i+1)*rate/fps;j++)sum+=Math.abs(buf.readInt16LE(j*2))
   return Math.min(1,sum*fps/rate/1650)
  })
  if(s.stylized?.motionProfile==='contact-v3'){
   s.renderDuration=s.frames/fps
   s.familyVisemes=JSON.parse(execFileSync(process.env.PYTHON||'python',['unified/family_visemes.py'],{input:JSON.stringify([s,fps])}))
   if(s.familyVisemes.length!==s.frames)throw Error('Family viseme frame count mismatch')
  }
  if(s.actors.length)s.mouth=JSON.parse(execFileSync(process.env.PYTHON||'python',['unified/visemes.py'],{input:JSON.stringify([s,fps])}))
  if(dry)dry.push(buf)
  pcm.push(mixStylizedFoley(buf,s));offset+=s.frames/fps
 }
 const stamp=t=>new Date(Math.round(t*1000)).toISOString().slice(11,23).replace('.',',')
 return {voiceCache,audio:Buffer.concat(pcm),drySpeech:dry?Buffer.concat(dry):null,srt:subs.map((l,i)=>[i+1,stamp(l.start)+' --> '+stamp(l.end),l.text,''].join('\n')).join('\n')}
}
