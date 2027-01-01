import unittest
from whisperx_audit import words, edit_distance, report

class AuditTest(unittest.TestCase):
    def test_hindi_normalization(self):
        self.assertEqual(words("गौरी, रुको!"),["गौरी","रुको"])
        self.assertEqual(edit_distance(words("गौरी रुको अर्जुन"),words("गौरी अर्जुन")),1)
    def test_line_alignment(self):
        plan={"scenes":[{"startSeconds":2,"lines":[{"start":0,"end":1,"speaker":"गौरी","text":"गौरी रुको"},{"start":1.1,"end":2,"text":"अर्जुन आओ"}]}]}
        asr=[{"text":"गौरी रुको अर्जुन"}]
        aligned={"word_segments":[{"word":"गौरी","start":2.1,"end":2.3},{"word":"रुको","start":2.4,"end":2.6},{"word":"अर्जुन","start":3.2,"end":3.5}]}
        result=report(plan,asr,aligned)
        self.assertEqual(result["wordErrorRate"],.25)
        self.assertFalse(result["lines"][0]["review"])
        self.assertTrue(result["lines"][1]["review"])
        self.assertEqual(result["lines"][1]["speaker"],"narrator")
