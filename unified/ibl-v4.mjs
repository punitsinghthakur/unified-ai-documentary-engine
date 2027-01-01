import * as T from 'three'

// Original analytic radiance probe in linear RGB; not a downloaded HDRI or a
// reflection of actual geometry. The small equirectangular map contains values
// >1.0, then Three's existing PMREM generates a roughness-filtered environment.
export function hdrPixels(day,width=64){
 if(![64,128].includes(width))throw Error('Invalid IBL map size')
 const height=width/2,data=new Uint16Array(width*height*4)
 const az=day?-0.85:1.7,alt=day?.62:.86
 const sun=[Math.cos(alt)*Math.cos(az),Math.sin(alt),Math.cos(alt)*Math.sin(az)]
 let peak=0
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const phi=(y+.5)/height*Math.PI-Math.PI/2,theta=(x+.5)/width*Math.PI*2-Math.PI
  const up=Math.sin(phi),dx=Math.cos(phi)*Math.cos(theta),dz=Math.cos(phi)*Math.sin(theta)
  const dot=dx*sun[0]+up*sun[1]+dz*sun[2],sky=Math.max(0,up),horizon=1-Math.abs(up)
  const lobe=Math.exp((dot-1)*(day?34:52))*(day?5.0:2.4)
  const base=day?[.23+.33*sky+.10*horizon,.27+.36*sky+.10*horizon,.32+.42*sky+.10*horizon]:[.035+.09*sky,.055+.13*sky,.085+.20*sky]
  const tint=day?[1,.86,.63]:[.65,.82,1]
  const ground=up<0?(day?.72:.65):1,k=(y*width+x)*4
  for(let c=0;c<3;c++){const v=base[c]*ground+lobe*tint[c];peak=Math.max(peak,v);data[k+c]=T.DataUtils.toHalfFloat(v)}
  data[k+3]=T.DataUtils.toHalfFloat(1)
 }
 return {data,width,height,peak}
}
// The scoped variant keeps the very same filtered HDR on moving characters and
// named architectural accents. Large-area terrain, vegetation and water use
// the existing direct/hemisphere lights. Existing full-scene mode is unchanged.
export function applyIblMaterials(scene,texture,day,scope='full'){
 if(!['full','cast-accent'].includes(scope))throw Error('Invalid IBL scope')
 const previous=scene.environment,all=new Set(),selected=new Set(),materials=new Map()
 scene.traverse(o=>{
  let cast=false
  for(let a=o;a&&!cast;a=a.parent)cast=a.userData.v4IblCast===true
  for(const m of Array.isArray(o.material)?o.material:[o.material]){
   if(!m?.isMeshStandardMaterial)continue
   all.add(m)
   if(scope==='full'||cast||['trim','shrine-lamp'].includes(m.name))selected.add(m)
  }
 })
 if(scope==='full')scene.environment=texture
 for(const m of selected){
  materials.set(m,{intensity:m.envMapIntensity,map:m.envMap})
  m.envMapIntensity=day?.48:.35
  if(scope==='cast-accent'){m.envMap=texture;m.needsUpdate=true}
 }
 return {scope,materials:selected.size,totalMaterials:all.size,names:[...selected].map(m=>m.name).sort(),dispose(){
  scene.environment=previous
  for(const [m,old] of materials){
   m.envMapIntensity=old.intensity
   if(scope==='cast-accent'){m.envMap=old.map;m.needsUpdate=true}
  }
 }}
}
export function installIbl(renderer,scene,day,scope='full'){
 const start=performance.now(),src=hdrPixels(day)
 const texture=new T.DataTexture(src.data,src.width,src.height,T.RGBAFormat,T.HalfFloatType)
 texture.mapping=T.EquirectangularReflectionMapping;texture.colorSpace=T.LinearSRGBColorSpace
 texture.minFilter=texture.magFilter=T.LinearFilter;texture.generateMipmaps=false;texture.needsUpdate=true
 const generator=new T.PMREMGenerator(renderer)
 let target
 try{
  target=generator.fromEquirectangular(texture)
  renderer.getContext().finish() // include actual prefilter work in startup measurement
 }catch(e){target?.dispose();throw e}
 finally{generator.dispose();texture.dispose()}
 let applied
 try{applied=applyIblMaterials(scene,target.texture,day,scope)}
 catch(e){target.dispose();throw e}
 return {stats:{active:true,source:'original-synthetic-linear-hdr',width:src.width,height:src.height,
  peakRadiance:src.peak,sourceBytes:src.data.byteLength,pmremWidth:target.width,pmremHeight:target.height,
  pmremBytes:target.width*target.height*8,initMs:performance.now()-start,scope:applied.scope,materials:applied.materials,totalMaterials:applied.totalMaterials,materialNames:applied.names},dispose(){
  applied.dispose()
  target.dispose()
 }}
}
