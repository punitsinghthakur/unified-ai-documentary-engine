"""Cold-checkout asset integrity, no network, and respectful HTTP retry."""
import hashlib
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
from urllib.error import HTTPError
from email.message import Message
from unified import archive


class ArchiveTests(unittest.TestCase):
    def test_reviewed_archive_offline_on_clean_runner(self):
        with tempfile.TemporaryDirectory() as tmp, patch.object(archive, 'CACHE', Path(tmp)), patch.object(archive.urllib.request, 'urlopen', side_effect=AssertionError('Unexpected network request')):
            archive.setup()
            assets = json.loads(archive.MANIFEST.read_text(encoding='utf-8'))
            self.assertGreater(len(assets), 0)
            for key, asset in assets.items():
                self.assertTrue(archive.matches(Path(tmp) / (key + '.jpg'), asset))
            first = Path(tmp) / (next(iter(assets)) + '.jpg')
            first.write_bytes(b'corrupt')
            archive.setup()
            self.assertTrue(archive.matches(first, assets[next(iter(assets))]))

    def test_retry_after(self):
        self.assertEqual(archive.retry_delay('45', 0), 45)
        self.assertEqual(archive.retry_delay('1', 1), 60)
        headers = Message()
        headers['Retry-After'] = '600'
        error = HTTPError('https://upload.wikimedia.org/test', 429, 'rate limited', headers, None)
        with patch.object(archive.urllib.request, 'urlopen', side_effect=error) as request, patch.object(archive.time, 'sleep') as sleep:
            with self.assertRaisesRegex(RuntimeError, 'cooldown'):
                archive.fetch({'url': 'https://upload.wikimedia.org/wikipedia/commons/test.jpg', 'bytes': 1})
            request.assert_called_once()
            sleep.assert_not_called()

    def test_bad_bundled_bytes_fail_closed(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            bundle = root / 'bundle'
            bundle.mkdir()
            (bundle / 'sample.jpg').write_bytes(b'bad')
            manifest = root / 'manifest.json'
            manifest.write_text(json.dumps({'sample': {'bytes': 4, 'sha256': hashlib.sha256(b'good').hexdigest()}}))
            with patch.object(archive, 'CACHE', root / 'cache'), patch.object(archive, 'BUNDLED', bundle), patch.object(archive, 'MANIFEST', manifest), patch.object(archive, 'fetch') as fetch:
                with self.assertRaisesRegex(ValueError, 'Bundled archive source changed'):
                    archive.setup()
                fetch.assert_not_called()


if __name__ == '__main__':
    unittest.main()
