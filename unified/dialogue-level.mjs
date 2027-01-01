// Match supporting voices to the main narrator after resampling and tempo adjustment.
// Gated 20 ms RMS ignores pauses; soft limiting prevents gain-induced digital clipping.
const WINDOW=480, FULL=32768, CEILING=FULL*10**(-1/20), KNEE=CEILING*.8;
const db=rms=>20*Math.log10(Math.max(rms,1)/FULL);
function activeWindows(data){
 const windows=[];
 for(let start=0;start<data.length/2;start+=WINDOW){
  const end=Math.min(start+WINDOW,data.length/2);
  let sum=0;
  for(let i=start;i<end;i++){const v=data.readInt16LE(i*2);sum+=v*v}
  windows.push({start,end,power:sum/(end-start)});
 }
 const peak=Math.max(0,...windows.map(w=>w.power));
 const threshold=Math.max(FULL**2*10**(-55/10),peak*.01);
 return windows.filter(w=>w.power>=threshold);
}
function limit(v){
 const a=Math.abs(v);
 return a<=KNEE?v:Math.sign(v)*(KNEE+(CEILING-KNEE)*Math.tanh((a-KNEE)/(CEILING-KNEE)));
}
function rms(data,windows,gain=1,limited=false){
 let sum=0,n=0;
 for(const {start,end} of windows)for(let i=start;i<end;i++){
  const raw=data.readInt16LE(i*2)*gain,v=limited?limit(raw):raw;
  sum+=v*v;n++;
 }
 return n?Math.sqrt(sum/n):0;
}
const isNarrator=line=>!line.speaker||/^(narrator|narration|वाचक|कथावाचक|सूत्रधार)$/iu.test(line.speaker.trim());
// Input entries share their line objects with the render plan. Never modify narrator PCM.
export function balanceDialogue(entries){
 const measured=entries.map(({line,data})=>{
  const windows=activeWindows(data);
  return {line,data,windows,before:rms(data,windows)};
 });
 const refs=measured.filter(e=>isNarrator(e.line)&&e.before>0).map(e=>db(e.before)).sort((a,b)=>a-b);
 if(!refs.length)return entries;
 const mid=Math.floor(refs.length/2),targetDb=refs.length%2?refs[mid]:(refs[mid-1]+refs[mid])/2;
 
 return measured.map(({line,data,windows,before})=>{
  const narrator=isNarrator(line);
  const gainMultiplier=line.studioDialogueGain??1;
  const desiredDb=targetDb+20*Math.log10(Math.max(gainMultiplier,.00001));
  const target=FULL*10**(desiredDb/20);
  if(narrator||!before){
   line.audioLevel={role:narrator?'narrator':'dialogue',beforeDb:db(before),afterDb:db(before),targetDb,gainDb:0,matched:Math.abs(db(before)-targetDb)<=2};
   return {line,data};
  }
  // Solve for gain using the same limiter that will be used to write the PCM.
  // Cap gain at +30 dB; flag lines that cannot hit the target rather than over-amplify noise.
  let lo=0,hi=gainMultiplier===0?0:10**(30/20);
  for(let i=0;i<20;i++){
   const m=(lo+hi)/2;
   if(rms(data,windows,m,true)<target)lo=m;else hi=m;
  }
  const gain=(hi+lo)/2,out=Buffer.alloc(data.length);
  for(let i=0;i<data.length;i+=2)out.writeInt16LE(Math.round(limit(data.readInt16LE(i)*gain)),i);
  const afterDb=db(rms(out,windows));
  line.audioLevel={role:'dialogue',beforeDb:db(before),afterDb,targetDb:desiredDb,gainDb:20*Math.log10(Math.max(gain,.00001)),matched:gainMultiplier===0||Math.abs(afterDb-desiredDb)<=2};
  if(!line.audioLevel.matched)console.warn('Dialogue loudness outside 2 dB target:',line.speaker,line.audioLevel);
  return {line,data:out};
 });
}
