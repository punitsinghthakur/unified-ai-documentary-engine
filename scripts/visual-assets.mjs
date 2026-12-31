import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const idPattern=/^[a-z][a-z0-9_]{2,61}$/;
export function verifyVisualAssets(scene,root='public/art',probe=(file)=>Number(execFileSync('ffprobe',['-v','error','-show_entries','format=duration','-of','default=nw=1:nk=1',file],{encoding:'utf8'}))){
 const id=scene.backgroundId??scene.characterClip;if(!id)return;
 if(!idPattern.test(id))throw Error('Invalid reviewed asset ID');
 const bg=!!scene.backgroundId,dir=path.join(root,bg?'backgrounds':'clips'),file=path.join(dir,id+(bg?'.png':'.mp4')),manifest=path.join(dir,id+'.json');
 if(!fs.existsSync(file)||!fs.existsSync(manifest)||fs.lstatSync(file).isSymbolicLink()||fs.lstatSync(manifest).isSymbolicLink())throw Error('Missing reviewed visual asset '+id);
 const meta=JSON.parse(fs.readFileSync(manifest,'utf8'));
 const review=bg?meta.ai:meta;
 if(typeof review?.review!=='string'||review.review.trim().length<10||review.sha256!==createHash('sha256').update(fs.readFileSync(file)).digest('hex'))throw Error('Review/hash mismatch '+id);
 if(!bg){const duration=probe(file);if(!Number.isFinite(duration)||duration+.04<scene.duration)throw Error('Character clip shorter than narration '+id);}
}
