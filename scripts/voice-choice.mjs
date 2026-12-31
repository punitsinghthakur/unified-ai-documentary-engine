import fs from 'node:fs';
export const modes=['auto','edge-madhur','edge-swara','kokoro','mithi-satvik','mithi-charvi','indic-male','indic-female'];
export const settings=()=>JSON.parse(fs.readFileSync(new URL('../voice.config.json',import.meta.url),'utf8'));
export function chooseVoice(story,manual=process.env.UNTOLD_VOICE,opts=settings()){
  const mode=manual && manual!=='config'?manual:story.voiceMode??opts.defaultMode;
  if(!modes.includes(mode))throw Error('Invalid voice selection: '+mode);
  if(mode==='kokoro')return {mode};
  if(mode.startsWith('mithi-'))return {mode,engine:'mithi',voice:mode,speaker:mode.slice(6),gender:mode.endsWith('charvi')?'female':'male'};
  if(mode.startsWith('indic-'))return {mode,engine:'indictts',voice:mode,gender:mode.slice(6)};

  const selected=mode==='auto'?opts.autoVoice:mode;
  if(!['edge-madhur','edge-swara'].includes(selected))throw Error('Invalid autoVoice');
  if(!/^[+-]\d{1,2}%$/.test(opts.rate)||!/^[+-]\d{1,2}Hz$/.test(opts.pitch))throw Error('Invalid Edge rate or pitch');
  return {mode,voice:selected==='edge-madhur'?'hi-IN-MadhurNeural':'hi-IN-SwaraNeural',rate:opts.rate,pitch:opts.pitch};
}
export class EdgeFailure extends Error {}
export async function runWithVoice(choice,compile){
  try{return await compile(choice.mode==='kokoro'?null:choice)}
  catch(e){
    if(choice.mode!=='auto'||!(e instanceof EdgeFailure))throw e;
    console.warn('Edge unavailable. Rebuilding entire story with Kokoro.',e.message);
    return compile(null);
  }
}
