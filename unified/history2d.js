import cast from '../historical/characters.json'
const ink='#111e25',brass='#d8a865',bone='#ece1c9'
const rand=i=>Math.abs(Math.sin(i*7919.37)*135.65)%1

export function periodLayer(c,s,t,p,plate){
 const {set,year,residents=[]}=s.history
 const q=p*p*(3-2*p)
 const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
 const oval=(x,y,w,h,color)=>{c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill()}
 const poly=(color,...pts)=>{c.beginPath();for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);c.closePath();c.fillStyle=color;c.fill()}
 const line=(x,y,u,v,w,color)=>{c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.lineWidth=w;c.strokeStyle=color;c.stroke()}
 const text=(str,x,y,size,col=bone,font='Georgia')=>{c.font='bold '+size+'px '+font+', "Noto Sans Devanagari",serif';c.textAlign='center';c.fillStyle=col;c.fillText(str,x,y)}
 function glow(x,y,r,rgb){
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,rgb+'bc');g.addColorStop(1,rgb+'00');rect(x-r,y-r,2*r,2*r,g)
 }
 function facade(x,y,w,h,damage,k){
  const tint=['#59636a','#8e8070','#59646a','#827a71','#616262'][k%5]
  rect(x,y,w,h,tint)
  rect(x+w-14,y,14,h,'#11233466')
  if(!damage){
   poly('#423e40',x-5,y,x+w*.19,y-43,x+w*.84,y-43,x+w+5,y)
   rect(x+w*.68,y-56,15,43,'#4b4140')
  }else{
   for(let i=0;i<14;i++)rect(x+w*i/14,y-55*rand(k+i),w/14+1,56,tint)
   line(x+7,y-15,x+67,y-69,6,ink)
  }
  for(let j=0;j<Math.floor(h/76);j++){
   const v=y+j*76
   rect(x-2,v,w+4,6,'#cec2a253');rect(x,v+6,w,4,'#19242665')
   for(let i=0;i<4;i++){
    const u=x+15+i*(w-10)/4,b=(w-10)/4-18
    rect(u-3,v+17,b+6,46,'#b8a989');rect(u,v+19,b,43,ink)
    if(!damage||rand(i+j+k)>.58){
     rect(u+2,v+21,b-4,38,rand(j*21+i+k)>.77&&!damage?'#efb96b':'#36454c')
     rect(u+b/2-1,v+20,3,40,ink);rect(u,v+32,b,3,ink)
    }else poly(tint,u,v+63,u+5,v+37,u+b/2,v+52,u+b,v+42,u+b,v+63)
    rect(u-5,v+62,b+10,4,'#ac9e88')
   }
  }
  rect(x+w*.41,y+h-72,w*.18,72,'#2d3233')
  if(damage)for(let i=0;i<7;i++)line(x+rand(i)*w,y+h-100,x+rand(i+2)*w,y+h-16,4,ink)
 }
 function street(){
  const broken=set==='ruins'
  const old=year<1900
  if(old){
   c.translate(-164, -125);c.scale(1.32,1.32)
  }else if(broken&&residents.length){
   c.translate(1280,0);c.scale(-1,1)
  }
  const sky=c.createLinearGradient(0,0,0,530)
  sky.addColorStop(0,broken?'#415463':'#527187');sky.addColorStop(.8,broken?'#d2af8f':'#efc687')
  rect(0,0,1280,720,sky);glow(830,252,240,'#ffcf8d')
  for(let i=-1;i<22;i++){
   const x=i*72-14*q
   rect(x,285+rand(i)*75,73,230,'#6f7879')
   rect(x+20,235+rand(i)*95,11,190,'#6f7879')
  }
  rect(0,327,1280,200,'#baa6904d')
  rect(0,455,1280,290,'#4a5151')
  for(let i=-30;i<31;i++)line(642+i*4,455,620+i*120,745,2,'#27323866')
  for(let i=0;i<27;i++)rect(0,455+i*i*.5,1280,2,'#19283155')
  for(let i=0;i<3;i++){
   const w=107+i*71,h=(broken?136:225)+i*85,y=486+i*36
   facade(450-i*214-q*(i+1)*16,y-h,w,h,broken,i+1)
   facade(750+i*169-q*(i+1)*16,y-h-22,w+50,h+22,broken,i+3)
  }
  if(broken){
   for(let j=0;j<5;j++)for(let i=0;i<9;i++){
    const f=(i/9+t*.059)%1
    c.globalAlpha=.3*(1-f);oval(248*j+f*150,303-320*f,28+78*f,24+35*f,'#36424a')
   }
   c.globalAlpha=1
   for(let i=0;i<290;i++){
    const x=rand(i)*1450-90-70*q,y=510+rand(i+407)*225,b=3+rand(i+333)*30
    if(Math.abs(x-650)<(y-363)*.64)continue
    poly(['#283337','#70584e','#948270','#44474a'][i%4],x,y,x+b*.33,y-b*.7,x+b*1.4,y-b*.3,x+b,y+4)
   }
  }
  if(old){
   rect(644,148,61,334,'#b29774')
   poly('#4c4747',628,157,674,56,722,157)
   oval(674,191,20,20,bone)
   line(674,191,674,174,3,ink);line(674,191,686,195,3,ink)
  }
  const x=173-118*q
  rect(x,234,12,390,ink);rect(x-14,562,40,60,ink)
  line(x-9,237,x+23,191,6,ink)
  poly(ink,x-25,169,x+6,142,x+36,169,x+24,225,x-10,225)
  if(broken&&residents.length){c.translate(1280,0);c.scale(-1,1)}
  if(!broken){rect(x-16,174,44,41,'#ffdb94');glow(x+5,192,100,'#ffb354')}
 }
 function resident(name,i){
  const a=cast[name],age=year-a.born,k=age<14?.62:1
  const b=Math.sin(t*5+i),dir=i===1?-1:1
  c.save();c.translate([360,930,447][i]+dir*q*152,570+i*18);c.scale(k*dir,k)
  oval(0,2,55,7,'#10191d88')
  for(const d of [-1,1]){
   line(d*7,-61,d*19*b,-5,13,ink);line(d*19*b-3,-4,d*19*b+10,-4,8,ink)
  }
  c.translate(0,-Math.abs(b)*4)
  poly(a.coat,-19,-128,16,-128,32,-41,-31,-41)
  oval(0,-145,15,21,'#b38666');oval(-6,-151,13,16,age>=55?'#aaa39a':ink)
  rect(-18,-173,33,20,a.hat);oval(1,-154,25,5,a.hat)
  line(-16,-121,8,-104,6,'#a59579')
  rect(-19*b-19,-57,47,32,'#453229');rect(-19*b-16,-53,41,22,'#855939')
  line(-9,-119,-19*b,-60,14,'#363b3c');oval(-19*b,-60,6,7,'#ad8265')
  c.restore()
 }
 function desk(){
  rect(0,0,1280,720,'#422e28')
  for(let i=0;i<210;i++)rect(rand(i)*1290,rand(i+35)*750,rand(i+54)*480,2,'#bd886422')
  glow(447+q*88,289,590,'#dda75b')
  c.save();c.translate(647,363);c.rotate(-.095+q*.06)
  if(set==='radio'){
   rect(-336,-194,678,398,'#241f20');rect(-321,-179,648,368,'#835134')
   rect(-295,-153,590,310,'#362922')
   for(let i=0;i<20;i++)rect(-278,-140+i*14,337,6,'#b38c5b')
   rect(78,-129,194,118,'#d6a863')
   for(let i=0;i<35;i++)rect(84+5.3*i,-118,2,i%5?16:27,ink)
   rect(110+126*q,-122,4,105,'#822d23')
   for(const x of [126,231]){oval(x,68,39,39,'#b89968');oval(x,68,34,34,ink);rect(x-1,38,3,13,bone)}
   for(let i=0;i<48;i++)rect(-269+i*12,227,6,-7-Math.abs(Math.sin(t*4+i*.4))*29,brass)
  }else{
   rect(-331,-216,707,488,'#221f20')
   rect(-356,-238,710,485,'#c6b599');rect(-373,-251,710,490,'#e4d3ac')
   const paper=set==='newspaper'
   text(paper?'ZEITUNG':'DOKUMENT',-15,-157,56,'#43352c')
   rect(-342,-139,650,5,ink);rect(-342,-129,650,2,ink)
   for(let i=0;i<3;i++)for(let j=0;j<24;j++){
    rect(-337+i*219,-98+j*12,110+rand(i*50+j)*85,4,'#64594b')
   }
   rect(-343,-92,642,124,'#cfbf9f')
   text(paper?'प्रचार और बहिष्कार':s.chapter?.includes('चांसलर की नियुक्ति')?'30. 01. 1933':String(year),-22,-9,48,ink)
   rect(-228,10,414*q,6,'#9f472f')
   line(286,187,418,-122,15,'#252b2b');line(286,187,302,151,14,brass)
  }
  c.restore()
 }
 function atlas(){
  rect(0,0,1280,720,'#152e3c')
  const xy=([lon,lat])=>[640+(lon-14)*35,360+(51-lat)*54]
  for(const {ring,name} of s.regions){
   c.beginPath();for(const pt of ring)c.lineTo(...xy(pt));c.closePath()
   c.fillStyle=/Germany|German Empire|East Prussia/.test(name)?'#a57149':'#596967'
   c.fill();c.lineWidth=2;c.strokeStyle=bone;c.stroke()
  }
  for(let i=-10;i<36;i+=2){
   const [x,y]=xy([i,40+i]);rect(x,0,1,720,'#ffffff16');rect(0,y,1280,1,'#ffffff16')
  }
  const [x,y]=xy([13.405,52.52])
  oval(x,y,12+17*q,12+17*q,'#ffd68c56');oval(x,y,6,6,bone)
  text('बर्लिन',x,y-26,27)
  text(year,230,484,74)
  text('सीमाएँ सांकेतिक हैं',228,520,22)
  text('A. Ourednik  /  Historical Basemaps',1035,564,17)
 }
 function election(){
  rect(0,0,1280,720,ink)
  text('जुलाई 1932 • राइखस्टाग चुनाव',640,200,45)
  rect(208,290,864,90,'#637581')
  rect(208,290,864*.37*q,90,'#bba370')
  text('नाज़ी पार्टी',358,270,27)
  text('अन्य मत',805,270,27)
  text('लगभग 37%',368,442,52,brass)
  text('लगभग 63%',798,442,46,bone)
  text('बहुमत नहीं • स्रोत: USHMM, Hitler Comes to Power',640,520,23)
 }
 function timeline(){
  rect(0,0,1280,720,ink)
  for(let i=0;i<121;i++){
   const x=110+i*8.8;rect(x,401,1,i%20?12:40,brass)
   if(i%20===0)text(String(year-6+i/20),x,484,26)
  }
  rect(110,397,1056,3,'#697170');rect(110,395,1056*q,6,brass)
  text(String(year-6+Math.round(q*6)),640,336,155)
  oval(110+1056*q,397,9,9,brass)
 }
 c.save()
 if(s.mode==='2d'){
  const z=1.05+.075*q
  c.translate(640+(s.camera==='pan'?50*q-25:0),360);c.scale(z,z);c.translate(-640,-360)
  if(plate)c.drawImage(plate,0,0,1280,720)
  else if(set==='atlas')atlas()
  else if(set==='timeline')timeline()
  else if(set==='election1932')election()
  else if(['document','radio','newspaper'].includes(set))desk()
  else if(set==='government'){
   rect(0,0,1280,720,'#9ea9aa');rect(0,207,1280,513,'#82796b')
   for(let i=0;i<8;i++){rect(179+i*126,238,63,310,ink);rect(193+i*126,238,36,310,bone)}
   poly('#c5b699',82,221,640,78,1198,221)
   for(let i=0;i<9;i++)rect(100-i*12,545+i*14,1080+24*i,10,bone)
  }else if(['chamber','memory'].includes(set)){
   rect(0,0,1280,720,'#39464c')
   for(let i=0;i<8;i++){rect(52+i*165,100,84,267,'#dfc9a2');rect(91+i*165,100,6,267,ink)}
   for(let i=0;i<(set==='memory'?2:12);i++){
    const x=set==='memory'?440+245*i:24+106*i
    rect(x,412,94,81,'#754932');rect(x,510,104,16,ink)
    for(const a of [4,83])rect(x+a,482,9,113,ink)
   }
  }else street()
 }
 residents.forEach(resident)
 c.restore()
 if(s.weather==='rain')for(let i=0;i<160;i++){
  const x=rand(i)*1300,y=(rand(i+51)*740+t*378)%740;line(x,y,x-6,y+22,1.4,'#dfe6e754')
 }
 for(let i=0;i<50;i++)oval((rand(i+51)*1300+t*9)%1300,rand(i)*720+7*Math.sin(t+i),1,1,'#ffebbd70')
 const shade=c.createRadialGradient(640,336,130,640,336,760)
 shade.addColorStop(0,'#12171b00');shade.addColorStop(1,'#05111cba');rect(0,0,1280,720,shade)
 if(s.startSeconds===0&&s.chapter==='विनाश की तस्वीर'){
  rect(300,223,680,218,'#101c26ce')
  text('हिटलर — आतंक का इतिहास',640,328,52)
  rect(520,353,240,2,brass);text('प्रस्तावना    /    00',640,402,26,brass)
 }
}
