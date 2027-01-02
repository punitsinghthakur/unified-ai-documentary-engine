// Original seamless multiscale procedural PBR; bounded texture memory and no
// external inputs. Values are deliberately stylized rather than photo scans.
import {seedRandom} from './environment-resources.mjs'
const clamp=x=>Math.max(0,Math.min(1,x))
export function cinematicMaps(kind,size,seed){
 if(!['soil','leaf','wood','stone','plaster','roof'].includes(kind)||![64,128,256].includes(size))throw Error('Unsupported cinematic material')
 const rnd=seedRandom(seed),grids=[4,8,16,32,64].map(n=>({n,a:Float32Array.from({length:n*n},()=>rnd())}))
 const smooth=x=>x*x*(3-2*x)
 const sample=(g,u,v)=>{
  const x=((u%1+1)%1)*g.n,y=((v%1+1)%1)*g.n,i=Math.floor(x),j=Math.floor(y),a=smooth(x-i),b=smooth(y-j)
  const at=(x,y)=>g.a[((y+g.n)%g.n)*g.n+(x+g.n)%g.n]
  return (at(i,j)*(1-a)+at(i+1,j)*a)*(1-b)+(at(i,j+1)*(1-a)+at(i+1,j+1)*a)*b
 }
 const noise=(u,v)=>grids.reduce((s,g,i)=>s+(sample(g,u,v)-.5)*[.40,.27,.18,.10,.05][i],0)
 const h=new Float32Array(size*size),tone=new Float32Array(h.length)
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=x/size,v=y/size,n=noise(u,v),fine=sample(grids[4],u,v)-.5
  let relief=.5+n,albedo=.71+n*1.05+fine*.09
  if(kind==='wood'){
   const grain=Math.sin((u*23+noise(u,v)*1.8)*Math.PI*2),groove=Math.pow(.5+.5*grain,5)
   relief=.65-.38*groove+n*.45;albedo=.82-.39*groove+n*.40
  }else if(kind==='plaster'){relief=.51+n*.65+fine*.08;albedo=.78+n*1.35+fine*.15}
  else if(kind==='stone'||kind==='roof'){
   const rows=kind==='roof'?8:5,cols=kind==='roof'?5:4,rv=v*rows,row=Math.floor(rv),cu=(u*cols+(row%2)*.5)%1
   const edge=Math.min(cu,1-cu,rv%1,1-rv%1),brick=smooth(clamp(edge/.085))
   relief=.27+brick*.30+n*.32;albedo=.43+brick*(.36+n*.46)+fine*.09
  }else if(kind==='soil'){relief=.5+n*.85+fine*.15;albedo=.74+n*.75+fine*.15}
  else {relief=.45+n+fine*.10;albedo=.68+n*1.20+fine*.14}
  h[y*size+x]=clamp(relief);tone[y*size+x]=clamp(albedo)
 }
 const colour=new Uint8Array(size*size*4),normal=new Uint8Array(colour.length),roughness=new Uint8Array(colour.length)
 const at=(x,y)=>h[((y+size)%size)*size+(x+size)%size]
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=y*size+x,k=i*4,c=Math.round(255*tone[i]),dx=(at(x-1,y)-at(x+1,y))*2.4,dy=(at(x,y-1)-at(x,y+1))*2.4,len=Math.hypot(dx,dy,1)
  colour.set([c,c,c,255],k);normal.set([Math.round(127.5+127.5*dx/len),Math.round(127.5+127.5*dy/len),Math.round(127.5+127.5/len),255],k)
  const r=Math.round(170+75*h[i]);roughness.set([r,r,r,255],k)
 }
 return {colour,normal,roughness}
}
