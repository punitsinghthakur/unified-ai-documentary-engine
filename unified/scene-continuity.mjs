// Opt-in continuity for consecutive authored scenes in the same original set.
// Stable IDs, models, exit/entry marks and set seed, independent of render order.
import registry from '../asset-library/registry.json' with {type:'json'}
const samePos=(a,b)=>Array.isArray(a)&&a.length===2&&a.every((x,i)=>Number.isFinite(x)&&Math.abs(x-b[i])<1e-7)
const sameFacing=(a,b)=>Number.isFinite(a)&&Math.abs(Math.atan2(Math.sin((a-b)*Math.PI/180),Math.cos((a-b)*Math.PI/180)))<1e-7
const exactList=(a,b)=>Array.isArray(a)&&a.every(x=>typeof x==='string')&&new Set(a).size===a.length&&JSON.stringify([...a].sort())===JSON.stringify([...b].sort())
export function resolveContinuity(scene,previous,config){
 const spec=scene.stylized?.continuity
 if(spec===undefined)return {scene}
 const st=scene.stylized,prior=previous?.stylized
 if(!spec||Array.isArray(spec)||typeof spec!=='object'||Object.keys(spec).some(k=>!['mode','entrants','exits'].includes(k))||
    !['inherit','verify'].includes(spec.mode)||!Array.isArray(st.cast)||!prior||
    scene.environment!=='stylized_3d'||previous.environment!=='stylized_3d'||
    prior.set!==st.set||prior.environmentKit!==st.environmentKit||previous.config.seed!==config.seed||
    previous.lighting!==(scene.lighting??'day')||previous.location!==scene.location||
    prior.motionProfile!=='contact-v3'||st.motionProfile!=='contact-v3')
   throw Error('Continuity requires consecutive matching set, location, lighting, seed and contact rig')
 const before=new Map(prior.cast.map(a=>[a.id,a])),after=new Set(st.cast.map(a=>a?.id))
 const entrants=[...after].filter(id=>!before.has(id)),exits=[...before.keys()].filter(id=>!after.has(id))
 if(!exactList(spec.entrants??[],entrants)||!exactList(spec.exits??[],exits))throw Error('Continuity requires explicit cast entrances and exits')
 const matched=[]
 const cast=st.cast.map(a=>{
  const prev=before.get(a?.id)
  if(!prev)return a
  const position=prev.action==='walk'?prev.to:prev.position,facing=prev.facing??0
  if(!prev.model||registry.models[prev.model]?.rigVersion!==3||prev.action==='sit'||a.action==='sit')throw Error('Continuity requires registered standing/contact actor')
  const inherited=spec.mode==='inherit'
  if((a.model!==undefined||!inherited)&&a.model!==prev.model||
     (a.position!==undefined||!inherited)&&!samePos(a.position,position)||
     (a.facing!==undefined||!inherited)&&!sameFacing(a.facing,facing))
   throw Error('Continuity actor model, entry position or facing mismatch: '+a.id)
  matched.push({id:a.id,model:prev.model,position:[...position],facing})
  return {...a,model:prev.model,position:[...position],facing}
 })
 if(!matched.length)throw Error('Continuity requires a recurring cast member')
 return {scene:{...scene,stylized:{...st,cast}},report:{mode:spec.mode,set:st.set,seed:config.seed,matched,entrants,exits}}
}
