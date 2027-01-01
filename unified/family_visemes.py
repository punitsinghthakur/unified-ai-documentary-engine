"""Dev.3 Hindi mouth shapes: authored spoken text + measured speech envelope.
This is not phoneme forced alignment. The legacy visemes.py path remains intact.
"""
import json
import math
import sys
from lipsync import energy, line_shape

def family_visemes(scene, fps):
    env=tuple(scene["envelope"])
    if not env:
        return []
    result=[[0.,0.] for _ in env]
    actors={a["look"]["name"] for a in scene.get("stylized",{}).get("cast",[]) if a.get("model")}
    for line in scene["lines"]:
        if line.get("speaker") not in actors:
            continue
        start,end=line["start"],line["end"]
        if not (0<=start<end):
            continue
        n=max(1,math.ceil((end-start)*fps))
        # Samples centred within the exact line window, interpolated from
        # the measured scene envelope rather than assuming line starts on a frame.
        line_env=[energy(env,fps,min(end-1e-7,start+(i+.5)/fps)) for i in range(n)]
        cue={**line,"text":line.get("spokenText") or line.get("text",""),"hz":fps,"envelope":line_env}
        for i in range(max(0,math.ceil(start*fps)),min(len(result),math.ceil(end*fps))):
            t=i/fps
            if start<=t<end:
                opening,width=line_shape(cue,t,articulate=True)
                result[i]=[max(0.,min(1.,opening)),max(-1.,min(1.,width))]
    return result

if __name__=="__main__":
    scene,fps=json.load(sys.stdin)
    print(json.dumps(family_visemes(scene,fps),separators=(",",":")))
