import * as T from 'three'
import {seedRandom} from './environment-resources.mjs'
const cycle=(v,n)=>((v%n)+n)%n

// Atmospheric motes reuse the same single-draw, fixed-capacity Points pool
// ownership pattern as lamp smoke. Leaves instead use real instanced geometry.
export function leafPool(root,seed,detail,height){
 const count=[24,38,56][detail],rand=seedRandom(seed+4152),dummy=new T.Object3D()
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute([0,0,-.5,-.28,.04,-.12,-.18,0,.28,0,0,.5,.18,0,.28,.28,.04,-.12,0,.10,0],3))
 geo.setIndex([0,1,6,1,2,6,2,3,6,3,4,6,4,5,6,5,0,6]);geo.computeVertexNormals()
 const mat=new T.MeshStandardMaterial({color:'#b2a05c',roughness:.9,side:T.DoubleSide})
 const mesh=new T.InstancedMesh(geo,mat,count);mesh.name='v4b2-leaves';mesh.frustumCulled=false
 const samples=Array.from({length:count},(_,i)=>{
  mesh.setColorAt(i,new T.Color().setHSL(.07+rand()*.09,.45,.34+rand()*.22))
  return {x:rand()*12,z:rand()*13-8,phase:rand(),speed:.30+.30*rand(),size:.14+.12*rand(),rot:rand()*Math.PI*2}
 })
 mesh.instanceColor.needsUpdate=true;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(mesh)
 return {count,update(t){
  for(let i=0;i<count;i++){
   const a=samples[i],x=cycle(a.x+t*a.speed,12)-6,y=.3+cycle(a.phase-t*.12,1)*3.3,z=a.z+Math.sin(t*.7+a.rot)*.30
   dummy.position.set(x,Math.max(0,height?.(x,z)??0)+y,z)
   dummy.rotation.set(a.rot+t*.85, a.rot+t*.50, Math.sin(t*1.7+a.rot)*1.4)
   dummy.scale.setScalar(a.size);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix)
  }
  mesh.instanceMatrix.needsUpdate=true
 },dispose(){mesh.dispose();geo.dispose();mat.dispose()}}
}
// Three bounded, depth-tested tapered quads oriented around a fixed world
// ray, not screen overlays or physical volumetric scattering. Additive core
// fades smoothly across the cone and at both ends.
export function shaftPool(root,day){
 const beams=day?[
  {a:[-4.7,7,-5.2],b:[.75,.35,-1.0],w:.90},
  {a:[-3.1,6.5,-7.2],b:[2.4,.4,-3.1],w:.68},
  {a:[-5.1,6,-8.5],b:[-.6,1,-3.2],w:.60}
 ]:[
  {a:[-2.2,6,-7],b:[1.4,.5,-2],w:.85},
  {a:[-4.5,6,-8],b:[-.2,.55,-3],w:.65}
 ]
 const count=beams.length,data=new Float32Array(count*12),uv=[],ix=[]
 for(let i=0;i<count;i++){uv.push(0,0,1,0,1,1,0,1);const j=i*4;ix.push(j,j+1,j+2,j,j+2,j+3)}
 const geometry=new T.BufferGeometry(),attr=new T.BufferAttribute(data,3).setUsage(T.DynamicDrawUsage)
 geometry.setAttribute('position',attr);geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.setIndex(ix)
 const material=new T.ShaderMaterial({uniforms:{tint:{value:new T.Color(day?'#ffde9c':'#9fc9ff')},strength:{value:day?.19:.13}},
  vertexShader:`varying vec2 vBeam;void main(){vBeam=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
  fragmentShader:`varying vec2 vBeam;uniform vec3 tint;uniform float strength;void main(){
    float across=pow(max(0.0,1.0-abs(vBeam.x*2.0-1.0)),1.8);
    float along=smoothstep(0.0,0.18,vBeam.y)*(1.0-smoothstep(0.68,1.0,vBeam.y));
    gl_FragColor=vec4(tint,strength*across*along);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`,transparent:true,depthWrite:false,depthTest:true,side:T.DoubleSide,blending:T.AdditiveBlending})
 const mesh=new T.Mesh(geometry,material);mesh.name='v4b2-light-shafts';mesh.frustumCulled=false;root.add(mesh)
 const start=new T.Vector3(),end=new T.Vector3(),axis=new T.Vector3(),view=new T.Vector3(),side=new T.Vector3(),v=new T.Vector3()
 return {count,update(_t,camera){
  for(let i=0;i<count;i++){
   const beam=beams[i];start.fromArray(beam.a);end.fromArray(beam.b)
   axis.subVectors(end,start);view.subVectors(camera.position,start)
   side.crossVectors(axis,view)
   if(side.lengthSq()<1e-7)side.set(1,0,0)
   side.normalize()
   const k=i*12
   v.copy(start).addScaledVector(side,-beam.w*.10).toArray(data,k)
   v.copy(start).addScaledVector(side,beam.w*.10).toArray(data,k+3)
   v.copy(end).addScaledVector(side,beam.w).toArray(data,k+6)
   v.copy(end).addScaledVector(side,-beam.w).toArray(data,k+9)
  }
  attr.needsUpdate=true
 },dispose(){geometry.dispose();material.dispose()}}
}
// Keep original coverage/direction and one dynamic map; lower only map size.
// Fast remains shadow-free and the global disabled flag takes precedence.
export function shadowBudget(key,graphics,enabled){
 const original=key.shadow.mapSize.x,active=enabled&&key.castShadow&&graphics.settings.shadows
 if(active){const n=graphics.profile==='cinematic'?1024:512;key.shadow.mapSize.set(n,n)}
 return {active:!!active,previousSize:original,effectiveSize:active?key.shadow.mapSize.x:enabled&&key.castShadow?original:0,mode:active?'smaller-dynamic-map':'no-change'}
}
