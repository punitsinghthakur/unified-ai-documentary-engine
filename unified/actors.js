export function drawCast(c,s,t,p,line,[volume,width]=[0,0]){
 const hand=[]
 for(const [i,a] of s.actors.entries()){
  let dir=i%2?-1:1
  const walking=a.action==='walk',beat=walking?Math.sin(t*8):0
  const x=(a.x??(i+1)/(s.actors.length+1))*1280+dir*(walking?110*p:0)
  const stretch=s.prop?Math.max(0,1-Math.abs(p-.5)*5):0
  const y=(a.y??.8)*720-6*Math.abs(beat)
  const speaking=!!line?.speaker&&(a.asset===line.speaker||a.role===line.speaker)
  const turn=a.action==='turn'?Math.cos(p*Math.PI):a.view==='side'?1:a.view==='three-quarter'?.6:0
  c.save();c.translate(x,y);c.scale(dir,1)
  function stroke(color,w,...points){
   c.strokeStyle=color;c.lineWidth=w;c.lineCap='round';c.lineJoin='round';c.beginPath()
   for(let j=0;j<points.length;j+=2)c.lineTo(points[j],points[j+1])
   c.stroke()
  }
  function oval(color,x,y,w,h){c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,7);c.fill()}
  const shirt=a.color??['#127477','#b54934','#5760a0'][i%3],skin='#d89160'
  oval('#12263155',0,0,63,9)
  for(const d of [-1,1]){
   const foot=d*(14+35*beat)
   stroke('#233248',19,d*12,-85,d*12+10,-48,foot,-9)
   stroke('#121e2a',14,foot,-6,foot+14,-6)
  }
  stroke(shirt,63,0,-107,0,-177)
  for(const d of [-1,1]){
   const reach=d===1&&(s.prop||speaking),h=reach?-158+10*Math.sin(5*t):-90
   const end=reach?91+stretch*(dir*(640-x)-91):d*36-d*beat*27
   stroke(shirt,21,d*26,-171,d*48,-124,end,h);oval(skin,end,h,12,12)
   if(d===1)hand.push([x+dir*end,y+h])
  }
  oval('#282431',0,-233,47,52);oval(skin,3*turn,-220,43,47)
  oval('#282431',-9,-256,39,14)
  for(const d of [-1,1]){
   if(d*turn<-.8)continue
   const eye=d*16+17*turn
   oval('#251f2b',eye,-225,4,5)
   stroke('#312030',4,eye-6,-236,eye+6,-236+(a.expression==='sad'?d*6:0))
  }
  oval('#632f31',20*turn,-200,speaking?10+width*5:10,speaking?2+volume*12:2)
  c.restore()
 }
 if(s.prop&&hand.length){
  const q=p<.5?0:1,[x,y]=hand[0],[u,v]=hand[1]??hand[0]
  c.fillStyle='#ffcd68';c.fillRect(x+(u-x)*q-20,y+(v-y)*q-22,40,32)
 }
}
