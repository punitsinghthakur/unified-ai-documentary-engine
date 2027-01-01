import registry from '../asset-library/registry.json' with {type:'json'}
export const ATMOSPHERE_FEATURES=Object.freeze(['lighting','wetness','rain','lamp','ibl','dust','leaves','shafts','shadow'])
// Recipe IDs, not arbitrary downloaded materials. Validate before rendering and
// after any graphics override. No atmosphere property = exact old path.
export function resolveAtmosphere(st,graphics){
 const a=st.atmosphere
 if(a===undefined)return null
 if(!a||typeof a!=='object'||Array.isArray(a)||Object.keys(a).some(k=>!['preset','features','wetness','iblScope'].includes(k)))throw Error('Invalid atmosphere settings')
 const r=typeof a.preset==='string'&&Object.hasOwn(registry.atmospherePresets??{},a.preset)?registry.atmospherePresets[a.preset]:null
 if(!graphics.kit||!r?.sets.includes(st.set))throw Error('Atmosphere needs a compatible registered V4 kit and preset')
 const features=a.features??r.features
 if(!Array.isArray(features)||new Set(features).size!==features.length||features.some(f=>!ATMOSPHERE_FEATURES.includes(f)||!r.features.includes(f)))throw Error('Invalid atmosphere features')
 const wetness=a.wetness??r.wetness
 if(!Array.isArray(wetness)||wetness.length!==2||wetness.some(v=>typeof v!=='number'||!Number.isFinite(v)||v<0||v>1))throw Error('Invalid wetness endpoints')
 const iblScope=a.iblScope??'full'
 if(!['full','cast-accent'].includes(iblScope))throw Error('Invalid atmosphere IBL scope')
 return {...(a.iblScope===undefined?{}:{iblScope}),id:a.preset,revision:r.revision,source:r.source,license:r.license,features:[...features],wetness:[...wetness]}
}
export function wetnessAt(endpoints,progress){
 const p=Math.max(0,Math.min(1,progress)),q=p*p*(3-2*p)
 return endpoints[0]+(endpoints[1]-endpoints[0])*q
}
