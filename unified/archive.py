"""Cache the reviewed archive; prefer verified bundled originals and respect source limits."""
import hashlib
import json
import os
from pathlib import Path
import time
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
import urllib.error
import urllib.request

ROOT = Path(__file__).resolve().parent.parent
MANIFEST = ROOT / 'historical/archive.json'
BUNDLED = ROOT / 'historical/archive-assets'
CACHE = ROOT / 'models/archive'
USER_AGENT = 'UnifiedDocumentaryEngine/1.4.2 (archival-education; https://github.com/punitsinghthakur/unified-ai-documentary-engine)'


def matches(path, asset):
    return path.is_file() and path.stat().st_size == asset['bytes'] and hashlib.sha256(path.read_bytes()).hexdigest() == asset['sha256']


def retry_delay(value, attempt):
    delay = 30 * 2 ** attempt
    if value:
        try:
            delay = max(delay, int(value))
        except ValueError:
            try:
                delay = max(delay, (parsedate_to_datetime(value) - datetime.now(timezone.utc)).total_seconds())
            except (ValueError, TypeError, OverflowError):
                pass
    return delay


def fetch(asset):
    if not asset['url'].startswith('https://upload.wikimedia.org/wikipedia/commons/'):
        raise ValueError('Untrusted archive URL')
    req = urllib.request.Request(asset['url'], headers={'User-Agent': USER_AGENT})
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=90) as response:
                if not response.geturl().startswith('https://upload.wikimedia.org/'):
                    raise ValueError('Unexpected archive redirect')
                return response.read(asset['bytes'] + 1)
        except urllib.error.HTTPError as exc:
            if exc.code not in (429, 503) or attempt == 2:
                raise
            delay = retry_delay(exc.headers.get('Retry-After'), attempt)
            if delay > 120:
                raise RuntimeError('Archive source requested a longer cooldown; retry later or provide a verified original') from exc
            print(f'Archive source HTTP {exc.code}; waiting {delay:.0f}s before retry', flush=True)
            time.sleep(delay)


def setup():
    CACHE.mkdir(parents=True, exist_ok=True)
    for key, asset in json.loads(MANIFEST.read_text(encoding='utf-8')).items():
        dest = CACHE / (key + '.jpg')
        if not matches(dest, asset):
            bundled = BUNDLED / dest.name
            if bundled.exists():
                if not matches(bundled, asset):
                    raise ValueError('Bundled archive source changed: ' + key)
                data = bundled.read_bytes()
            else:
                data = fetch(asset)
            if len(data) != asset['bytes'] or hashlib.sha256(data).hexdigest() != asset['sha256']:
                raise ValueError('Archive source changed: ' + key)
            tmp = dest.with_suffix('.tmp')
            tmp.write_bytes(data)
            os.replace(tmp, dest)
        print(key, 'verified', flush=True)


if __name__ == '__main__':
    setup()
