// Scene-level parallelism never changes a scene's own pixels: each scene renders
// in its own page and clip. Pick two only when the host has room; the workflow
// already retries serially (completed scenes stay cached) if a dual render fails.
import os from 'node:os'
import {pathToFileURL} from 'node:url'
export function hostWorkers({cpus=os.availableParallelism(),ramBytes=os.totalmem(),scenes=2}={}){
 return cpus>=4&&ramBytes>=12*1024**3&&scenes>=2?2:1
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const {readFileSync}=await import('node:fs')
 console.log(hostWorkers({scenes:JSON.parse(readFileSync(process.argv[2],'utf8').replace(/^\uFEFF/,'')).scenes.length}))
}
