import * as T from 'three'
import {VILLAGE_HUTS,VILLAGE_LAMPS,villageTrees} from './village-layout.mjs'

export const seedRandom=seed=>{let n=seed>>>0;return()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)}
const clamp=x=>Math.max(0,Math.min(1,x))
const kinds=['plaster','stone','roof','wood','soil','leaf']
// Procedural, repeatable data maps. RGB normal, G roughness, sRGB colour;
// no network, image model or canvas required. Height is an input to normals,
// not a displaced physical surface.
export function materialMaps(kind,size,seed){
 if(!kinds.includes(kind)||![64,128,256].includes(size))throw Error('Unsupported material recipe')
 const rnd=seedRandom(seed),h=new Float32Array(size*size)
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=x/size,v=y/size,n=rnd(),wave=.5+.5*Math.sin(u*Math.PI*8+Math.sin(v*Math.PI*6))
  let val=.46+.2*(n-.5)+.16*(wave-.5)
  if(kind==='roof')val+=.23*Math.sin(u*Math.PI*12)**2-.17*(v*8%1>.92)
  if(kind==='stone'){const row=Math.floor(v*8),a=((u*5+(row%2)*.5)%1);val+=a>.075&&v*8%1>.10?.16:-.17}
  if(kind==='wood')val+=.22*Math.sin(u*Math.PI*32+Math.sin(v*Math.PI*4)*.45)
  if(kind==='soil')val+=.1*Math.sin(v*Math.PI*16+u*18)
  if(kind==='leaf')val+=.11*Math.sin((u+v)*Math.PI*12)
  h[y*size+x]=clamp(val)
 }
 const colour=new Uint8Array(size*size*4),normal=new Uint8Array(colour.length),roughness=new Uint8Array(colour.length)
 const at=(x,y)=>h[((y+size)%size)*size+(x+size)%size]
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const k=(y*size+x)*4,v=at(x,y),c=Math.round(171+v*84)
  colour.set([c,c,c,255],k)
  const dx=(at(x-1,y)-at(x+1,y))*.9,dy=(at(x,y-1)-at(x,y+1))*.9,len=Math.hypot(dx,dy,1)
  normal.set([Math.round(127.5+127.5*dx/len),Math.round(127.5+127.5*dy/len),Math.round(127.5+127.5/len),255],k)
  const r=Math.round(180+v*74);roughness.set([r,r,r,255],k)
 }
 return {colour,normal,roughness}
}
function dataTexture(bytes,size,isColour){
 const t=new T.DataTexture(bytes,size,size,T.RGBAFormat)
 t.colorSpace=isColour?T.SRGBColorSpace:T.NoColorSpace
 t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter
 t.generateMipmaps=true;t.needsUpdate=true;return t
}
export function buildVillageV4(scene,{graphics,seed,textures=true,day=false}){
 const {profile,settings,kit}=graphics
 if(!kit||profile==='legacy')throw Error('V4 kit not selected')
 const root=new T.Group();root.name=kit.id;scene.add(root)
 const random=seedRandom(seed),materials=new Map(),maps=new Map(),batches=new Map()
 const geom={
  box:new T.BoxGeometry(1,1,1),trunk:new T.CylinderGeometry(.55,1,1,8),
  crown:new T.IcosahedronGeometry(1,settings.detail===0?0:1),
  cone:new T.ConeGeometry(1,1,5),pot:new T.CylinderGeometry(.65,1,1,10)
 }
 function mat(name,color,kind,extra={}){
  if(materials.has(name))return materials.get(name)
  const m=new T.MeshStandardMaterial({name,color,metalness:0,roughness:kind==='roof'?.87:.95,...extra})
  if(textures&&kind){
   if(!maps.has(kind)){
    const a=materialMaps(kind,settings.size,seed+kinds.indexOf(kind)*97)
    maps.set(kind,{map:dataTexture(a.colour,settings.size,true),normalMap:dataTexture(a.normal,settings.size,false),roughnessMap:dataTexture(a.roughness,settings.size,false)})
   }
   Object.assign(m,maps.get(kind));m.normalScale.setScalar(kind==='leaf'?.25:.65)
  }
  materials.set(name,m);return m
 }
 const stone=mat('stone','#776a52','stone'),wood=mat('timber','#563b24','wood'),dark=mat('door-shadow','#2d2119','wood'),
  ground=mat('earth','#686044','soil'),path=mat('path','#9a7954','soil'),
  bark=mat('bark','#503524','wood'),leaves=mat('foliage','#385634','leaf'),
  grass=mat('grass','#536337','leaf'),clay=mat('clay','#995637','roof'),
  light=mat('lamp','#ffc36e',null,{emissive:'#ff9d32',emissiveIntensity:day?.5:2.8})
 const dummy=new T.Object3D()
 // Chunks bound culling cost; static matrices/colours are set once. Geometry
 // and materials are owned by this scene/context and never alter actor assets.
 function part(shape,m,x,y,z,sx,sy,sz,rz=0,ry=0,shadow=true,tint=1){
  const cell=Math.floor(z/7),key=[shape,m.name,cell,shadow].join(':')
  if(!batches.has(key))batches.set(key,{shape,m,shadow,items:[]})
  dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);dummy.rotation.set(0,ry,rz);dummy.updateMatrix()
  batches.get(key).items.push({matrix:dummy.matrix.clone(),color:new T.Color(tint,tint,tint)})
 }
 part('box',ground,0,-.09,-3,30,.16,32,0,0,false)
 part('box',path,0,-.018,-3,2.6,.036,28,0,0,false)
 // Cobble shoulders outside the walk corridor, not a new collision surface.
 for(let i=0;i<46;i++)for(const side of [-1,1]){
  const z=-14+i*.53,x=side*(1.45+random()*.16)
  part('box',stone,x,.035,z,.26+random()*.17,.075,.30+random()*.13,0,(random()-.5)*.5,false,.8+random()*.3)
 }
 // Preserve the established hut positions/scales and door centres. Parametric
 // facade pieces and roof tile bands are shared batches, rather than per-house meshes.
 for(const [i,[x,z,k]] of VILLAGE_HUTS.entries()){
  const walls=['#bba07d','#b79773','#a99c83','#beaa88','#a98f73']
  const wall=mat('plaster-'+i,walls[i],'plaster'),roof=mat('roof-'+i,i%2?'#944e32':'#86503b','roof')
  const b=(m,dx,y,dz,w,h,d,a=0,shadow=true,tint=1)=>part('box',m,x+dx*k,y*k,z+dz*k,w*k,h*k,d*k,a,0,shadow,tint)
  b(stone,0,.12,0,2.9,.24,2.7);b(wall,0,1.08,0,2.7,1.92,2.5)
  b(wood,0,2.02,0,2.85,.14,2.65)
  for(const side of [-1,1]){
   b(roof,side*.73,2.24,0,1.68,.19,2.96,-side*.40)
   for(let j=0;j<(settings.detail===0?4:8);j++){
    const a=(j+.5)/(settings.detail===0?4:8),dx=side*(.08+1.38*a),y=2.56-.59*a
    b(roof,dx,y,0,settings.detail===0?.36:.185,.08,3.03,-side*.40,true,.86+random()*.28)
   }
   b(wood,side*1.38,2,0,.11,.15,3.05)
  }
  b(dark,0,.73,1.265,.79,1.43,.08)
  for(let j=0;j<4;j++)b(wood,-.29+j*.19,.73,1.32,.17,1.35,.055,0,true,.86+j*.04)
  for(const dx of [-.43,.43])b(wood,dx,.77,1.34,.10,1.52,.15)
  b(wood,0,1.52,1.34,.96,.13,.15);b(stone,0,.075,1.50,1.15,.15,.42)
  b(dark,.86,1.28,1.28,.55,.57,.07)
  for(const dx of [.55,1.17])b(wood,dx,1.28,1.34,.08,.67,.11)
  for(const y of [.95,1.60])b(wood,.86,y,1.34,.67,.08,.11)
  b(wood,.86,1.28,1.35,.065,.56,.10);b(wood,.86,1.28,1.35,.55,.06,.10)
  // Base stones, lintel and small roof edge accents; no collision in lane.
  if(settings.detail)for(let j=0;j<7;j++)b(stone,-1.18+j*.39,.35,1.27,.35,.17,.075,0,false,.85+random()*.25)
  const lampX=x-.60*k
  part('pot',clay,lampX,.075*k,z+1.51*k,.14*k,.12*k,.14*k)
  part('crown',light,lampX,.19*k,z+1.51*k,.046*k,.10*k,.046*k,0,0,false)
 }
 for(const [x,z] of VILLAGE_LAMPS){
  part('trunk',wood,x,.56,z,.07,1.12,.07)
  part('box',wood,x,1.12,z,.16,.08,.16)
  part('crown',light,x,1.26,z,.085,.14,.085,0,0,false)
 }
 // The same legacy tree plot; avoid overlapping hut envelopes and add a
 // distant seeded row outside the village. Low-detail silhouettes are intentional.
 const trees=villageTrees().filter(({x,z})=>VILLAGE_HUTS.every(([hx,hz,k])=>Math.abs(x-hx)>1.65*k||Math.abs(z-hz)>1.65*k))
 for(let i=0;i<12;i++)trees.push({x:(i%2?-1:1)*(6.3+random()*3.5),z:-14+Math.floor(i/2)*4.0,k:.9+random()*.44})
 for(const {x,z,k} of trees){
  part('trunk',bark,x,1.50*k,z,.26*k,3*k,.26*k)
  for(const side of [-1,1])part('trunk',bark,x+side*.31*k,2.06*k,z,.10*k,.9*k,.10*k,-side*.56)
  const crowns=settings.detail===0?3:5
  for(let j=0;j<crowns;j++){
   const a=j*2.4
   part('crown',leaves,x+Math.cos(a)*.62*k,(3.05+(j%2)*.38)*k,z+Math.sin(a)*.55*k,.91*k,.91*k,.84*k,0,a,true,.69+random()*.38)
  }
 }
 for(let i=0;i<(settings.detail===0?45:100);i++){
  const x=(random()>.5?1:-1)*(2+random()*7),z=-14+random()*23
  if(VILLAGE_HUTS.some(([hx,hz,k])=>Math.abs(x-hx)<1.55*k&&Math.abs(z-hz)<1.65*k))continue
  part('cone',grass,x,.12,z,.13,.24+random()*.15,.11,(random()-.5)*.25,random()*6,false,.75+random()*.35)
 }
 let instances=0
 for(const b of batches.values()){
  const o=new T.InstancedMesh(geom[b.shape],b.m,b.items.length)
  o.name='v4:'+b.m.name;o.castShadow=b.shadow;o.receiveShadow=true
  b.items.forEach((item,i)=>{o.setMatrixAt(i,item.matrix);o.setColorAt(i,item.color)})
  o.instanceMatrix.needsUpdate=true;o.instanceColor.needsUpdate=true;o.computeBoundingBox();o.computeBoundingSphere()
  root.add(o);instances+=b.items.length
 }
 if(!day){
  const lamp=new T.PointLight('#ffb360',5,5,2);lamp.position.set(-1.4,1.4,1.7);root.add(lamp)
  const distant=new T.PointLight('#ffb360',4,5,2);distant.position.set(1.4,1.4,-2.5);root.add(distant)
 }
 const stats={kit:kit.id,revision:kit.revision,profile,seed,instances,batches:batches.size,geometries:Object.keys(geom).length,materials:materials.size,textures:maps.size*3}
 return {root,stats,dispose(){root.removeFromParent();root.traverse(o=>{if(o.isInstancedMesh)o.dispose()});Object.values(geom).forEach(g=>g.dispose());materials.forEach(m=>m.dispose());maps.forEach(set=>Object.values(set).forEach(t=>t.dispose()))}}
}
