// Bounded scene concurrency; completion order never changes the timeline.
import fs from 'node:fs'
import os from 'node:os'
export function workerCount(value='1'){
 const n=Number(value)
 if(!Number.isInteger(n)||n<1||n>4)throw Error('RENDER_WORKERS must be 1–4; default 1 for low-spec hardware')
 return n
}
export async function runSceneQueue(count,workers,render){
 workers=workerCount(workers)
 let next=0,failure
 const results=new Array(count)
 await Promise.all(Array.from({length:Math.min(workers,count)},async()=>{
  while(!failure){
   const index=next++
   if(index>=count)return
   try{results[index]=await render(index)}catch(e){failure??=e;return}
  }
 }))
 if(failure)throw failure
 return results
}
export function processTreeRssKiB(){
 const all=[]
 try{for(const p of fs.readdirSync('/proc').filter(s=>/^\d+$/.test(s)))try{
  const status=fs.readFileSync('/proc/'+p+'/status','utf8')
  all.push({pid:Number(p),ppid:Number(status.match(/^PPid:\s+(\d+)/m)?.[1]),kb:Number(status.match(/^VmRSS:\s+(\d+)/m)?.[1]??0)})
 }catch{}}catch{return null}
 const ids=new Set([process.pid]);let change=true
 while(change){const n=ids.size;for(const p of all)if(ids.has(p.ppid))ids.add(p.pid);change=ids.size!==n}
 return all.filter(p=>ids.has(p.pid)).reduce((n,p)=>n+p.kb,0)
}
export function monitorRss(){
 let peak=processTreeRssKiB()
 const sample=()=>{const x=processTreeRssKiB();if(x!==null)peak=Math.max(peak??0,x)}
 const timer=setInterval(sample,400);timer.unref()
 return {stop(){clearInterval(timer);sample();return peak}}
}
// Gate a second worker on *wall time*, decoded pixels and conservative RAM
// headroom, not on an overlapping per-frame median.
export function recommendWorkers(serial,parallel,{cpus=os.availableParallelism(),ramBytes=os.totalmem()}={}){
 const maxRssKiB=Math.min(8*1024*1024,Math.floor(ramBytes*.60/1024))
 const speedup=serial?.wallMs>0&&parallel?.wallMs>0?serial.wallMs/parallel.wallMs:null
 const reason=(!serial?.decoded||!parallel?.decoded)?'render-incomplete':
  (!Array.isArray(serial.frameDigests)||!serial.frameDigests.length||JSON.stringify(serial.frameDigests)!==JSON.stringify(parallel.frameDigests))?'decoded-frame-mismatch':
  cpus<4?'fewer-than-four-cpus':
  !Number.isFinite(parallel.peakTreeRssKiB)||parallel.peakTreeRssKiB>maxRssKiB?'memory-budget':
  !Number.isFinite(speedup)||speedup<1.10?'speedup-below-10-percent':'matched-frames-and-throughput'
 return {workers:reason==='matched-frames-and-throughput'?2:1,reason,speedup,maxRssKiB}
}
