import * as T from 'three';
import type {Config,Scene3D} from './types';
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
function noise(x:number,y:number,seed:number){
 const hash=(i:number,j:number)=>{let n=Math.imul(i,374761393)+Math.imul(j,668265263)+Math.imul(seed,69069);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295};
 const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);
 return lerp(lerp(hash(ix,iy),hash(ix+1,iy),u),lerp(hash(ix,iy+1),hash(ix+1,iy+1),u),v);
}
// Schematic high-altitude cold desert. Not a survey/map or exact historical site.
export function buildHighlands(s:Scene3D,aspect:number,c:Config){
 const scene=new T.Scene(),night=s.lighting==='night',overcast=s.lighting==='overcast';
 scene.background=new T.Color(night?'#17293d':overcast?'#aebbc0':'#9bbacf');
 if(c.environment.fog)scene.fog=new T.FogExp2(night?'#17293d':'#bec6c8',.004);
 const camera=new T.PerspectiveCamera(48,aspect,.1,450);
 scene.add(new T.HemisphereLight('#e8edf3','#6d5442',night?.8:2.0));
 const sun=new T.DirectionalLight(night?'#8ca9d5':'#ffe3bd',night?.5:2.6);sun.position.set(-65,95,45);scene.add(sun);
 const height=(x:number,z:number)=>{
   const valley=Math.sin(z*.037)*12+Math.cos(z*.017)*7;
   const wall=Math.pow(Math.max(0,Math.abs(x-valley)-7)/25,1.27)*11;
   const ridge=1-Math.abs(noise(x*.027,z*.026,c.seed)*2-1);
   const macro=noise(x*.065,z*.061,c.seed+17);
   const scree=noise(x*.22,z*.19,c.seed+29)-.5;
   const detail=noise(x*.65,z*.59,c.seed+47)-.5;
   return wall*(.35+.72*ridge+.42*macro)+Math.max(0,-z-36)*.12+scree*2.2+detail*.75;
 };
 const n=c.quality==='high'?220:c.quality==='low'?90:160;
 const geo=new T.PlaneGeometry(220,250,n,n);geo.rotateX(-Math.PI/2);geo.translate(0,0,-55);
 const verts=geo.attributes.position,colors:number[]=[];
 for(let i=0;i<verts.count;i++){
   const x=verts.getX(i),z=verts.getZ(i),h=height(x,z),r=noise(x*.16,z*.12,c.seed+101);
   verts.setY(i,h);
   const stratum=noise(x*.065+h*.18,z*.045,c.seed+31);
   const col=new T.Color('#5b5043').lerp(new T.Color('#b6a18a'),Math.min(1,r*.6+stratum*.5));
   const snowline=32+noise(x*.05,z*.05,c.seed+77)*9;
   if(h>snowline)col.lerp(new T.Color('#e2e5df'),Math.min(.9,(h-snowline)/9));
   colors.push(col.r,col.g,col.b);
 }
 geo.computeVertexNormals();geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:1});scene.add(new T.Mesh(geo,mat));
 const particles=new T.BufferGeometry(),count=s.weather==='clear'?0:500,xyz=new Float32Array(count*3);
 const rnd=(n:number)=>{const v=Math.sin(n*12.9898+c.seed*.071)*43758.5453;return v-Math.floor(v)};
 particles.setAttribute('position',new T.BufferAttribute(xyz,3));
 const pmat=new T.PointsMaterial({color:'#eef1f3',size:s.weather==='snow'?.18:.06,transparent:true,opacity:.65,depthWrite:false});
 scene.add(new T.Points(particles,pmat));
 return {scene,camera,update(t:number,p:number,_previous=0){
   camera.position.set(s.camera==='pan'?-14+28*p:s.camera==='orbit'?15*Math.cos(p*1.2):5, s.camera==='aerial'?27:9,60-18*p);
   camera.lookAt(0,12,-85);
   for(let i=0;i<count;i++)xyz.set([(rnd(i*3)-.5)*108+Math.sin(t+i)*.4,((rnd(i*3+1)*38-t*(s.weather==='snow'?1.8:12))%38+38)%38,-55+rnd(i*3+2)*115],i*3);
   particles.attributes.position.needsUpdate=true;
 },dispose(){geo.dispose();mat.dispose();particles.dispose();pmat.dispose()}};
}
export function drawHighlands(ctx:CanvasRenderingContext2D,w:number,h:number,s:Scene3D,c:Config,t:number){
 const night=s.lighting==='night',sky=ctx.createLinearGradient(0,0,0,h);
 sky.addColorStop(0,night?'#182943':'#86adc7');sky.addColorStop(1,night?'#5b626c':'#e0d9c9');ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
 const cols=night?['#59616c','#434b55','#323a46','#292e35']:['#8799a3','#a3937c','#89725c','#5e5046'];
 for(let layer=0;layer<4;layer++){
   const g=ctx.createLinearGradient(0,h*(.2+layer*.1),0,h);g.addColorStop(0,cols[layer]);g.addColorStop(1,night?'#1e2631':'#51463f');ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(0,h);
   for(let i=0;i<=110;i++){const x=i*w/110,phase=i*.037+t*.008*(layer+1),macro=noise(phase,layer*9,c.seed+layer),detail=noise(phase*5,layer*13,c.seed+71);const y=h*(.48+layer*.115-.26*macro-.065*detail);ctx.lineTo(x,y);}
   ctx.lineTo(w,h);ctx.fill();
 }
 if(s.weather==='snow')for(let i=0;i<120;i++){const x=((i*907.1+t*(5+i%4))%w),y=(i*473.3+t*(14+i%7))%h;ctx.fillStyle='#e4eaf0aa';ctx.beginPath();ctx.arc(x,y,1+i%3,0,Math.PI*2);ctx.fill()}
}
