import json, sys
from lipsync import line_shape

scene, fps = json.load(sys.stdin)
result = [[0,0] for _ in scene['envelope']]
for line in scene['lines']:
    first=int(line['start']*fps)
    last=min(len(result),int(line['end']*fps)+1)
    line.update(hz=fps,envelope=scene['envelope'][first:last])
    for i in range(first,last):
        if line['start'] <= i/fps < line['end']:
            result[i]=line_shape(line,i/fps,articulate=True)
print(json.dumps(result))
