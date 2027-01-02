import {renderEditorial} from '../unified/editorial-render.mjs'
const [source,planFile,output,...rest]=process.argv.slice(2)
if(rest.length>1||rest.some(x=>x!=='--fallback-original')||!source||!planFile||!output)throw Error('Usage: node tools/render-editorial.mjs SOURCE.mp4 SOURCE.plan.json OUTPUT.mp4 [--fallback-original]')
await renderEditorial({source,planFile,output,fallback:rest.length?'original':'error'})
