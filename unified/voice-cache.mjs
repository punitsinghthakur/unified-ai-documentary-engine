// Separate raw synthesized speech from rendered frames, mix/tempo and PCM.
// Persistent caching is opt-in; legacy local filenames stay unchanged.
import fs from 'node:fs'
import path from 'node:path'
import {hash,parse} from './story.mjs'
import {applyNarratorOverride} from './voice-profile.mjs'
export const persistentVoiceDir='out/voice-cache'
export function voiceInput(scene,line){
 const [engine,voice]=line.voice.split(':')
 const text=Object.entries(scene.pronunciation??{}).reduce((v,[k,w])=>v.replaceAll(k,w),line.text)
 return [engine,voice,text]
}
export function voiceFile(scene,line,revision=''){
 if(revision&&!/^[a-f0-9]{64}$/.test(revision))throw Error('Invalid voice cache revision')
 const [engine,voice,text]=voiceInput(scene,line)
 // Only the standard, repository-controlled engines are eligible; custom
 // Indic model directories have no pinned identity in this workflow.
 const persistent=!!revision&&['chatterbox','mithi','kokoro'].includes(engine)
 const parts=[engine,voice,text,engine==='chatterbox'?'hi-449843a-v1':1]
 if(persistent)parts.push('speech-v1',revision,engine==='chatterbox'?process.env.CHATTERBOX_THREADS||'2':'')
 return {engine,voice,text,persistent,file:path.join(persistent?persistentVoiceDir:'out/cache',hash(JSON.stringify(parts))+'.wav')}
}
export function hasVoice(file){
 // Synthesis is validated before publishing. Reject missing, empty or truncated
 // RIFF headers before attempting to decode; ffmpeg still validates every hit.
 try{
  const size=fs.statSync(file).size
  if(size<44)return false
  const fd=fs.openSync(file,'r'),head=Buffer.alloc(12),chunk=Buffer.alloc(8)
  try{
   if(fs.readSync(fd,head,0,12,0)!==12||head.toString('ascii',0,4)!=='RIFF'||head.toString('ascii',8,12)!=='WAVE')return false
   const end=head.readUInt32LE(4)+8
   if(end>size||end<44)return false
   let fmt=false,data=false,offset=12
   for(let n=0;n<128&&offset+8<=end;n++){
    if(fs.readSync(fd,chunk,0,8,offset)!==8)return false
    const id=chunk.toString('ascii',0,4),length=chunk.readUInt32LE(4)
    if(offset+8+length>end)return false
    if(id==='fmt '&&length>=16)fmt=true
    if(id==='data'&&length>0)data=true
    if(fmt&&data)return true
    offset+=8+length+(length%2)
   }
   return false
  }finally{fs.closeSync(fd)}
 }catch(e){if(e.code==='ENOENT')return false;throw e}
}
export function prepareVoiceJobs(doc,revision=''){
 if(revision)fs.mkdirSync(persistentVoiceDir,{recursive:true})
 fs.mkdirSync('out/cache',{recursive:true})
 const jobs=new Map(),seen=new Set()
 let hits=0,eligible=0
 for(const s of doc.scenes)for(const l of s.lines){
  const {engine,voice,text,persistent,file}=voiceFile(s,l,revision)
  l.spokenText=text;l.file=file
  if(seen.has(file))continue
  seen.add(file)
  if(persistent)eligible++
  // Preserve legacy behavior for existing local audio (including custom WAV).
  if(persistent?hasVoice(file):fs.existsSync(file)){hits++;continue}
  if(persistent&&fs.existsSync(file))fs.rmSync(file)
  jobs.set(file,[engine,voice,text,file])
 }
 return {jobs,stats:{unique:seen.size,hits,misses:jobs.size,persistentEligible:eligible,mode:revision?'persistent':'local'}}
}
// Exact effective voice/text signature, independent of camera, FPS, titles,
// aspect ratio and graphics. Rig-planned stories retain a raw-file key.
export function speechSignature(raw,override='original'){
 const input=JSON.parse(raw)
 if(input.scenes?.some(s=>s.background?.startsWith('bg_')&&s.speech))return hash(JSON.stringify([raw,override]))
 const doc=parse(raw)
 applyNarratorOverride(doc,override)
 const lines=doc.scenes.flatMap(s=>s.lines.map(l=>JSON.stringify(voiceInput(s,l))))
 return hash(JSON.stringify([...new Set(lines)].sort()))
}
