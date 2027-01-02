import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {measureEncoded} from './perceived-loudness.mjs'
// One constant gain for the entire directed episode when speech is so loud that
// the delivered AAC would reach 0 dBTP, which fails QA after the whole video is
// rendered. Measured on a real encode with the delivery settings. No limiter:
// voices, pauses and relative levels are preserved; safe audio is untouched.
export const SAFE_TRUE_PEAK=-.3
export const TARGET_TRUE_PEAK=-1
export function encodedPeak(pcm){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'studio-headroom-')),file=path.join(dir,'mix.m4a')
 try{
  execFileSync('ffmpeg',['-v','error','-y','-f','s16le','-ar','24000','-ac','1','-i','pipe:0','-c:a','aac',file],{input:pcm,maxBuffer:8*1024*1024})
  return measureEncoded(file)
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
}
const fullScale=pcm=>{for(let i=0;i<pcm.length;i+=2)if(Math.abs(pcm.readInt16LE(i))>=32767)return true;return false}
export function applyMixHeadroom(audio,drySpeech=null,measure=encodedPeak){
 if(!Buffer.isBuffer(audio)||audio.length===0||audio.length%2||drySpeech!==null&&(!Buffer.isBuffer(drySpeech)||drySpeech.length!==audio.length))throw Error('Invalid mix/stem PCM')
 const measured=pcm=>{
  const m=measure(pcm)
  if(!Number.isFinite(m?.lufs)||!Number.isFinite(m?.truePeakDbTP))throw Error('Directed audio headroom measurement is unavailable')
  return m
 }
 const before=measured(audio),risky=(pcm,m)=>m.truePeakDbTP>SAFE_TRUE_PEAK||fullScale(pcm)
 if(!risky(audio,before))return {audio,drySpeech,report:{applied:false,gainDb:0,before}}
 const scale=(pcm,k)=>{const out=Buffer.alloc(pcm.length);for(let i=0;i<pcm.length;i+=2)out.writeInt16LE(Math.round(pcm.readInt16LE(i)*k),i);return out}
 let gainDb=Math.min(-.5,TARGET_TRUE_PEAK-before.truePeakDbTP),out,after
 // Always rescale the original PCM, so repeated passes add no rounding loss.
 for(let pass=0;pass<4;pass++){
  out=scale(audio,10**(gainDb/20));after=measured(out)
  if(!risky(out,after))return {audio:out,drySpeech:drySpeech?scale(drySpeech,10**(gainDb/20)):drySpeech,report:{applied:true,gainDb,before,after,attempts:pass+1}}
  gainDb+=Math.min(-.5,TARGET_TRUE_PEAK-after.truePeakDbTP)
 }
 throw Error("Directed audio remains above safe true peak after four full-mix attempts: "+JSON.stringify({before,after}))
}
