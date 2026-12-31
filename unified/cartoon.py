"""The pinned Python rig engine supplies individual frames to the shared compositor."""
import base64, io, json, sys
from pathlib import Path

root = Path('.refs/cartoon').resolve()
if not (root/'cartoon/scene/render.py').is_file():
    raise SystemExit('Run python unified/setup.py cartoon before rendering rigged stories')
sys.path.insert(0, str(root))
from cartoon.scene.render import draw_frame, read_story

if sys.argv[1]=='plan':
    plan=read_story(Path(sys.argv[2]))
    print(json.dumps(plan, ensure_ascii=True))
else:
    shot,width,height,fps=json.load(sys.stdin)
    scene=shot['rig']
    scene['duration']=shot['frames']/fps
    activity=[]
    for source,line in zip(scene['speech'],shot['lines'],strict=True):
        start,end=line['start'],line['end']
        source.update(start=start,end=end)
        activity.append(dict(source,character=source.get('character',line.get('speaker')),
                             envelope=shot['envelope'][int(start*fps):int(end*fps)+1],hz=fps))
    scene['_speech_activity']=activity
    for frame in range(shot['frames']):
        image=draw_frame(scene,frame/fps,width,height)
        buf=io.BytesIO()
        image.save(buf,format='JPEG',quality=95)
        print(base64.b64encode(buf.getvalue()).decode('ascii'),flush=True)
