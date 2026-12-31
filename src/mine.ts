import type {Scene3D} from './types';
import {cueProgress} from '../scripts/cues.mjs';

// Draw in a fixed 1280 x 720 coordinate space, with deterministic frame-local motion.
export function drawMine(c:CanvasRenderingContext2D,w:number,h:number,s:Scene3D,t:number,p:number){
 const v=s.mineView!, pi=Math.PI, sin=Math.sin, cos=Math.cos;
 const raw=cueProgress(s,'mine_event',t,0),q=raw*raw*(3-2*raw);
 const dark='#09151f', gold='#ffb53f', white='#ffedbc', teal='#49c7d3';
 const rnd=(n:number)=>{const a=sin(67.61*n+11)*32891;return a-Math.floor(a)};
 type Paint=string|CanvasGradient;
 const rect=(x:number,y:number,a:number,b:number,col:Paint)=>{c.fillStyle=col;c.fillRect(x,y,a,b)};
 const path=(col:Paint,l:number,...pts:number[])=>{c.beginPath();c.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);if(l){c.strokeStyle=col;c.lineWidth=l;c.stroke()}else{c.fillStyle=col;c.closePath();c.fill()}};
 const oval=(x:number,y:number,r:number,b:number,col:Paint)=>{c.fillStyle=col;c.beginPath();c.ellipse(x,y,r,b,0,0,2*pi);c.fill()};
 const glow=(x:number,y:number,r:number,col:string)=>{const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');rect(x-r,y-r,2*r,2*r,g)};
 const grad=(y:number,b:number,...stops:string[])=>{const g=c.createLinearGradient(0,y,0,b);stops.forEach((a,i)=>g.addColorStop(i/(stops.length-1),a));return g};
 const text=(a:string,x:number,y:number,size:number,col=white)=>{c.fillStyle=col;c.font='700 '+size+'px NotoDeva, sans-serif';c.textAlign='center';c.fillText(a,x,y)};
 const group=(x:number,y:number,z:number,draw:()=>void,flip=false)=>{c.save();c.translate(x,y);c.scale(flip?-z:z,z);draw();c.restore()};
 c.save();c.scale(w/1280,h/720);c.lineCap='round';c.lineJoin='round';
 const zoom=1.03+(s.camera==='push'?.09*p:.02*p);c.translate(640+(s.camera==='pan'?(p-.5)*34:0),360);c.scale(zoom,zoom);c.translate(-640,-360);
 function wheel(x:number,y:number,r:number){
  oval(x,y,r,r,dark);oval(x,y,r-5,r-5,'#85533a');oval(x,y,r-10,r-10,'#213645');
  for(let j=0;j<8;j++){const a=j*pi/4+t*.45;path('#bc7442',4,x,y,x+(r-6)*cos(a),y+(r-6)*sin(a))}
  oval(x,y,7,7,gold)
 }
 function worker(x:number,y:number,z:number,flip=false,walk=0,lamp=true){
  group(x,y,z,()=>{
   const a=walk*19*sin(t*7+x*.01),b=Math.abs(a)*.22+sin(t*2+x)*1.4;
   oval(0,2,39,6,'#050f18af');
   for(const d of [-1,1]){
    path(d===1?'#244252':'#182c3c',17,d*9,-56-b,d*10+a*d*.45,-31-b,d*(11+a),-8);
    path(dark,11,d*(11+a)-3,-5,d*(11+a)+11,-4);
   }
   c.translate(0,-b);
   path('#152330',13,8,-98,22-a,-71,29-a,-57);
   rect(-28,-99,14,43,'#523d32');rect(-29,-94,15,7,gold);
   path('#224958',0,-17,-100,2,-112,18,-101,21,-51,-21,-51);
   path('#cc562c',0,-16,-100,1,-110,15,-101,19,-64,-20,-64);
   path('#fcd37a',5,-16,-73,17,-73);path('#ffcd62',5,7,-102,10,-75);
   path('#162532',7,-20,-56,20,-56);rect(8,-60,7,7,gold);
   path('#294555',15,-14,-94,-22+a,-75,-14+a,-55);oval(-14+a,-54,7,8,'#cb7747');
   rect(-6,-117,14,13,'#965337');oval(3,-122,16,18,'#c7824f');
   path('#eeb072',0,7,-133,17,-128,22,-118,16,-118,15,-111,7,-110);
   oval(12,-124,1.9,2,dark);path('#3b231f',3,7,-129,14,-128);oval(-6,-120,4,5,'#faac69');
   oval(-1,-136,19,15,'#df7722');oval(4,-138,14,12,gold);path('#ffdc87',5,-19,-132,23,-132);
   rect(12,-144,10,12,dark);
   if(lamp){
    const g=c.createLinearGradient(20,-138,290,-126);g.addColorStop(0,'#fff2ac60');g.addColorStop(1,'#ffe5a100');
    path(g,0,20,-139,300,-188+sin(t)*10,300,-55+sin(t)*10);
    glow(21,-138,43,'#ffd070b0');oval(21,-138,4,5,'#fffbd8');
   }
  },flip)
 }
 function capsule(x:number,y:number,z:number){
  group(x,y,z,()=>{
   path('#e6ae5c',6,-30,-92,0,-132,30,-92);
   oval(0,-92,40,15,'#ffe191');rect(-40,-92,80,181,'#ca5229');
   rect(-34,-92,51,181,'#ef8f2b');rect(-30,-90,8,175,'#ffce6b');
   rect(-25,-63,51,113,dark);rect(-18,-57,37,96,'#1d4052');
   for(let j=-1;j<=1;j++)rect(j*11-2,-58,4,100,'#69919c');
   for(const a of [-91,-77,52,80]){rect(-44,a,88,10,'#2d4654');rect(-43,a,85,3,'#9fbbc0');for(let k=-33;k<=33;k+=16)oval(k,a+6,2,2,white)}
   rect(-40,68,80,6,'#ffe08b');glow(0,-106,32,'#ff96327f');
  })
 }
 function water(y:number){
  const wave=(x:number)=>y+5*sin(x*.045+t*3)+3*sin(.08*x-t*2);
  const a:number[]=[];for(let x=-50;x<1340;x+=7)a.push(x,wave(x));
  path(grad(y,745,'#319eb5ed','#0f536be8','#091d31'),0,...a,1350,760,-60,760);path('#ace9dc',3,...a);
  for(let j=1;j<122;j++){const x=(rnd(j)*1400+t*24)%1400-60,b=y+rnd(j+134)*(770-y);path(j%3?'#71d6d53d':'#f9d99e70',2,x,b,x+rnd(50+j)*64,b+sin(t+j)*2)}
 }
 function surface(day:boolean){
  rect(0,0,1280,720,day?grad(0,520,'#496b91','#ed9b75','#ffdf99'):grad(0,490,'#08122e','#244569','#af6472'));
  if(!day)for(let i=0;i<100;i++)oval(rnd(i)*1280,rnd(134+i)*355,1,1,'#f8faffaa');
  const sun=day?250:968;
  glow(sun,198,220,day?'#ffdd95ed':'#c4ddff60');oval(sun,198,day?64:43,day?64:43,day?'#fff2bd':'#fff3ca');
  for(let k=0;k<3;k++){
   const pts:number[]=[];for(let x=-80;x<1420;x+=44)pts.push(x,355+k*57+sin(x*.008+k*4)*36+24*rnd(k*44+x));
   path(['#604965','#333553','#1a2a40'][k],0,...pts,1400,725,-80,725);
  }
  for(let j=0;j<15;j++){
   const x=j*99-40,y=431+rnd(j)*46;rect(x,y,97,67,'#142438');path('#0f1b2c',0,x-4,y,x+47,y-26,x+101,y);
   for(let k=0;k<4;k++)rect(x+9+k*21,y+16,12,14,rnd(j*6+k)>.45?'#ffbd66':'#394252')
  }
  rect(0,512,1280,230,grad(512,720,day?'#9a6144':'#523d45',dark));
  for(let j=0;j<130;j++){const x=rnd(j)*1280,y=530+rnd(401+j)*180;rect(x,y,42*rnd(j+90),2,'#100d204d')}
  if(v!=='crane'){
   path(dark,10,0,429,711,157);path(dark,5,0,461,711,180);
   for(let i=0;i<17;i++)path('#192638',7,i*41,430-i*15.7,i*41+24,450-i*16);
   for(const dx of [0,120]){
    path(dark,21,480+dx,520,705+dx,164,863+dx,520);
    path('#895448',3,477+dx,518,702+dx,164,860+dx,518);
    for(let j=0;j<5;j++){
     const y=200+j*63,x=683+dx-j*40,r=721+dx+j*28;
     path('#142131',9,x,y,r,y,x-40,y+63);path('#142131',6,x,y,r+28,y+63)
    }
   }
   rect(653,185,216,17,dark);wheel(716,145,49);wheel(818,145,49);
   path(dark,5,769,145,769,508);path(dark,5,866,145,866,510);
   rect(627,387,244,135,'#162437');rect(643,400,215,120,'#070e1b');
   for(let k=0;k<5;k++){rect(661+k*38,420,25,36,'#ed9657');glow(674+k*38,437,57,'#fe923939')}
   rect(115,374,325,161,'#203348');path('#101e31',0,89,376,267,311,462,376);
   for(let i=0;i<6;i++)rect(134+i*47,401,32,45,i%3?'#ffd688':'#935e48');
   rect(212,464,106,72,dark);rect(205,461,119,6,gold);
  }
  for(const x of [75,1160]){rect(x,261,7,287,dark);path(dark,5,x,266,x+50,266,x+50,282);glow(x+49,288,97,'#ffaa57aa');oval(x+50,282,12,5,white)}
  if(v==='pithead'){
   for(let j=0;j<2;j++)path('#ac8b6d',5,0,640+j*37,1280,530+j*20);
   for(let i=0;i<3;i++){
    const x=105+159*i+t*9,y=632-x*.086;
    for(let k=0;k<12;k++)oval(x+11+k*10,y-72-rnd(k+i)*16,14,12,'#0b1222');
    path('#a45f37',0,x,y-78,x+135,y-78,x+120,y-15,x+16,y-15);
    for(let k=0;k<4;k++)rect(x+17+k*31,y-72,7,56,'#52342d');
    for(const k of [31,101])wheel(x+k,y-8,17)
   }
   worker(981+13*t,579,1.23,true,1);
  }
 }
 function tunnel(){
  rect(0,0,1280,720,grad(0,650,'#050911','#274352','#0a1722'));
  const X=v==='escape'?850:v==='waiting'?400:640;
  glow(X,353,330,'#5fcfd676');oval(X,355,91,114,'#0b1b2b');
  path('#372f32',0,X-67,399,X+67,399,1650,720,-420,720);
  for(let j=1;j<=14;j++){
   const r=(j/14)**2;
   path('#181b23',3+15*r,X-70-525*r,402+310*r,X+70+525*r,402+310*r)
  }
  for(const d of [-1,1]){
   path('#b7a086',0,X+d*23,399,X+d*27,399,X+d*411,736,X+d*382,736);
   path('#627783',4,X+d*23,399,X+d*383,736);
  }
  for(let j=0;j<7;j++){
   const z=1.42**j;
   const a=X-86*z,b=X+86*z,u=353-51*z,y=389+31*z;
   for(const d of [-1,1]){
    const x=d<0?a:b;
    for(let k=0;k<9;k++){
     const Y=u+11*z*k;
     path(['#172433','#263747','#101b29','#34414a'][(k+j)%4],0,x+d*3*z,Y,x+d*44*z,Y-z*6,x+d*(33+rnd(k*j)*19)*z,Y+15*z,x+d*5*z,Y+12*z)
    }
    path('#17151d',9*z,x,y,x+d*3*z,u);
    path('#915335',4*z,x-d*2*z,y,x+d*z,u);
    path('#bd7a43',z,x-d*2*z,y,x+d*z,u);
    path('#5a3830',6*z,x,u+27*z,x-26*z*d,u);
    oval(x,u+20*z,z,z,'#db9758')
   }
   path('#19161a',10*z,a-6*z,u,b+6*z,u);path('#845034',3*z,a,u+2*z,b,u+2*z);
   const L=X+24*z;
   path('#161e2a',z,L,u,L,u+10*z);glow(L,u+11*z,20*z,'#ffad448b');oval(L,u+11*z,z*2,z*1.4,white)
  }
  c.beginPath();c.moveTo(0,48);c.quadraticCurveTo(328,369,X-56,289);c.strokeStyle='#080f18';c.lineWidth=7;c.stroke();
  for(let k=0;k<90;k++)oval(rnd(k)*1280,(rnd(91+k)*650+t*9)%670,rnd(k)*2,1,'#ffdb9160');
 }
 function crane(){
  const x=900,y=171;
  rect(171,427,385,87,'#d87d22');rect(180,444,341,28,dark);
  for(const a of [234,343,482])wheel(a,520,48);
  rect(210,327,152,101,'#f8b03b');rect(220,337,121,65,'#173047');rect(267,337,9,66,gold);
  path('#351e1c',24,337,416,x,y);path('#fda532',11,337,416,x,y);
  path('#ffd678',8,337,354,x,y-22);
  for(let j=0;j<13;j++)path('#fc9e35',6,337+j*43,414-j*18.7,357+j*43,348-j*15.6,380+j*43,395-j*18.7);
  wheel(x,y-11,24);
  const cy=490-196*q;path('#e8bb79',4,x,y,x,cy-94);capsule(x,cy,.73);
  worker(1094,556,1.01,true,0,false)
 }
 function section(){
  rect(0,0,1280,720,grad(0,175,'#1d3559','#ec9a63'));
  for(let j=0;j<20;j++){
   const y=134+j*32,a:number[]=[];
   for(let i=-1;i<=23;i++)a.push(i*61,y+sin(i*.65)*12+rnd(j*7+i)*12);
   path(['#513b36','#674635','#362d32','#413239','#292835','#37313a'][j%6],0,...a,1360,740,-70,740)
  }
  for(let j=0;j<155;j++){const x=rnd(j)*1280,y=170+rnd(23+j)*523;path('#0d14204c',3,x,y,x+31,y-4,x+46,y-3)}
  const hole=v==='plan'?q:1;
  rect(709,126,118,403*hole,'#0b1724');rect(709,126,5,403*hole,'#a67649');rect(820,126,6,403*hole,'#e8ad65');
  path(dark,0,-25,515,267,507,418,445,1064,445,1196,529,1196,617,375,604,-25,682);
  glow(598,505,192,'#0e868f5e');
  if(v!=='return')for(let i=0;i<5;i++)worker(445+53*i,578,.66+i*.035,false);
  if(v!=='return')for(let i=0;i<3;i++)worker(924+65*i,578,.78,true);
  path('#152235',11,661,142,766,23,878,143);wheel(766,47,27);
  if(v!=='plan'||q>=1){
   const cy=v==='hoist'||v==='return'?518-406*q:v==='plan'?112:112+406*q;
   path('#ded4a8',3,768,41,768,cy-72);capsule(768,cy,.55);
   glow(767,cy,63,'#fda52526');
  }
  for(let i=0;i<3;i++){rect(65,243+57*i,117+i*42,5,'#ffbf6577');oval(65,245+57*i,5,5,gold)}
  text('320 ft',202,220,39);
  c.save();c.beginPath();c.rect(0,552,368,170);c.clip();water(572);c.restore()
 }
 if(['pithead','rig','crane','dawn','tribute','workshop'].includes(v)){
  surface(v==='dawn'||v==='tribute');
  if(v==='workshop'){
   rect(0,0,1280,720,grad(0,700,'#09131e','#524131','#142332'));
   for(let i=0;i<6;i++){
    const x=40+210*i;rect(x,95,170,290,'#142332');
    for(let j=0;j<4;j++)rect(x+8,104+j*69,154,62,'#284358');
    rect(x+82,98,7,286,dark);rect(x-17,0,12,544,dark)
   }
   rect(0,0,1280,75,dark);
   for(const x of [230,880]){path(dark,6,x,74,x,153);oval(x,152,55,14,dark);oval(x,157,37,7,white);glow(x,181,211,'#ffb75b61')}
   for(let j=0;j<4;j++){rect(939,492-j*24,225,22,'#446074');rect(949,494-j*24,211,5,'#718fa1')}
  }
  if(v==='rig'||v==='workshop'){
   rect(0,534,1280,186,'#121e29');path(dark,10,595,0,595,217);capsule(595,375,1.47);
   worker(423,550,1.38);worker(773,555,1.2,true);
   if(v==='workshop'){
    glow(534,460,114,'#ffe283bd');
    for(let i=0;i<40;i++){const r=(rnd(i)+t*2)%1;path('#ffce74',2,534-r*140*rnd(i+4),460+r*r*113-r*84*rnd(i),528-r*140*rnd(i+4),461+r*r*113-r*84*rnd(i))}
   }
  }
  if(v==='crane'){
   if(q>0){c.save();c.globalAlpha=Math.min(1,q*7);crane();c.restore()}
   else worker(690,560,1.12);
  }
  if(v==='dawn'||v==='tribute'){
   for(let i=0;i<12;i++)worker(170+i*86,536+32*rnd(i),.74+.35*rnd(i),i>5,0,false);
   if(v==='tribute'){rect(0,0,1280,720,'#091b30ba');capsule(640,294+sin(t)*4,1.5);text('1989',640,521,48,gold)}
  }
 }else if(['descent','hoist','return','plan'].includes(v))section();
 else if(v==='blueprint'||v==='tally'){
  rect(0,0,1280,720,grad(0,720,'#103744','#071927'));
  for(let i=0;i<40;i++){rect(36*i,0,1,720,'#65adbb23');rect(0,i*36,1280,1,'#65adbb23')}
  if(v==='blueprint'){
   capsule(524,342,1.83);path(teal,3,365,173,340,173,340,504,365,504);text('7 ft',266,351,46);
   path(teal,3,452,535,452,549,598,549,598,535);text('22 in',524,591,34);
   worker(892,522,2.13,true,0,false);rect(709,525,359,3,teal)
  }else{
   for(let i=0;i<232;i++)oval(225+i%29*30,163+Math.floor(i/29)*33,9,9,i<161?teal:p<.65?'#52777a':gold);
   text('232   −   161',640,495,76);if(p>.75)text('71',640,561,52,gold);
  }
 }else{
  tunnel();
  if(v==='gallery'||v==='escape'){
   for(let i=0;i<4;i++)worker(385+i*145+q*(v==='escape'?185:0),505+34*(i%2),1+i*.08,i>1&&v!=='escape',v==='escape'?q:0);
   if(v==='escape'||q>0)water(v==='escape'?541-45*p:745-231*q)
  }else if(v==='pumps'||v==='seepage'){
   water(512);worker(1030,551,1.36,true);
   if(q>0||v==='seepage'){
    const z=v==='seepage'?1:Math.min(1,q*5);
    c.save();c.globalAlpha=z;
    for(const col of [dark,'#da6b33','#ffbc55'])path(col,col===dark?55:col==='#da6b33'?42:6,173,589,173,414,542,414,720,414,720,160,1220,160);
    rect(402,336,273,165,dark);rect(419,346,239,121,'#c8622f');wheel(521,410,68);
    for(let i=0;i<6;i++)rect(599,363+15*i,43,5,dark);
    if(v==='seepage'&&q>0)for(let j=0;j<12;j++){const x=872+j*14;path('#60ddf69a',4,x,165,x+12,232,x-45,319,x-10,319+208*q);oval(x-11,319+208*q+sin(t*4+j)*9,8,4,white)}
    c.restore()
   }
  }else if(v==='phone'){
   rect(0,0,1280,720,'#06132290');worker(890,740,3.75,true);
   rect(219,286,365,267,dark);rect(234,300,335,235,'#537577');wheel(400,424,90);
   path('#0c1019',37,249,287,262,242,539,242,558,287);
   for(let i=0;i<10;i++){let a=i*pi/5;oval(400+cos(a)*61,424+sin(a)*61,12,12,white)}
   glow(547,338,31,'#ff4b21a0');oval(547,338,10,10,sin(t*6)>0?gold:'#c33c22')
  }else{
   for(let i=0;i<9;i++)worker(230+103*i,512+32*rnd(i),.9+.47*rnd(i+3),i>4);
   if(v==='waiting'){rect(0,0,1280,720,'#09132474');worker(511,760,3.7);worker(970,751,2.62,true)}
   water(v==='refuge'?557:585);
  }
 }
 const vignette=c.createRadialGradient(640,355,195,640,355,756);
 vignette.addColorStop(0,'#020a1200');vignette.addColorStop(1,'#0309159e');rect(0,0,1280,720,vignette);
 c.restore()
}
