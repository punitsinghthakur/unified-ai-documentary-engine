// Watermark coordinates are based on the final canvas, not the landscape stage.
// The absolute timeline keeps the motion continuous across shot boundaries.
const finite=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max
const positions=['top-left','top-right','bottom-left','bottom-right']
export function validateWatermark(w){
 if(!w||typeof w.enabled!=='boolean'||typeof w.text!=='string'||!w.text.trim()||Array.from(w.text).length>80||/[\u0000-\u001f\u007f]/u.test(w.text)||!['floating','fixed'].includes(w.mode)||!positions.includes(w.position)||!finite(w.opacity,0,1)||!finite(w.fontSize,12,56)||!/^#[0-9a-f]{6}$/i.test(w.color)||!finite(w.period,4,120))throw Error('Invalid watermark configuration')
 return w
}
export function watermarkOverride(w,{mode='original',name=''}={}){
 if(!['original','floating','fixed','off'].includes(mode))throw Error('Invalid WATERMARK_MODE')
 const next={...w}
 if(mode==='off')next.enabled=false
 else if(mode!=='original'){next.enabled=true;next.mode=mode}
 if(name.trim())next.text=name.trim()
 return validateWatermark(next)
}
export function watermarkPosition(w,width,height,textWidth,textHeight,time){
 const portrait=height>width
 const margin=width*.05
 const minX=margin,maxX=Math.max(minX,width-margin-textWidth)
 // Portrait captions start at 1300/1920; landscape captions normally start near 580/720.
 // Keep the moving mark above caption and reel-control zones.
 const minY=height*.15,maxY=Math.max(minY,height*(portrait?.60:.66)-textHeight)
 if(w.mode==='fixed'){
  return {x:w.position.endsWith('right')?maxX:minX,y:w.position.startsWith('bottom')?maxY:Math.max(4,height*.025)}
 }
 const phase=2*Math.PI*Math.max(0,time)/w.period
 const x=(1-Math.cos(phase))*.5,y=(1-Math.cos(phase*.73+Math.PI/2))*.5
 return {x:minX+(maxX-minX)*x,y:minY+(maxY-minY)*y}
}
export function drawWatermark(canvas,settings,time){
 if(!settings?.enabled||!settings.opacity)return
 const {width,height}=canvas,c=canvas.getContext('2d')
 const size=settings.fontSize*width/1080
 c.save()
 c.font='600 '+size+'px "Noto Sans", Arial, sans-serif'
 c.textBaseline='top';c.textAlign='left'
 const maxWidth=width*.90,textWidth=Math.min(maxWidth,c.measureText(settings.text).width)
 const {x,y}=watermarkPosition(settings,width,height,textWidth,size*1.3,time)
 c.globalAlpha=settings.opacity
 c.fillStyle=settings.color
 c.shadowColor='#000000';c.shadowBlur=Math.max(1,size*.20)
 c.fillText(settings.text,x,y,maxWidth)
 c.restore()
}
