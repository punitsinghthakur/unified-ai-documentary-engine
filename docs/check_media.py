"""Check encoded audio inside measured narration intervals, plus final frame and stream integrity."""
from pathlib import Path
from hashlib import sha256
from subprocess import check_output
import json, re
import numpy as np

def stamp(s):
    h,m,sec,ms = map(int,re.split('[:,]',s))
    return h*3600+m*60+sec+ms/1000

def check(path):
    report=json.loads(path.with_suffix('.qa.json').read_text())
    assert report['sha256']==sha256(path.read_bytes()).hexdigest()
    check_output(['ffmpeg','-v','error','-xerror','-i',str(path),'-f','null','-'])
    pcm=check_output(['ffmpeg','-v','error','-i',str(path),'-ac','1','-ar','16000','-f','f32le','-'])
    y=np.frombuffer(pcm,dtype='<f4')
    cursor=0
    levels=[]
    plan_path=path.with_suffix('.plan.json')
    if plan_path.exists():
        plan=json.loads(plan_path.read_text(encoding='utf8'))
        intervals=[(s['startSeconds']+l['start'],s['startSeconds']+l['end']) for s in plan['scenes'] for l in s['lines']]
    else:
        intervals=[tuple(map(stamp,line.split(' --> '))) for line in path.with_suffix('.srt').read_text(encoding='utf8').splitlines() if ' --> ' in line]
    for a,b in intervals:
        assert cursor<=a<b<=len(y)/16000+0.01
        cursor=b
        level=float(np.sqrt(np.mean(y[int(a*16000):int(b*16000)]**2)))
        assert level>0.002
        levels.append(round(level,5))
    assert levels
    v,a=report['streams']
    assert v['codec_type']=='video' and a['codec_type']=='audio'
    delta=abs(float(v['duration'])-float(a['duration']))
    assert delta<1/report['fps']
    return dict(delta_seconds=round(delta,6),frames=int(v['nb_frames']),line_rms=levels)

if __name__=='__main__':
    print(json.dumps({p.name:check(p) for p in sorted(Path('out').glob('*.mp4'))},indent=2))
