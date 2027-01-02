import {planAudioDirection,suspenseGain,speechDuck,pcmFacts} from './audio-direction.mjs'
// Original procedural, non-musical Foley. Deterministic per sample; same 24 kHz mono timeline.
const RATE=24000,MAX=32767;
const noise=i=>{let n=(i|0)^0x74a7d;n=Math.imul(n^(n>>>16),0x45d9f3b);n=Math.imul(n^(n>>>16),0x45d9f3b);return ((n^(n>>>16))>>>0)/2147483648-1};
const osc=(f,t)=>Math.sin(2*Math.PI*f*t);
const pulse=(t,a,decay,f)=>t<a?0:Math.exp(-(t-a)*decay)*osc(f,t-a);
function sound(type,t,idx){
 if(t<0||t>2.2)return 0;
 const n=noise(idx);
 switch(type){
  case 'knock':return [0,.38,.78].reduce((v,a)=>v+.52*pulse(t,a,21,100)+.22*pulse(t,a,38,215),0);
  case 'axe':return [0,.55,1.1].reduce((v,a)=>v+(t<a?0:Math.exp(-(t-a)*30)*(.42*n+.3*osc(125,t-a))),0);
  case 'chain':return [0,.13,.31,.58].reduce((v,a)=>v+.15*pulse(t,a,13,1250)+.11*pulse(t,a,13,1780),0);
  case 'creak':return .19*osc(73+t*140,t)*Math.sin(Math.PI*Math.min(1,t/1.5))*(t<1.5?1:0);
  case 'rustle':return .28*n*Math.sin(Math.PI*Math.min(1,t/1.8))*(t<1.8?1:0);
  case 'impact':return .58*pulse(t,0,5,54)+.18*pulse(t,0,12,100);
  default:return 0;
 }
}
export function mixStylizedFoley(pcm,s){
 const directed=!!s.audioDirection;
 if(!directed&&!s.stylized?.ambience&&!s.stylized?.effects?.length)return pcm;
 const out=Buffer.from(pcm),st=s.stylized,seconds=pcm.length/(2*RATE);
 const plan=directed?planAudioDirection(s,seconds):null,ambience=plan?.ambience??st.ambience;
 const events=(plan?.events??st.effects??[]).map(e=>({...e,start:e.at==='start'?.10:e.at==='end'?Math.max(0,s.lines.at(-1).end+.08):Math.max(0,s.lines[e.line].end+.03)}));
 let smooth=0;
 for(let i=0;i<pcm.length/2;i++){
  const t=i/RATE,voice=pcm.readInt16LE(i*2);
  smooth=.995*smooth+.005*Math.abs(voice)/MAX;
  const duck=1/(1+23*smooth),fade=Math.min(1,t/.10,(seconds-t)/.12);
  const wind=(noise(i)*.23+osc(38,t)*.08)*(0.5+.5*osc(.42,t));
  const cricket=osc(3100,t)*Math.max(0,osc(3.3,t))**11*.025;
  let effect=(ambience==='room'?wind*.14:ambience==='wind'?wind*.85:ambience==='rain'?(noise(i)*.28+noise(Math.floor(i/12))*.13)*.8:ambience==='night'||ambience==='forest'?wind*.55+cricket:0)*.09*fade;
  const hush=plan?suspenseGain(t,plan.suspense):1;effect*=hush;
  for(const e of events)effect+=sound(e.type,t-e.start,i)*(e.volume??.8)*.23*(e.source==='auto'?hush:1);
  let delta=Math.round(MAX*effect*duck*(plan?speechDuck(t,plan.speech):1)*(s.studioAudio?.sfxGain??1));
  // Rain is additive only within existing speech headroom; do not force peaks.
  if(directed){const ceiling=Math.floor(MAX*10**(-1/20));delta=delta>0?Math.min(delta,Math.max(0,ceiling-voice)):Math.max(delta,Math.min(0,-ceiling-voice));}
  else if(st.ambience==='rain')delta=delta>0?Math.min(delta,Math.max(0,32760-voice)):Math.max(delta,Math.min(0,-32760-voice));
  // Mix only within available headroom; speech itself is never compressed or lowered.
  out.writeInt16LE(Math.max(-32768,Math.min(32767,voice+delta)),i*2);
 }
 s.foleyPlan=events.map(e=>({type:e.type,start:e.start,volume:e.volume??.8}));
 if(plan)s.audioDirectionPlan={...plan,events:s.foleyPlan.map((e,i)=>({...e,source:events[i].source})),speechPcm:pcmFacts(pcm),mixedPcm:pcmFacts(out),sfxGain:s.studioAudio?.sfxGain??1};
 return out;
}
