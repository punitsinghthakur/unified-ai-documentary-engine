// Explicit manual Chatterbox selection follows the integration sample's natural speed.
// Story-defined speed remains available when manual voice selection is "original".
export function applyManualChatterboxSpeed(doc,override='original'){
 if(!/^chatterbox:(documentary|neutral|suspense)$/.test(override))return false
 let active=false
 for(const s of doc.scenes){
  if(s.lines.some(l=>l.voice.startsWith('chatterbox:'))){
   s.speed=1
   active=true
  }
 }
 return active
}
export function shouldRetimePilot(seconds,natural){
 return !natural&&(seconds<60||seconds>90)
}

// V2 runtime narrator override. Preserve authored secondary speakers and their distinct voices.
export function applyNarratorOverride(doc,override='original'){
 if(override==='original')return
 if(!/^chatterbox:(documentary|neutral|suspense)$/.test(override))throw Error('Invalid narrator override')
 for(const s of doc.scenes)for(const l of s.lines)
  if(!l.speaker||/^(narrator|narration|वाचक|कथावाचक|सूत्रधार)$/iu.test(l.speaker.trim()))l.voice=override
}
