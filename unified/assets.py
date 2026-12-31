"""Generate review candidates. Only a human-supplied content hash promotes an image."""
import hashlib, json, sys, shutil
from pathlib import Path

REV = '340a03e5488f36f7f222e6efa29819850ad7e4be'

def digest(data):
    return hashlib.sha256(data).hexdigest()

def identity(request):
    if not request['prompt'].strip() or type(request['seed']) is not int:
        raise ValueError('Expected prompt and integer seed')
    size = {'portrait': (384, 640), 'landscape': (640, 384)}[request['orientation']]
    return digest(json.dumps([REV, request, size], sort_keys=True).encode()), size

def process(request, approval=None):
    key, (width, height) = identity(request)
    file = Path('out/review') / (key + '.png')
    file.parent.mkdir(parents=True, exist_ok=True)
    from PIL import Image
    cached = file.exists()
    if not cached and not approval:
        import openvino_genai as ov
        pipe = ov.Text2ImagePipeline('models/lcm', 'CPU')
        data = pipe.generate(request['prompt'], width=width, height=height,
                             num_inference_steps=4, guidance_scale=1.0, rng_seed=request['seed'])
        Image.fromarray(data.data[0]).save(file)
    with Image.open(file) as im:
        if im.format != 'PNG' or im.size != (width, height):
            raise ValueError('Unexpected candidate format or dimensions')
        im.verify()
    sha = digest(file.read_bytes())
    info = dict(request=request, revision=REV, sha256=sha, key=key)
    record = file.with_suffix('.json')
    if cached and json.loads(record.read_text()) != info:
        raise ValueError('Draft content changed since generation')
    if not cached:
        record.write_text(json.dumps(info, indent=2))
    if approval:
        if approval != sha:
            raise ValueError('Review hash mismatch')
        dest = Path('approved') / file.name
        dest.parent.mkdir(exist_ok=True)
        for ext in ['.png', '.json']:
            shutil.copyfile(file.with_suffix(ext), dest.with_suffix(ext))
    print(json.dumps(info))

if __name__ == '__main__':
    process(json.loads(Path(sys.argv[1]).read_text()), *sys.argv[2:])
