import tempfile
import unittest
from pathlib import Path
from PIL import Image
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"scripts"))
import ai_backgrounds as bg

class BackgroundReview(unittest.TestCase):
    def test_draft_approval_and_tamper(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp);requests=root/"requests";requests.mkdir();art=root/"art";artifact=root/"artifact";artifact.mkdir()
            r={"id":"bg_test_landscape","description":"Test landscape","prompt":"Example landscape","seed":19}
            bg.write_json(requests/(r["id"]+".json"),r)
            def img(_):
                im=Image.new("RGB",bg.RAW,(180,175,120))
                im.paste((20,40,60),(0,0,bg.RAW[0]//2,bg.RAW[1]))
                return im
            draft=bg.generate_one(r,img,root/"cache")
            import shutil;shutil.copytree(draft,artifact/r["id"])
            report=bg.verify(draft,r)
            a={"id":r["id"],"fingerprint":report["fingerprint"],"sha256":report["sha256"],"review":"Reviewed synthetic test fixture","run_id":1,"artifact":"landscape-background-drafts-1-1"}
            bg.import_approved(a,artifact,requests,art)
            self.assertEqual(bg.digest((art/(r["id"]+".png")).read_bytes()),report["sha256"])
            with Image.open(art/(r["id"]+".png")) as im: self.assertEqual(im.size,(768,432))
            bg.import_approved(a,artifact,requests,art)
            (artifact/r["id"]/"background.png").write_bytes(b"tampered")
            with self.assertRaises(Exception):bg.import_approved(a,artifact,requests,art)
if __name__=="__main__":unittest.main()
