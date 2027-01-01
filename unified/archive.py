"""Cache an explicit, reviewed Wikimedia archive allow list; fail closed on changed bytes."""
import hashlib
import json
import os
from pathlib import Path
import urllib.request

ROOT = Path(__file__).resolve().parent.parent
MANIFEST = ROOT / 'historical/archive.json'
CACHE = ROOT / 'models/archive'

def setup():
    CACHE.mkdir(parents=True, exist_ok=True)
    for key, asset in json.loads(MANIFEST.read_text(encoding='utf-8')).items():
        dest = CACHE / (key + '.jpg')
        def matches(path):
            return path.is_file() and path.stat().st_size == asset['bytes'] and hashlib.sha256(path.read_bytes()).hexdigest() == asset['sha256']
        if not matches(dest):
            if not asset['url'].startswith('https://upload.wikimedia.org/wikipedia/commons/'):
                raise ValueError('Untrusted archive URL')
            req = urllib.request.Request(asset['url'], headers={'User-Agent': 'UnifiedDocumentaryEngine/1.4.2 (archival-education; https://github.com/punitsinghthakur/unified-ai-documentary-engine)'})
            with urllib.request.urlopen(req, timeout=90) as response:
                if not response.geturl().startswith('https://upload.wikimedia.org/'):
                    raise ValueError('Unexpected archive redirect')
                data = response.read(asset['bytes'] + 1)
            if len(data) != asset['bytes'] or hashlib.sha256(data).hexdigest() != asset['sha256']:
                raise ValueError('Archive source changed: ' + key)
            tmp = dest.with_suffix('.tmp')
            tmp.write_bytes(data)
            os.replace(tmp, dest)
        print(key, 'verified', flush=True)

if __name__ == '__main__':
    setup()
