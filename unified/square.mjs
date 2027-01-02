import {drawWatermark} from './watermark.mjs'
import {imageRect,wrapLines} from './portrait.mjs'
// 1:1 composition for landscape-authored 2D/hybrid/historical scenes. The full
// 16:9 stage stays visible between title and caption bands; nothing is stretched.
export const SQUARE_AREAS=Object.freeze({title:[64,40,952,104],stage:[0,164,1080,608],note:[64,784,952,48],caption:[48,842,984,206]})
export function composeSquare(output,stage,{s,meta,img,still,archive,line,i,fps,p}){
 const c=output.getContext('2d');c.save();c.scale(output.width/1080,output.height/1080)
 const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
 const draw=(source,x,y,w,h,cover)=>c.drawImage(source,...imageRect(source.width,source.height,x,y,w,h,cover))
 const block=(text,[x,y,w,h],max,color,center=false)=>{
  let size=max,rows
  for(;;size-=2){c.font='bold '+size+'px "Noto Sans Devanagari", sans-serif';rows=wrapLines(text,w,v=>c.measureText(v).width);if(rows.length*size*1.3<=h||size<=18)break}
  const step=Math.min(size*1.3,h/Math.max(1,rows.length)),top=y+(h-step*rows.length)/2
  c.fillStyle=color;c.textAlign=center?'center':'left';c.textBaseline='middle'
  rows.forEach((row,j)=>c.fillText(row,center?x+w/2:x,top+step*(j+.5),w))
 }
 const {title,stage:[sx,sy,sw,sh],note,caption}=SQUARE_AREAS,photo=still||archive
 rect(0,0,1080,1080,'#101d29')
 if(photo)draw(img,sx+40,sy,sw-80,sh)
 else{
  c.save();c.filter='blur(28px)';draw(stage,-40,-40,1160,1160,true);c.restore()
  rect(0,0,1080,1080,'#07121fc9');draw(stage,sx,sy,sw,sh)
 }
 rect(44,title[1]+22,6,60,'#f1b667')
 block(s.chapter||meta?.title||s.location||'',title,48,'#fff3d8')
 if(still)block('Bundesarchiv Bild 183-H1216-0500-002 · Heinrich Hoffmann · CC BY-SA 3.0 DE · creativecommons.org/licenses/by-sa/3.0/de/',note,24,'#c3ced7')
 else if(archive){
  // Photo credit and licence are mandatory; without a subtitle they use both bands.
  const contextual=archive.contextual===true||!archive.date.startsWith(String(s.history.year))
  const credit=[contextual?'कालखंड का संदर्भ':'',archive.caption,archive.credit,archive.license,archive.license.startsWith('CC BY-SA')?archive.licenseUrl.replace(/^https:\/\//,''):''].filter(Boolean).join(' · ')
  block(credit,line&&s.config?.subtitles?note:[64,784,952,150],26,'#c3ced7')
 }else if(meta?.kind==='documentary')block(s.history?(img?'AI पुनर्निर्माण  •  मूल फ़ुटेज नहीं':'दृश्य पुनर्निर्माण  •  मूल फ़ुटेज नहीं'):'सांकेतिक पुनर्निर्माण  •  समीक्षा प्रति',note,28,'#f3c18a')
 if(s.environment==='highlands'&&s.mode==='hybrid'){rect(64,776,952,4,'#ffffff66');rect(64,776,952*p,4,'#f1b667')}
 if(line&&s.config?.subtitles){rect(...caption,'#07121fd9');block(line.text,[caption[0]+24,caption[1]+10,caption[2]-48,caption[3]-20],42,'#ffffff',true)}
 if(s.history){c.globalAlpha=Math.max(0,1-Math.min(s.startSeconds===0?fps:i,s.frames-1-i)/Math.max(1,fps*.15));rect(0,0,1080,1080,'#091522')}
 c.restore()
 drawWatermark(output,s.config?.watermark,(s.startSeconds??0)+i/fps)
 return output.toDataURL('image/jpeg',.935).split(',')[1]
}
