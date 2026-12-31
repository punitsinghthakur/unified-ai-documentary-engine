import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {RATE} from './native-narration.mjs';
const bridge=fileURLToPath(new URL('./hindi/synthesize.py',import.meta.url));
function synth(lines,choice){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'untold-hindi-'));
 try{
  const jobs=lines.map((text,i)=>({text,out:path.join(dir,i+'.wav'),speaker:choice.speaker,gender:choice.gender}));
  const spec=path.join(dir,'jobs.json');fs.writeFileSync(spec,JSON.stringify({engine:choice.engine,jobs}));
  const python=process.env[choice.engine==='mithi'?'UNTOLD_MITHI_PYTHON':'UNTOLD_INDIC_PYTHON']||'python3';
  execFileSync(python,[bridge,spec],{timeout:300000,stdio:'inherit'});
  return jobs.map(job=>{
   const b=execFileSync('ffmpeg',['-v','error','-i',job.out,'-ac','1','-ar',String(RATE),'-f','f32le','pipe:1'],{maxBuffer:32*1024*1024,timeout:30000});
   if(!b.length||b.length%4)throw Error('Invalid local Hindi waveform');
   return new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length));
  });
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
}
export function localHindiNarrator(choice,generate=synth){
 return {unsupported:new Set(),release(){},async renderStorytelling(lines){
  const samples=await generate(lines,choice);
  if(samples.length!==lines.length)throw Error('Missing local Hindi line audio');
  const gap=Math.round(.24*RATE),lead=Math.round(.10*RATE),tail=Math.round(.12*RATE);
  const length=lead+tail+samples.reduce((n,a)=>n+a.length,0)+gap*Math.max(0,lines.length-1);
  const audio=new Float32Array(length),statements=[];let offset=lead;
  for(const [i,a] of samples.entries()){
   if(!(a instanceof Float32Array)||!a.length||!a.every(Number.isFinite)||!a.some(x=>Math.abs(x)>1e-5))throw Error('Empty, silent or invalid local Hindi line');
   audio.set(a,offset);statements.push({lineIndex:i,text:lines[i],start:offset/RATE,end:(offset+a.length)/RATE});offset+=a.length+gap;
  }
  return {audio,statements};
 }};
}
