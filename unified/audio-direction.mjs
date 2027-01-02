import registry from '../asset-library/registry.json' with {type:'json'}
const RATE=24000
export function validateAudioDirection(value){
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>!['mode','suspense','loudness'].includes(k))||value.mode!=='auto'||!['auto','off'].includes(value.suspense??'auto')||!['perceived','legacy'].includes(value.loudness??'perceived'))throw Error('Invalid audioDirection')
 return {mode:'auto',suspense:value.suspense??'auto',loudness:value.loudness??'perceived'}
}
export function planAudioDirection(s,seconds){
 const opt=validateAudioDirection(s.audioDirection),st=s.stylized
 if(!st||!Number.isFinite(seconds)||seconds<=0||!Array.isArray(s.lines)||!s.lines.length||s.lines.some((l,i,a)=>!Number.isFinite(l.start)||!Number.isFinite(l.end)||l.start<0||l.end<=l.start||l.end>seconds+1e-6||i>0&&l.start<a[i-1].end-1e-6))throw Error('Audio direction requires timed stylized 3D speech')
 const ambience=st.ambience??(st.set==='devgarh-house'?'room':s.weather==='rain'?'rain':s.lighting==='night'?'night':/forest|banyan|trail/.test(st.set)?'forest':'wind')
 if(!registry.ambience.includes(ambience))throw Error('Unregistered ambience')
 // An authored array, including [], is an explicit override. Never duplicate
 // library cues or infer sounds from arbitrary dialogue text.
 let events=st.effects?.map(e=>({...e,source:'authored'}))
 if(!events){
  const actions=st.cast.map(a=>a.action)
  const creature=st.cast.find(a=>a.look?.requiresModel)
  const cue=creature?.action==='walk'?{type:'rustle',at:'start',volume:.35}:creature?.action==='loom'?{type:'impact',line:0,volume:.35}:actions.includes('walk')?{type:'rustle',at:'start',volume:.22}:null
  events=cue?[{...cue,source:'auto'}]:[]
 }
 if(events.some(e=>!registry.effects.includes(e.type)))throw Error('Unregistered Foley cue')
 const suspicious=st.cast.some(a=>['fear','listen','loom'].includes(a.action)||a.look?.requiresModel)||st.director?.intent==='reveal'
 const gaps=[]
 if(opt.suspense==='auto'&&suspicious){
  for(let i=0;i<s.lines.length;i++){
   const a=s.lines[i].end+.055,b=(s.lines[i+1]?.start??seconds)-.055
   if(b-a>=.16)gaps.push({start:Math.max(a,b-.6),end:b,gain:.08})
  }
 }
 return {mode:opt.mode,ambience,ambienceSource:st.ambience===undefined?'auto':'authored',events,suspense:gaps,speech:s.lines.map(l=>({start:l.start,end:l.end}))}
}
// Pure window envelope: no speech samples modified. The fades prevent hard clicks.
export function suspenseGain(t,gaps){
 let gain=1
 for(const g of gaps)if(t>=g.start&&t<g.end){
  const weight=Math.min(1,(t-g.start)/.055,(g.end-t)/.055)
  gain=Math.min(gain,1-(1-g.gain)*weight)
 }
 return gain
}
export function speechDuck(t,lines){
 let gain=1
 for(const l of lines)if(t>=l.start-.06&&t<=l.end+.09){
  const weight=Math.min(1,(t-l.start+.06)/.06,(l.end+.09-t)/.09)
  gain=Math.min(gain,1-.78*Math.max(0,weight))
 }
 return gain
}
export function pcmFacts(pcm){
 let peak=0,clipped=0
 for(let i=0;i<pcm.length;i+=2){const a=Math.abs(pcm.readInt16LE(i));peak=Math.max(peak,a);if(a>=32767)clipped++}
 return {peakDbFS:20*Math.log10(Math.max(1,peak)/32768),fullScaleSamples:clipped,samples:pcm.length/2,sampleRate:RATE}
}
