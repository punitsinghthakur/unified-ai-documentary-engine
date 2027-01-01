import {wrapLines} from './portrait.mjs'
import {drawWatermark} from './watermark.mjs'
import {activeCaption} from './horror-captions.mjs'
export function drawHorrorFrame(output,s,img,i,fps,meta){
 const {width:w,height:h}=output,c=output.getContext('2d')
 const t=i/fps,p=i/Math.max(1,s.frames-1),portrait=h>w
 const [cx,cy,cw,ch]=s.horror.crop
 const iw=img.naturalWidth||img.width,ih=img.naturalHeight||img.height
 // Crop into the authored shot first, then crop or extend composition in final ratio.
 const px=iw*cx+2,py=ih*cy+2,pw=iw*cw-4,ph=ih*ch-4
 const ratio=w/h
 let sw=Math.min(pw,ph*ratio),sh=sw/ratio
 if(sh>ph){sh=ph;sw=sh*ratio}
 const camera=s.horror.camera
 const zoom=camera==='still'?1:camera==='pull'?1.10-.10*p:camera==='pan'?1.08:1+.085*p
 sw/=zoom;sh/=zoom
 const drift=camera==='pan'?(p-.5)*.85:0
 const sx=px+(pw-sw)/2+(pw-sw)*drift,sy=py+(ph-sh)/2
 c.save()
 c.fillStyle='#090e13';c.fillRect(0,0,w,h)
 c.drawImage(img,sx,sy,sw,sh,0,0,w,h)
 const shade=c.createLinearGradient(0,0,0,h)
 shade.addColorStop(0,'#04080b38');shade.addColorStop(.48,'#04080b00');shade.addColorStop(.74,'#04080b20');shade.addColorStop(1,'#04080bd9')
 c.fillStyle=shade;c.fillRect(0,0,w,h)
 const cap=activeCaption(s.lines,t)
 const font=(size,weight='600')=>weight+' '+size+'px "Noto Sans Devanagari", sans-serif'
 const text=(str,center,y,maxWidth,size,color)=>{
  c.font=font(size);c.textAlign='center';c.textBaseline='middle';c.fillStyle=color
  c.shadowColor='#000';c.shadowBlur=size*.18
  const rows=wrapLines(str,maxWidth,v=>c.measureText(v).width)
  rows.forEach((row,j)=>c.fillText(row,center,y+j*size*1.33,maxWidth))
  c.shadowBlur=0
 }
 if(s.horror.title&&t<3.2){
  const size=w*(portrait?.048:.035)
  text(meta?.title??s.chapter,w/2,h*.14,w*.84,size,'#fff0d3')
 }
 if(cap&&s.config?.subtitles){
  const size=w*(portrait?.050:.036)
  c.font=font(size)
  const maxWidth=w*(portrait?.78:.84),rows=wrapLines(cap.text,maxWidth,v=>c.measureText(v).width)
  const lineHeight=size*1.36,blockHeight=rows.length*lineHeight+size*.70
  const y=h*(portrait?.79:.84)-blockHeight/2
  c.fillStyle='#08090bd9';c.fillRect(w/2-maxWidth/2-size*.28,y,maxWidth+size*.56,blockHeight)
  text(cap.text,w/2,y+size*.35+lineHeight/2,maxWidth,size,'#ffffff')
 }
 if(s.horror.blackout&&s.frames/fps-t<=s.horror.blackout&&!cap){
  c.fillStyle='#000';c.fillRect(0,0,w,h)
 }
 c.restore()
 drawWatermark(output,s.config?.watermark,(s.startSeconds??0)+t)
 return output.toDataURL('image/jpeg',.935).split(',')[1]
}
