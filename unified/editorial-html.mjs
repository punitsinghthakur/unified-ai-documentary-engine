import {validateEditorial} from './editorial-plan.mjs'
const esc=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
// Locally supplied, unmodified OFL Noto font. No CDN, external media or user code.
// The same seekable HTML can be captured by HyperFrames independently of scene rendering.
export function chapterHtml(raw,w,h,fps){
 const c=validateEditorial(Object.fromEntries(['type','title','detail','seconds'].filter(k=>Object.hasOwn(raw,k)).map(k=>[k,raw[k]])))
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<320||h<320||w>1920||h>1920||![12,24,30].includes(fps))throw Error('Unsupported editorial canvas')
 const portrait=h>w, x=Math.round(w*.055), y=Math.round(h*.062), width=Math.round(w*(portrait?.83:.56)),height=Math.round(h*.082)
 const title=Math.round(Math.min(w*.059,h*.035)),detail=Math.round(Math.min(w*.035,h*.021)),pad=Math.round(height*.13)
 return `<!doctype html>
<html lang="hi"><head><meta charset="utf-8"><style>
@font-face{font-family:StudioHindi;src:url("hindi-bold.ttf") format("truetype");font-weight:700;font-display:block}
*{box-sizing:border-box}
html,body{margin:0;padding:0;background:transparent}
#root{width:${w}px;height:${h}px;position:relative;overflow:hidden;background:transparent}
#panel{position:absolute;left:${x}px;top:${y}px;width:${width}px;height:${height}px;padding:${pad}px ${pad*2}px;
display:flex;flex-direction:column;justify-content:center;gap:0;background:linear-gradient(90deg,#101b24f2,#101b24cf);color:#fff2d6;border-left:${Math.max(2,Math.round(w*.006))}px solid #d5a458;opacity:0;overflow:hidden}
#title,#detail{font-family:StudioHindi,sans-serif;font-weight:700;line-height:1.15;white-space:nowrap}
#title{font-size:${title}px}#detail{font-size:${detail}px;color:#e4b96f}
</style></head><body>
<div id="root" data-composition-id="chapter" data-start="0" data-duration="${c.seconds}" data-width="${w}" data-height="${h}" data-fps="${fps}">
<div id="panel" class="clip" data-start="0" data-duration="${c.seconds}" data-track-index="0">
<div id="title">${esc(c.title)}</div>${c.detail?'<div id="detail">'+esc(c.detail)+'</div>':''}</div></div>
<script>
const D=${c.seconds}, panel=document.getElementById('panel');let t=0;
function fit(){for(const id of ['title','detail']){const el=document.getElementById(id);if(!el)continue;let size=parseFloat(getComputedStyle(el).fontSize);while(el.scrollWidth>el.clientWidth&&size>9){size--;el.style.fontSize=size+'px'}}}
function seek(s){t=Math.max(0,Math.min(D,Number(s)||0));const p=Math.min(1,t/.32,(D-t)/.32);const e=p*p*(3-2*p);panel.style.opacity=String(e);panel.style.transform='translateX('+(-${Math.round(w*.025)}*(1-e))+'px)';return timeline}
const timeline={duration:()=>D,time(s){return s===undefined?t:seek(s)},seek,totalTime(s){return s===undefined?t:seek(s)},pause(){return this},paused(){return true},play(){return this},add(){return this},set(){return this}};
window.__timelines={chapter:timeline};document.fonts.ready.then(fit);seek(0);
</script></body></html>`
}
