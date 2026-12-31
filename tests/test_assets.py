import unittest
from unified.assets import identity, digest
class Assets(unittest.TestCase):
    def test_identity(self):
        a=dict(seed=2,prompt='ridge',orientation='landscape')
        b=dict(a,orientation='portrait')
        self.assertNotEqual(identity(a)[0],identity(b)[0])
        self.assertEqual(identity(a)[1],identity(b)[1][::-1])
        self.assertNotEqual(digest(b'first'),digest(b'other'))
    def test_review_and_tampering(self):
        import json, tempfile, contextlib
        from pathlib import Path
        from PIL import Image
        from unified.assets import process, REV
        with tempfile.TemporaryDirectory() as root, contextlib.chdir(root):
            request=dict(prompt='test fixture',seed=1,orientation='landscape')
            key,size=identity(request)
            file=Path('out/review')/(key+'.png')
            file.parent.mkdir(parents=True)
            Image.new('RGB',size,'blue').save(file)
            sha=digest(file.read_bytes())
            file.with_suffix('.json').write_text(json.dumps(dict(key=key,request=request,revision=REV,sha256=sha)))
            with self.assertRaises(ValueError):process(request,'wrong')
            self.assertFalse(Path('approved').exists())
            process(request,sha)
            self.assertEqual((Path('approved')/file.name).read_bytes(),file.read_bytes())
            Image.new('RGB',size,'red').save(file)
            with self.assertRaises(ValueError):process(request,sha)
