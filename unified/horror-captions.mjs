// Short captions are evenly aligned to measured speech duration.
// Word-level timestamps are not supplied by the TTS adapter, so this is an approximation.
export function captionSegments(line,maxWords=6){
 const words=line.text.trim().split(/\s+/u)
 if(!words.length||!(line.end>line.start))return []
 const chunks=[]
 for(let i=0;i<words.length;){
  const remaining=words.length-i
  const n=remaining<=maxWords+1?remaining:maxWords
  chunks.push({text:words.slice(i,i+n).join(' '),start:line.start+(line.end-line.start)*i/words.length,end:line.start+(line.end-line.start)*(i+n)/words.length})
  i+=n
 }
 return chunks
}
export function activeCaption(lines,t){for(const l of lines){if(l.start<=t&&t<l.end)return captionSegments(l).find(c=>c.start<=t&&t<c.end)}}
