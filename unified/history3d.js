import * as T from 'three'

// Batched, flat-shaded architecture. Dimensions in metres, camera looking down -Z.
export function buildPeriod(s,aspect){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(44,aspect,.1,160)
 const view=s.history.set,inside=['memory','chamber'].includes(view)
 const fog=inside?0x283239:0x9ba7a7
 scene.background=new T.Color(fog)
 scene.fog=new T.FogExp2(fog,inside?.026:.021)
 scene.add(new T.HemisphereLight(0xfff6e3,0x495364,1.25))
 const lamp=new T.DirectionalLight(0xffdfaa,2.4)
 lamp.position.set(-8,13,7);scene.add(lamp)
 const blocks=[],stone=0xaa9980,wood=0x613b2c,ink=0x293338
 function box(x,y,z,w,h,d,col,angle=0){blocks.push([x,y,z,w,h,d,col,angle])}
 function chair(x,z,k=1){
  box(x,.55*k,z,.74*k,.13*k,.7*k,wood)
  box(x,1*k,z-.31*k,.7*k,.68*k,.09*k,wood)
  for(const a of [-1,1])for(const b of [-1,1])box(x+a*.31*k,.26*k,z+b*.26*k,.07*k,.55*k,.07*k,ink)
 }
 box(0,-.12,0,100,.2,110,inside?0x705343:0x5b6061)
 if(inside){
  box(0,5,-7,27,11,.4,0x40505a)
  for(let i=-4;i<=4;i++){
   const x=i*2.7
   box(x,4.6,-6.65,1.82,5,.2,0xffdfac)
   for(const y of [3,4.5,6])box(x,y,-6.43,1.85,.06,.08,ink)
   box(x,4.6,-6.45,.08,5,.1,ink)
   box(x+1.32,4,-6.4,.26,8,.6,stone)
   box(x+1,0,-1,1.75,.025,10,0xad8961,-.21)
  }
  for(let i=-15;i<=15;i++)box(0,.015,i*.55,28,.025,.018,ink)
  if(view==='chamber'){
   for(let j=0;j<5;j++)for(const side of [-1,1]){
    const x=side*4,z=6-j*1.6
    box(x,.63,z-.65,5.8,1.22,.18,wood)
    box(x,1.25,z-.65,6,.12,.56,0x986949)
    for(let i=-2;i<=2;i++)chair(x+i*1.08,z)
   }
   box(0,.2,-4,17,.4,3,wood);box(0,1.24,-3,1.45,1.8,1,wood)
   box(0,2.2,-3,1.72,.13,1.16,stone)
   box(0,6.2,-6,25,.34,2,wood)
   for(let i=-34;i<=34;i++)box(i*.34,6.72,-5,.06,1,.06,ink)
   box(0,7.25,-5,25,.1,.2,wood)
  }else{
   chair(-.9,-.5,1.3);chair(.7,.24,.78)
   if(s.history.year===1945)box(-.3,.04,1,.55,.06,.35,0xf6deae,.32)
  }
 }else if(view==='government'){
  box(0,5,-3,33,10,6,stone)
  for(let i=-8;i<=8;i++)for(let j=0;j<3;j++)box(i*1.88,2+j*3,.1,1,2,.2,ink)
  for(let i=0;i<9;i++)box(0,i*.15,4-i*.28,19,.18,5,0xa99c89)
  for(let i=-3;i<=3;i++){
   const x=i*2.4
   box(x,5.5,3,.92,8.5,.92,0xd4c4a9)
   for(const y of [1.6,9.5])box(x,y,3,1.28,.52,1.24,stone)
  }
  box(0,10.2,2,18,1,5,stone)
  for(let i=0;i<18;i++)box(0,10.75+i*.14,2,18-i,.15,5,0xb9aa91)
  for(const x of [-14,14])box(x,11,-2,5,3,6,0x716353)
 }else{
  for(let i=0;i<9;i++)for(const side of [-1,1]){
   const z=6-i*6,x=side*8
   const floors=view==='ruins'?1+(i*7%4):4
   box(x,floors*1.5,z,6,floors*3,5.94,stone)
   for(let f=0;f<floors;f++)for(let j=-1;j<=1;j++)box(side*4.96,f*3+1.5,z+j*1.7,.12,1.9,1,ink)
   if(view==='ruins')for(let k=0;k<20;k++)box(side*(2+k%6*.53),.13,z+Math.sin(k)*3,.6,.38,.41,wood,k)
  }
 }
 const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial(),blocks.length)
 const dummy=new T.Object3D()
 blocks.forEach(([x,y,z,w,h,d,col,a],i)=>{
  dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.y=a;dummy.updateMatrix()
  mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,new T.Color(col))
 })
 scene.add(mesh)
 return {scene,camera,update(t,p){
  const q=p*p*(3-2*p)
  if(view==='government'){camera.position.set(-8+6*q,3+q,26-5*q);camera.lookAt(0,5.7,1)}
  else if(view==='chamber'){camera.position.set(-.9+1.8*q,5.7-1.9*q,12-3*q);camera.lookAt(0,2,-3)}
  else if(view==='memory'){camera.position.set(-2+q*2.7,2.2,6-q*1.2);camera.lookAt(0,1,0)}
  else{camera.position.set(1-q*2,2.5,9-7*q);camera.lookAt(0,3,-14)}
 }}
}
