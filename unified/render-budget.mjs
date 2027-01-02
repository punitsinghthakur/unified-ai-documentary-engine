import * as T from 'three'
// Same geometry, lights and quality with less hidden work on software WebGL:
// 1. opaque meshes near-to-far, so covered pixels fail depth before shading;
// 2. no shadow lookup where the surface already faces away from that light
//    (its contribution is multiplied by a zero cosine anyway).
// Exact-depth ties at a few silhouette samples may resolve differently.
const from='( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap'
const to='( directLight.visible && receiveShadow && dot( geometryNormal, directLight.direction ) > 0.0 ) ? getShadow( directionalShadowMap'
export function opaqueOrder(a,b){return a.groupOrder-b.groupOrder||a.renderOrder-b.renderOrder||a.z-b.z||a.id-b.id}
export function installRenderBudget(renderer){
 const chunk=T.ShaderChunk.lights_fragment_begin
 if(!chunk.includes(to)){
  if(!chunk.includes(from))throw Error('Pinned Three shadow shader changed; review render budget')
  T.ShaderChunk.lights_fragment_begin=chunk.replace(from,to)
 }
 renderer.setOpaqueSort(opaqueOrder)
 return {opaqueOrder:'near-to-far',shadowLookup:'lit-side-only'}
}
