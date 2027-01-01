import registry from '../asset-library/registry.json' with {type:'json'}
const finite=(x,min,max)=>typeof x==='number'&&Number.isFinite(x)&&x>=min&&x<=max
const pos=p=>Array.isArray(p)&&p.length===2&&p.every(x=>finite(x,-2.6,2.6))
export function validateStylizedScene(doc,s,mode,environment){
 if(environment!=='stylized_3d'){
  if(s.stylized!==undefined)throw Error('Stylized scene requires stylized_3d environment')
  return {}
 }
 if(doc.meta?.kind!=='fiction'||mode!=='3d'||s.background||s.history||s.horror||s.actors?.length||s.map||s.prop||s.steps||s.rig)throw Error('Stylized 3D requires original fiction, strict 3d and no legacy overlays')
 const st=s.stylized
 if(!st||!Object.hasOwn(registry.environments,st.set)||!registry.cameras.includes(st.camera)||!Array.isArray(st.cast)||!st.cast.length||st.cast.length>6)throw Error('Invalid stylized 3D set, camera or cast')
 const ids=new Set()
 const cast=st.cast.map(a=>{
  if(!a||!Object.hasOwn(registry.characters,a.id)||ids.has(a.id)||!pos(a.position)||!registry.animations.includes(a.action)||!finite(a.facing??0,-360,360))throw Error('Invalid stylized 3D actor')
  if(a.action==='walk'&&!pos(a.to))throw Error('Walk requires destination')
  if(a.to!==undefined&&a.action!=='walk')throw Error('Only walk accepts destination')
  ids.add(a.id)
  return {...a,look:registry.characters[a.id]}
 })
 return {stylized:{...st,cast}}
}
