import {makeStylizedFrame} from './stylized-frame.mjs'
import {makeLayeredFrame} from './layered-frame.mjs'
import {composeSquare} from './square.mjs'
import {drawHorrorFrame} from './horror-frame.mjs'
import {buildPeriod} from './history3d'
import {periodLayer} from './history2d'
import * as T from 'three'
import {drawIndustrial} from '../src/industrial2d'
import {drawMine} from '../src/mine'
import {buildIndustrial} from '../src/industrial'
import {buildHighlands,drawHighlands} from '../src/highlands'
import {buildWorld} from '../src/world'
import {drawLandscape} from '../src/landscape2d'
import {drawCast} from './actors'
import {drawWatermark} from './watermark.mjs'
import {composePortrait,stageSize} from './portrait.mjs'
window.init=async({s,w:outputWidth,h:outputHeight,fps,meta,bg,models})=>{
 if(s.stylized){window.frame=await (s.mode==='2.5d'?makeLayeredFrame:makeStylizedFrame)({s,w:outputWidth,h:outputHeight,fps,meta,models});window.graphicsStats=window.frame.stats;return}
 const portrait=outputHeight>outputWidth,square=outputHeight===outputWidth
 const {w,h}=stageSize(outputWidth,outputHeight)
 const canvas=document.createElement('canvas')
 const output=portrait||square?document.createElement('canvas'):canvas
 output.width=outputWidth;output.height=outputHeight
 canvas.width=w;canvas.height=h
 const c=canvas.getContext('2d',{willReadFrequently:true}),cfg=s.config
 let world,renderer,img
 if(bg){img=new Image();img.src=bg;await img.decode()}
 if(s.mode!=='2d'){
  renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,alpha:true})
  renderer.setSize(w,h);renderer.shadowMap.enabled=cfg.environment.shadows
  const create={historical:buildPeriod,industrial_city:buildIndustrial,highlands:buildHighlands,mountain_valley:buildWorld}[s.environment]
  world=create(s,w/h,cfg)
  if(img)world.scene.background=null
 }
 const label=(text,y,size,color,x=64)=>{
  c.font='bold '+size+'px "Noto Sans Devanagari", sans-serif';c.fillStyle=color
  c.fillText(text,x,y,1150)
 }
 window.frame=async(i,layer)=>{
  if(s.horror){if(!img)throw Error('Missing horror plate');return drawHorrorFrame(output,s,img,i,fps,meta)}
  const p=i/Math.max(1,s.frames-1),t=i/fps
  c.save();c.fillStyle='#142432';c.fillRect(0,0,w,h)
  if(layer){
   img=new Image();img.src='data:image/jpeg;base64,'+layer;await img.decode()
  }
  const still=s.history?.set==='portrait1938',archive=s.archiveMeta
  if(archive&&!img)throw Error('Archive photo missing')
  if(img&&!still&&!archive)c.drawImage(img,0,0,w,h)
  if(world){
   world.update(t,p,0);renderer.render(world.scene,world.camera)
   if(!renderer.info.render.calls)throw Error('Empty WebGL scene')
   c.drawImage(renderer.domElement,0,0)
  }else if(!img&&!s.history){
   if(s.environment==='coal_mine')drawMine(c,w,h,s,t,p)
   else if(s.environment==='industrial_city')drawIndustrial(c,w,h,s,cfg,t,p)
   else if(s.environment==='highlands')drawHighlands(c,w,h,s,cfg,t)
   else drawLandscape(c,w,h,s,cfg,t,p,0)
  }
  c.scale(w/1280,h/720)
  if(!still&&!archive&&s.history){c.save();periodLayer(c,s,t,p,img);c.restore()}
  const line=s.lines.find(l=>l.start<=t&&t<l.end)
  if(!archive)drawCast(c,s,t,p,line,s.mouth?.[i])
  if(s.map){
   c.strokeStyle='#ffd58a';c.lineWidth=5;c.beginPath()
   for(const [x,y] of s.map.slice(0,1+Math.ceil(p*s.map.length)))c.lineTo(x*1280,y*720)
   c.stroke()
  }
  if(s.steps)label(s.steps[Math.floor(p*.999*s.steps.length)],355,55,'white')
  if(square){
   c.restore()
   return composeSquare(output,canvas,{s,meta,img,still,archive,line,i,fps,p})
  }
  if(portrait){
   c.restore()
   return composePortrait(output,canvas,{s,meta,img,still,archive,line,i,fps,p})
  }
  const shade=c.createLinearGradient(0,0,0,720)
  for(const [at,color] of [[0,'#061221e8'],[.27,'#06122100'],[.7,'#06122100'],[1,'#061221fa']])shade.addColorStop(at,color)
  c.fillStyle=shade;c.fillRect(0,0,1280,720)
  if(s.chapter||meta?.title||s.location){c.fillStyle='#f1b667';c.fillRect(47,38,5,60)}
  label(s.chapter||meta?.title||s.location||'',78,35,'#fff3d8')
  if(still){
   c.drawImage(img,100,120,330,500)
   label('एडॉल्फ हिटलर',304,64,'#f3ede3',512)
   label('कौन था यह व्यक्ति?',384,44,'#d6dee5',512)
   label('Bundesarchiv Bild 183-H1216-0500-002',525,23,'#c3ced7',512)
   label('Heinrich Hoffmann  ·  CC BY-SA 3.0 DE',560,23,'#c3ced7',512)
   label('creativecommons.org/licenses/by-sa/3.0/de/',594,20,'#c3ced7',512)
  }else if(archive){
   // Intact, aspect-preserved photo on a dark editorial canvas: no fake movement
   // inside the image, colorization, synthetic effects, or cropping.
   const scale=(.96+.04*p)*Math.min(765/img.width,495/img.height)
   const iw=img.width*scale,ih=img.height*scale
   const x=825-iw/2+(p-.5)*12,y=350-ih/2
   c.fillStyle='#090f17';c.fillRect(x-3,y-3,iw+6,ih+6)
   c.drawImage(img,x,y,iw,ih)
   const wrap=(text,x,y,size,maxWidth,color,step=size*1.3)=>{
    c.font='bold '+size+'px "Noto Sans Devanagari",sans-serif';c.fillStyle=color
    let row=''
    for(const word of text.split(/\s+/)){
     if(row&&c.measureText(row+' '+word).width>maxWidth){c.fillText(row,x,y,maxWidth);y+=step;row=word}
     else row+=(row?' ':'')+word
    }
    if(row)c.fillText(row,x,y,maxWidth)
    return y+step
   }
   label(({photochrom:'ऐतिहासिक फोटोक्रोम प्रिंट',postcard:'ऐतिहासिक पोस्टकार्ड',print:'ऐतिहासिक प्रिंट',document:'मूल अभिलेखीय दस्तावेज़'})[archive.kind]??'वास्तविक अभिलेखीय तस्वीर',74,23,'#f3c18a',900)
   let y2=wrap(archive.caption,64,224,42,365,'#f3ede3',56)
   const contextual=archive.contextual===true||!archive.date.startsWith(String(s.history.year))
   if(contextual)y2=wrap('कालखंड का संदर्भ',64,y2+12,22,365,'#d9b78c')
   y2=Math.max(y2+32,400)
   y2=wrap(archive.credit,64,y2,18,365,'#d5dee5',25)
   y2=wrap(archive.license,64,y2+8,17,365,'#bfcbd7',23)
   if(archive.license.startsWith('CC BY-SA'))wrap(archive.licenseUrl.replace(/^https:\/\//,''),64,y2+4,15,365,'#bfcbd7',20)
  }else if(meta?.kind==='documentary')label(s.history?(img?'AI पुनर्निर्माण  •  मूल फ़ुटेज नहीं':'दृश्य पुनर्निर्माण  •  मूल फ़ुटेज नहीं'):'सांकेतिक पुनर्निर्माण  •  समीक्षा प्रति',73,23,'#ffffff',854)
  if(s.environment==='highlands'&&s.mode==='hybrid'){
   c.fillStyle='#ffffff66';c.fillRect(64,581,1152,3)
   c.fillStyle='#f1b667';c.fillRect(64,580,1152*p,5)
   label(s.location||'',558,40,'#ffffff')
  }
  if(line&&cfg.subtitles){
   c.font='bold 32px "Noto Sans Devanagari"';let rows=['']
   for(const word of line.text.split(/\s+/)){
    if(c.measureText(rows.at(-1)+word).width>1100)rows.push('')
    rows[rows.length-1]+=word+' '
   }
   c.textAlign='center';c.shadowColor='#03080f';c.shadowBlur=7
   rows.forEach((row,j)=>label(row,662-42*(rows.length-1-j),32,'white',640))
  }
  if(s.history){
   c.fillStyle='#091522';c.globalAlpha=Math.max(0,1-Math.min(s.startSeconds===0?fps:i,s.frames-1-i)/Math.max(1,fps*.15))
   c.fillRect(0,0,1280,720)
  }
  c.restore()
  drawWatermark(canvas,cfg.watermark,(s.startSeconds??0)+t)
  return canvas.toDataURL('image/jpeg',.935).split(',')[1]
 }
}
