import {spawnSync} from 'node:child_process'
const narrator=l=>!l.speaker||/^(narrator|narration|वाचक|कथावाचक|सूत्रधार)$/iu.test(l.speaker.trim())
// EBU R128 / BS.1770 integrated loudness and true peak from the existing FFmpeg.
// Measurement only: no automatic loudnorm filter output or narrator compression.
function measure(args,input){
 const p=spawnSync('ffmpeg',['-hide_banner','-nostats',...args,'-af','loudnorm=I=-23:TP=-1.5:LRA=7:print_format=json','-f','null','-'],{input,encoding:'utf8',maxBuffer:4*1024*1024,timeout:120000})
 if(p.error||p.status!==0)throw Error('FFmpeg loudness measurement failed: '+String(p.error??p.stderr).slice(-500))
 const m=p.stderr.match(/\{\s*"input_i"[\s\S]*?\}/g)?.at(-1)
 if(!m)throw Error('Missing FFmpeg loudnorm measurement')
 const q=JSON.parse(m),lufs=Number(q.input_i),truePeak=Number(q.input_tp)
 return {lufs:Number.isFinite(lufs)?lufs:null,truePeakDbTP:Number.isFinite(truePeak)?truePeak:null}
}
export const measurePcm=pcm=>measure(['-f','s16le','-ar','24000','-ac','1','-i','pipe:0'],pcm)
export const measureEncoded=file=>measure(['-i',file,'-map','0:a:0'])
export function refinePerceived(entries,optedLines,measureLine=measurePcm){
 if(!optedLines.size)return entries
 const measured=new Map()
 for(const e of entries)if((optedLines.has(e.line)||narrator(e.line))&&e.data.length>=.4*48000)measured.set(e.line,measureLine(e.data))
 const refs=entries.filter(e=>narrator(e.line)&&measured.get(e.line)?.lufs!==null&&measured.has(e.line)).map(e=>measured.get(e.line).lufs).sort((a,b)=>a-b)
 const mid=Math.floor(refs.length/2),target=refs.length?refs.length%2?refs[mid]:(refs[mid-1]+refs[mid])/2:null
 return entries.map(e=>{
  if(!optedLines.has(e.line))return e
  const l=e.line,pre=measured.get(l)
  const expected=target===null?null:target+20*Math.log10(Math.max(.00001,l.studioDialogueGain??1))
  if(!pre||pre.lufs===null||pre.truePeakDbTP===null||target===null||narrator(l)){
   l.perceivedLevel={method:'legacy-rms',reason:narrator(l)?'narrator-preserved':'short-or-unreliable-line-or-no-reference',before:pre??null,after:pre??null,targetLufs:expected,gainDb:0}
   return e
  }
  // Retain already balanced RMS voice; refine by no more than ±3 dB. Limit
  // positive gain using measured true-peak headroom. Never alter tempo.
  const desired=Math.max(-3,Math.min(3,expected-pre.lufs))
  const gainDb=desired>0?Math.max(0,Math.min(desired,-1.5-pre.truePeakDbTP)):desired
  const scale=10**(gainDb/20),out=Buffer.alloc(e.data.length)
  for(let i=0;i<out.length;i+=2)out.writeInt16LE(Math.max(-32760,Math.min(32760,Math.round(e.data.readInt16LE(i)*scale))),i)
  const after=measureLine(out)
  l.perceivedLevel={method:'ebu-r128-bounded',before:pre,after,targetLufs:expected,gainDb,matched:after.lufs!==null&&Math.abs(after.lufs-expected)<=2}
  return {line:l,data:out}
 })
}
