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
