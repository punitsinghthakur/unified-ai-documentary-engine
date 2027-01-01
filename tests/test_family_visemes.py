import sys
import unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"unified"))
from family_visemes import family_visemes

class FamilyVisemeTest(unittest.TestCase):
    def test_actual_line_boundaries_and_independent_width(self):
        scene={"envelope":[.9]*96,"stylized":{"cast":[{"model":"test","look":{"name":"गौरी"}}]},
               "lines":[{"start":.15,"end":.80,"text":"आ","speaker":"narrator"},
                        {"start":1.02,"end":1.75,"text":"आ","spokenText":"ऊ","speaker":"गौरी"},
                        {"start":2.10,"end":2.75,"text":"ई","speaker":"गौरी"},
                        {"start":3.00,"end":3.80,"text":"माँ","speaker":"गौरी"}]}
        shapes=family_visemes(scene,24)
        self.assertEqual(len(shapes),96)
        self.assertTrue(all(x==[0.,0.] for x in shapes[:24]))
        self.assertTrue(any(w<-.6 and o>0 for o,w in shapes[25:42]))
        self.assertTrue(any(w>.6 and o>0 for o,w in shapes[51:66]))
        self.assertTrue(any(o==0 for o,w in shapes[72:81]))
        self.assertTrue(any(o>.28 for o,w in shapes[80:92]))
        self.assertTrue(all(x==[0.,0.] for x in shapes[92:]))
    def test_quiet_audio_closes_mouth(self):
        scene={"envelope":[0.]*48,"stylized":{"cast":[{"model":"test","look":{"name":"अर्जुन"}}]},
               "lines":[{"start":.1,"end":1.8,"text":"आओ","speaker":"अर्जुन"}]}
        self.assertTrue(all(x==[0.,0.] for x in family_visemes(scene,24)))

if __name__=="__main__":unittest.main()
