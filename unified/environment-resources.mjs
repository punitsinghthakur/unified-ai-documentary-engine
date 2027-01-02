import * as T from 'three'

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
export function createEnvironmentResources(scene,{graphics,seed,textures=true,spatialXY=false,mapRecipe=materialMaps,cinematic=false}){
 const {profile,settings,kit}=graphics
 if(!kit||profile==='legacy')throw Error('V4 kit not selected')
 const root=new T.Group();root.name=kit.id;scene.add(root)
 const materials=new Map(),maps=new Map(),batches=new Map()
 const geom={
  box:new T.BoxGeometry(1,1,1),trunk:new T.CylinderGeometry(.55,1,1,8),
  crown:new T.IcosahedronGeometry(1,settings.detail===0?0:1),
  cone:new T.ConeGeometry(1,1,5),pot:new T.CylinderGeometry(.65,1,1,10)
 }
 if(cinematic){
  geom.branch=new T.CylinderGeometry(.44,1,1,10)
  geom.leafCluster=new T.IcosahedronGeometry(1,1)
  geom.rock=new T.DodecahedronGeometry(1,0)
  geom.blade=new T.ConeGeometry(1,1,4)
 }
 function mat(name,color,kind,extra={}){
  if(materials.has(name))return materials.get(name)
  const m=new T.MeshStandardMaterial({name,color,metalness:0,roughness:kind==='roof'?.87:.95,...extra})
  if(textures&&kind){
   if(!maps.has(kind)){
    const a=mapRecipe(kind,settings.size,seed+kinds.indexOf(kind)*97)
    maps.set(kind,{map:dataTexture(a.colour,settings.size,true),normalMap:dataTexture(a.normal,settings.size,false),roughnessMap:dataTexture(a.roughness,settings.size,false)})
   }
   Object.assign(m,maps.get(kind));m.normalScale.setScalar(kind==='leaf'?.25:.65)
  }
  materials.set(name,m);return m
 }
 const dummy=new T.Object3D()
 // Chunks bound culling cost; static matrices/colours are set once. Geometry
 // and materials are owned by this scene/context and never alter actor assets.
 function part(shape,m,x,y,z,sx,sy,sz,rz=0,ry=0,shadow=true,tint=1){
  const cell=spatialXY?Math.floor(x/7)+","+Math.floor(z/7):Math.floor(z/7),key=[shape,m.name,cell,shadow].join(':')
  if(!batches.has(key))batches.set(key,{shape,m,shadow,items:[]})
  dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);dummy.rotation.set(0,ry,rz);dummy.updateMatrix()
  batches.get(key).items.push({matrix:dummy.matrix.clone(),color:new T.Color(tint,tint,tint)})
 }
 function finish(lod={}){
  let instances=0
  const lodPairs=[]
  for(const b of batches.values()){
   const make=geometry=>{
    const o=new T.InstancedMesh(geometry,b.m,b.items.length)
    o.name='v4:'+b.m.name;o.castShadow=b.shadow;o.receiveShadow=true
    b.items.forEach((item,i)=>{o.setMatrixAt(i,item.matrix);o.setColorAt(i,item.color)})
    o.instanceMatrix.needsUpdate=true;o.instanceColor.needsUpdate=true;o.computeBoundingBox();o.computeBoundingSphere()
    root.add(o);return o
   }
   const o=make(geom[b.shape]);instances+=b.items.length
   if(lod[b.shape]){
    const far=make(geom[lod[b.shape].far]);far.visible=false
    const center=o.boundingBox.getCenter(new T.Vector3())
    lodPairs.push({near:o,far,center,distance:lod[b.shape].distance})
   }
  }
  const stats={kit:kit.id,revision:kit.revision,profile,seed,instances,batches:batches.size,geometries:Object.keys(geom).length,materials:materials.size,textures:maps.size*3}
  if(lodPairs.length)stats.lod={pairs:lodPairs.length,near:lodPairs.length,far:0}
  const updateLOD=camera=>{
   let near=0
   for(const p of lodPairs){
    const visible=camera.position.distanceToSquared(p.center)<p.distance*p.distance
    p.near.visible=visible;p.far.visible=!visible
    if(visible)near++
   }
   if(lodPairs.length)Object.assign(stats.lod,{near,far:lodPairs.length-near})
  }
  return {root,stats,updateLOD,dispose(){root.removeFromParent();root.traverse(o=>{if(o.isInstancedMesh)o.dispose()});Object.values(geom).forEach(g=>g.dispose());materials.forEach(m=>m.dispose());maps.forEach(set=>Object.values(set).forEach(t=>t.dispose()))}}
 }
 return {root,geom,mat,part,finish}
}
