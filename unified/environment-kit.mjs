import registry from '../asset-library/registry.json' with {type:'json'}

// Opt-in asset recipes, not downloaded models. Exact revision and provenance are
// stored in the same central registry as actors. A miss never generates silently.
export const GRAPHICS_PROFILES=Object.freeze({
 legacy:Object.freeze({}),
 fast:Object.freeze({size:64,shadowSize:512,detail:0,shadows:false}),
 balanced:Object.freeze({size:128,shadowSize:1024,detail:1,shadows:true}),
 cinematic:Object.freeze({size:256,shadowSize:1536,detail:2,shadows:true})
})
export function searchEnvironmentKits({set,tags=[],revision}={}){
 return Object.entries(registry.environmentKits??{}).filter(([,a])=>
  a.status==='original-registered'&&a.license&&a.generator&&
  (set===undefined||a.set===set)&&(revision===undefined||a.revision===revision)&&
  tags.every(tag=>a.tags.includes(tag))).map(([id,a])=>({id,...a}))
}
export function resolveEnvironmentKit(id,set){
 if(typeof id!=='string')throw Error('Environment kit must be a registered ID')
 const kit=searchEnvironmentKits({set}).find(a=>a.id===id)
 if(!kit)throw Error('Unregistered or incompatible environment kit: '+id)
 return kit
}
export function resolveGraphics(st,override='original'){
 const id=st.environmentKit,kit=id===undefined?null:resolveEnvironmentKit(id,st.set)
 const profile=override==='original'?(st.graphicsProfile??'legacy'):override
 if(!Object.hasOwn(GRAPHICS_PROFILES,profile))throw Error('Unsupported graphics profile: '+profile)
 if(profile!=='legacy'&&!kit)throw Error('Graphics profile needs a compatible registered environment kit')
 if(registry.environments[st.set]?.requiresKit&&(profile==='legacy'||!kit))throw Error('This set requires an explicit registered graphics profile; use fast as CPU fallback')
 return {profile,kit:profile==='legacy'?null:kit,settings:GRAPHICS_PROFILES[profile]}
}
