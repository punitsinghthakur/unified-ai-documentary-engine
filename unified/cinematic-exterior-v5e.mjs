// CPU-only original art direction. Existing kit positions and the unobstructed
// walk corridor stay fixed; instanced vegetation and roof details are bounded.
import * as T from 'three'
import {VILLAGE_HUTS,VILLAGE_LAMPS,villageTrees} from './village-layout.mjs'
import {createEnvironmentResources,seedRandom} from './environment-resources.mjs'
import {cinematicMaps} from './cinematic-materials-v5e.mjs'
export function buildCinematicExterior(scene,{graphics,seed,textures=true,day=false,forest=false}){
 const R=seedRandom(seed+5102),{settings}=graphics,detail=settings.detail>0
 const {root,mat,part,finish}=createEnvironmentResources(scene,{graphics,seed,textures,spatialXY:true,mapRecipe:cinematicMaps,cinematic:true})
 const earth=mat('earth','#6b684a','soil'),track=mat('track','#82765c','soil'),moss=mat('moss','#536947','leaf'),
  bark=mat('bark','#6e513c','wood'),barkDark=mat('bark-dark','#493c2f','wood'),
  green=mat('leaf','#526d3b','leaf'),darkGreen=mat('leaf-dark','#344f3b','leaf'),lightGreen=mat('leaf-light','#769058','leaf'),
  stone=mat('stone','#8a8774','stone'),wood=mat('timber','#765039','wood'),darkWood=mat('dark-timber','#3b2b23','wood'),
  clay=mat('clay','#ac6945','roof'),glow=mat('amber-glass','#ffca79',null,{emissive:'#ff9b39',emissiveIntensity:day?.2:1.8})
 const box=(m,x,y,z,w,h,d,rz=0,ry=0,shadow=true,tint=1)=>part('box',m,x,y,z,w,h,d,rz,ry,shadow,tint)
 // Continuous terrain UVs and a gently irregular path edge, without tile
 // seams or a raised walk surface. Keep the clear middle lane and actor marks.
 const custom=[]
 const floorGeo=new T.PlaneGeometry(30,34)
 floorGeo.rotateX(-Math.PI/2)
 const floorUv=floorGeo.attributes.uv
 for(let i=0;i<floorUv.count;i++)floorUv.setXY(i,floorUv.getX(i)*8,floorUv.getY(i)*9)
 const floor=new T.Mesh(floorGeo,earth);floor.position.set(0,-.016,-3);floor.receiveShadow=true;root.add(floor);custom.push(floorGeo)
 const pos=[],uv=[],indices=[]
 for(let i=0;i<=56;i++){
  const z=-18+i*.5,w=(forest?2.35:2.65)+.17*Math.sin(z*.9)+.10*Math.sin(z*2.4)
  for(const d of [-1,1]){
   const x=d*w/2+.075*Math.sin(z*1.7)
   pos.push(x,0,z);uv.push((x+1.5)/3,(z+18)/5.5)
  }
  if(i){const a=2*i-2;indices.push(a,a+2,a+1,a+1,a+2,a+3)}
 }
 const pathGeo=new T.BufferGeometry();pathGeo.setAttribute('position',new T.Float32BufferAttribute(pos,3));pathGeo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));pathGeo.setIndex(indices);pathGeo.computeVertexNormals()
 const trail=new T.Mesh(pathGeo,track);trail.receiveShadow=true;root.add(trail);custom.push(pathGeo)
 for(let z=-17;z<=10;z+=1.5){
  const w=(forest?2.35:2.65)+.17*Math.sin(z*.9)+.10*Math.sin(z*2.4)
  for(const d of [-1,1])for(let n=0;n<3;n++)part('rock',stone,d*(w/2+.10+R()*.32),.025,z+(R()-.5)*1.4,.10+R()*.13,.035+R()*.045,.08+R()*.13,0,R()*6,false,.67+R()*.4)
 }
 const clear=(x,z)=>forest||VILLAGE_HUTS.every(([hx,hz,k])=>Math.abs(x-hx)>1.62*k||Math.abs(z-hz)>1.8*k)
 function tree(x,z,k){
  const y=3.7*k,lean=(R()-.5)*.15, trunk=R()<.35?barkDark:bark
  part('branch',trunk,x,y*.43,z,.26*k,y*.86,.25*k,lean,0,true,.83+R()*.25)
  // Tapered lower buttress roots and irregular forked branches.
  for(let j=0;j<4;j++){
   const a=j*Math.PI/2+R()*.3
   part('branch',trunk,x+Math.cos(a)*.24*k,.21*k,z+Math.sin(a)*.24*k,.14*k,.69*k,.13*k,Math.cos(a)*1.0,a,true)
  }
  for(let j=0;j<5;j++){
   const a=j*2.4+R()*.5,dx=Math.cos(a),dz=Math.sin(a),top=y*(.72+j*.045)
   part('branch',trunk,x+dx*.39*k,top-.32*k,z+dz*.39*k,.105*k,1.35*k,.105*k,-dx*.65,a,true)
   const m=j%3===0?darkGreen:j%3===1?green:lightGreen
   part('leafCluster',m,x+dx*.75*k,top+.54*k,z+dz*.69*k,.91*k,.63*k,.78*k,0,a,true,.79+R()*.31)
   if(detail)for(let n=0;n<3;n++){
    const b=a+n*2.15
    part('leafCluster',n%2?green:darkGreen,x+dx*.75*k+Math.cos(b)*.58*k,top+.64*k+(R()-.5)*.35*k,z+dz*.69*k+Math.sin(b)*.49*k,.49*k,.38*k,.49*k,0,b,false,.75+R()*.42)
   }
  }
  part('leafCluster',green,x,y+.40*k,z,1.14*k,.83*k,.94*k,0,R()*6,true)
 }
 const trees=forest?[]:villageTrees().filter(({x,z})=>clear(x,z))
 if(forest){
  for(let i=0;i<15;i++)for(const d of [-1,1])trees.push({x:d*(2.15+R()*2.0),z:6-i*1.55+(R()-.5)*.6,k:.88+R()*.60})
  for(let i=0;i<14;i++)trees.push({x:(i%2?1:-1)*(5.6+R()*4),z:4-Math.floor(i/2)*3.15,k:1+R()*.60})
 }else for(let i=0;i<18;i++)trees.push({x:(i%2?1:-1)*(6.2+R()*2.8),z:8-Math.floor(i/2)*3.2,k:.95+R()*.5})
 trees.forEach(({x,z,k})=>tree(x,z,k))
 // Low shrubs and grass clusters add scale while leaving all actor marks clear.
 for(let i=0;i<(detail?220:95);i++){
  const x=(R()<.5?-1:1)*(1.58+R()*6.5),z=-16+R()*25
  if(!clear(x,z))continue
  const k=.65+R()*.9
  if(i%7===0){
   for(let n=0;n<3;n++)part('leafCluster',n%2?lightGreen:darkGreen,x+(n-1)*.19*k,.18*k,z,.28*k,.21*k,.27*k,0,R()*6,false)
  }else for(let n=0;n<3;n++)part('blade',n%2?green:moss,x+(n-1)*.075*k,.10*k,z+(R()-.5)*.12,.042*k,.20*k,.06*k,(n-1)*.40,R()*6,false,.8+R()*.35)
 }
 if(!forest){
  for(const [i,[x,z,k]] of VILLAGE_HUTS.entries()){
   const wall=mat('wall-'+i,['#bda181','#c2a98c','#a49b83','#b8a180','#b49a7f'][i],'plaster')
   const roof=mat('roof-'+i,i%2?'#995039':'#a66a42','roof')
   const b=(m,dx,y,dz,w,h,d,rz=0,ry=0,shadow=true,tint=1)=>box(m,x+dx*k,y*k,z+dz*k,w*k,h*k,d*k,rz,ry,shadow,tint)
   b(stone,0,.13,0,2.92,.26,2.8);b(wall,0,1.16,0,2.72,2.00,2.5)
   // Projecting timber frame, gable infill, layered tile rows and structural eaves.
   b(wood,0,2.12,0,2.98,.15,2.75)
   for(const d of [-1,1]){
    b(roof,d*.75,2.36,0,1.82,.17,3.05,-d*.46)
    for(let j=0;j<(detail?7:4);j++)for(let n=0;n<(detail?7:4);n++){
     const rows=detail?7:4,along=detail?7:4,f=(j+.5)/rows
     b(roof,d*(.10+1.48*f),2.79-.74*f,-1.38+(n+.5)*2.76/along,1.55/rows+.045,.082,2.76/along+.045,-d*.46,0,true,.70+R()*.43)
    }
    b(darkWood,d*1.52,2.02,0,.14,.20,3.2)
    for(let n=0;n<5;n++)b(wood,d*1.39,1.99,-1.25+n*.61,.25,.13,.12)
    b(wood,d*1.35,1.06,1.26,.13,2.0,.16)
   }
   b(roof,0,2.82,0,.22,.15,3.14)
   b(wall,0,2.33,0,1.47,.40,2.43)
   b(darkWood,0,.87,1.267,.86,1.65,.085)
   for(let n=0;n<5;n++)b(wood,-.34+n*.17,.87,1.325,.15,1.55,.075,0,0,true,.76+R()*.30)
   for(const d of [-1,1])b(darkWood,d*.48,.91,1.36,.13,1.81,.16)
   b(darkWood,0,1.80,1.36,1.12,.13,.18)
   b(stone,0,.10,1.50,1.28,.20,.53);b(stone,0,.045,1.80,1.43,.09,.32)
   b(glow,.89,1.29,1.278,.48,.54,.055,0,0,false)
   for(const d of [-1,1])b(wood,.89+d*.30,1.29,1.35,.12,.72,.13)
   b(wood,.89,1.29,1.36,.065,.60,.11);b(wood,.89,1.29,1.36,.55,.065,.11)
   b(wood,.89,1.65,1.35,.73,.10,.23);b(stone,.89,.96,1.35,.74,.11,.23)
   // Lane-facing window; warm light is visible from the establishing camera.
   const inward=Math.sign(-x)
   b(glow,inward*1.367,1.32,0,.055,.55,.72,0,0,false)
   for(const dz of [-.44,.44])b(wood,inward*1.41,1.32,dz,.13,.76,.12)
   b(wood,inward*1.41,1.32,0,.13,.07,.78);b(wood,inward*1.41,1.32,0,.13,.65,.07)
   for(let n=0;n<7;n++)b(stone,-1.19+n*.39,.34,1.27,.34,.17,.08,0,0,false,.8+R()*.25)
   for(const dx of [-.88,.63]){
    part('pot',clay,x+dx*k,.19*k,z+1.53*k,.21*k,.38*k,.21*k)
    part('crown',clay,x+dx*k,.37*k,z+1.53*k,.13*k,.07*k,.13*k)
   }
   // Porch beams and little clay lamps at the existing house thresholds.
   b(wood,0,1.96,1.51,1.40,.12,.63)
   for(const dx of [-.60,.60])b(wood,dx,.98,1.73,.10,1.89,.10)
   part('pot',clay,x-.52*k,.22*k,z+1.80*k,.11*k,.10*k,.11*k)
   part('crown',glow,x-.52*k,.32*k,z+1.80*k,.045*k,.10*k,.045*k,0,0,false)
  }
  for(const [x,z] of VILLAGE_LAMPS){
   box(darkWood,x,.66,z,.12,1.32,.12)
   box(wood,x,1.36,z,.30,.08,.30)
   box(glow,x,1.52,z,.16,.25,.16,0,0,false)
   box(darkWood,x,1.69,z,.29,.09,.29)
   for(const dx of [-.11,.11])for(const dz of [-.11,.11])box(darkWood,x+dx,1.51,z+dz,.035,.27,.035)
  }
  if(!day)for(const [[x,z],power] of VILLAGE_LAMPS.slice(0,2).map((p,i)=>[p,i?10:14])){
   const l=new T.PointLight('#ffc078',power,6,2);l.position.set(x,1.52,z);root.add(l)
  }
 }
 const result=finish()
 return {...result,stats:{...result.stats,art:'cinematic-v1',trees:trees.length},dispose(){custom.forEach(g=>g.dispose());result.dispose()}}
}
