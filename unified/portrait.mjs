import {drawWatermark} from './watermark.mjs'
// A separate portrait composition keeps existing landscape artwork in its native proportions.
export function renderFormat(quality='preview',ratio='16:9'){
 if(!['preview','full'].includes(quality))throw Error('Quality must be preview or full')
 if(!['16:9','9:16','1:1'].includes(ratio))throw Error('Screen ratio must be 16:9, 9:16 or 1:1')
 const full=quality==='full',portrait=ratio==='9:16'
 if(ratio==='1:1')return {w:full?1080:540,h:full?1080:540,fps:full?24:12,portrait:false,square:true}
 return {w:portrait?(full?1080:540):(full?1280:640),h:portrait?(full?1920:960):(full?720:360),fps:full?24:12,portrait}
}
export function stageSize(w,h){
 if(h<w)return {w,h}
 const stageWidth=w>=1080?1920:960
 return {w:stageWidth,h:stageWidth*9/16}
}
export function imageRect(iw,ih,x,y,w,h,cover=false){
 if(!(iw>0&&ih>0&&w>0&&h>0))throw Error('Invalid image bounds')
 const k=(cover?Math.max:Math.min)(w/iw,h/ih)
 return [x+(w-iw*k)/2,y+(h-ih*k)/2,iw*k,ih*k]
}
export function wrapLines(text,width,measure){
 const lines=[]
 let row=''
 for(const word of String(text??'').trim().split(/\s+/u).filter(Boolean)){
  if(row&&measure(row+' '+word)>width){lines.push(row);row=''}
  if(measure(word)>width){
   if(row){lines.push(row);row=''}
   for(const {segment} of new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(word)){
    if(row&&measure(row+segment)>width){lines.push(row);row=''}
    row+=segment
   }
  }else row+=(row?' ':'')+word
 }
 if(row)lines.push(row)
 return lines
}
// All overlay geometry uses a 1080x1920 reference canvas. The main text
// column avoids the bottom and right-hand regions commonly covered by reel controls.
export function composePortrait(output,stage,{s,meta,img,still,archive,line,i,fps,p}){
 const c=output.getContext('2d')
 c.save();c.scale(output.width/1080,output.height/1920)
 const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
 const drawImage=(source,x,y,w,h,cover=false)=>c.drawImage(source,...imageRect(source.width,source.height,x,y,w,h,cover))
 const textBlock=(text,x,y,w,h,maxSize,color,{center=false,minSize=18}={})=>{
  let size=maxSize,lines,step
  do{
   c.font='bold '+size+'px "Noto Sans Devanagari", sans-serif'
   lines=wrapLines(text,w,t=>c.measureText(t).width)
   step=size*1.3
   if(lines.length*step<=h||size<=minSize)break
   size-=2
  }while(true)
  // Fit even unusually long text rather than clipping or silently dropping words.
  if(lines.length*step>h)step=h/Math.max(1,lines.length)
  c.fillStyle=color;c.textAlign=center?'center':'left';c.textBaseline='middle'
  lines.forEach((row,j)=>c.fillText(row,center?x+w/2:x,y+step*(j+.5),w))
 }
 rect(0,0,1080,1920,'#101d29')
 const photograph=still||archive
 const needsWide=!!(s.history||s.actors?.length||s.map||s.steps||s.rig)
 if(!photograph){
  if(needsWide){
   // Reframe maps, people and other wide compositions without cutting information.
   c.save();c.filter='blur(34px)';drawImage(stage,-50,-50,1180,2020,true);c.restore()
   rect(0,0,1080,1920,'#07121fc9')
   const bounds=imageRect(stage.width,stage.height,28,420,1024,680)
   rect(bounds[0]-3,bounds[1]-3,bounds[2]+6,bounds[3]+6,'#9e8768')
   c.drawImage(stage,...bounds)
  }else{
   // Scenic material fills the mobile viewport without stretching.
   drawImage(stage,0,0,1080,1920,true)
  }
 }else{
  // Archive photos remain intact; no blurred copies, crop or synthetic animation.
  drawImage(img,66,400,948,610)
 }
 const shade=c.createLinearGradient(0,0,0,1920)
 for(const [at,color] of [[0,'#07121ff5'],[.23,'#07121f18'],[.58,'#07121f00'],[.74,'#07121fda'],[1,'#07121ff8']])shade.addColorStop(at,color)
 rect(0,0,1080,1920,shade)
 rect(72,190,6,75,'#f1b667')
 textBlock(s.chapter||meta?.title||s.location||'',96,185,818,174,62,'#fff3d8')
 if(still){
  textBlock('Bundesarchiv Bild 183-H1216-0500-002 · Heinrich Hoffmann · CC BY-SA 3.0 DE',76,1030,842,94,27,'#c3ced7')
  textBlock('creativecommons.org/licenses/by-sa/3.0/de/',76,1124,842,56,24,'#c3ced7')
 }else if(archive){
  textBlock(archive.caption,76,1020,842,116,42,'#f3ede3')
  const contextual=archive.contextual===true||!archive.date.startsWith(String(s.history.year))
  const credit=[contextual?'कालखंड का संदर्भ':'',archive.credit,archive.license,archive.license.startsWith('CC BY-SA')?archive.licenseUrl.replace(/^https:\/\//,''):''].filter(Boolean).join(' · ')
  textBlock(credit,76,1136,842,150,26,'#c3ced7')
 }else if(meta?.kind==='documentary'){
  const note=s.history?(img?'AI पुनर्निर्माण  •  मूल फ़ुटेज नहीं':'दृश्य पुनर्निर्माण  •  मूल फ़ुटेज नहीं'):'सांकेतिक पुनर्निर्माण  •  समीक्षा प्रति'
  textBlock(note,76,352,842,64,30,'#f3c18a')
 }
 if(s.environment==='highlands'&&s.mode==='hybrid'){
  rect(76,1230,842,4,'#ffffff66');rect(76,1230,842*p,4,'#f1b667')
  textBlock(s.location||'',76,1160,842,65,38,'white')
 }
 if(line&&s.config?.subtitles){
  rect(54,1300,884,296,'#07121fd9')
  textBlock(line.text,80,1316,832,264,48,'#ffffff',{center:true,minSize:20})
 }
 if(s.history){
  c.globalAlpha=Math.max(0,1-Math.min(s.startSeconds===0?fps:i,s.frames-1-i)/Math.max(1,fps*.15))
  rect(0,0,1080,1920,'#091522')
 }
 c.restore()
 drawWatermark(output,s.config?.watermark,(s.startSeconds??0)+i/fps)
 return output.toDataURL('image/jpeg',.935).split(',')[1]
}
