import unittest
from unittest.mock import patch, Mock
from types import SimpleNamespace
import sys
from whisperx_audit import words, edit_distance, report, packaged_silero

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
        self.assertEqual(result["lines"][1]["possibleMissingWords"],["आओ"])
        self.assertEqual(result["timingCoverage"],1.0)

    def test_packaged_silero_does_not_use_dynamic_hub_loader(self):
        class Vad:
            def __init__(self, onset):
                self.onset = onset
        class Silero(Vad):
            def __init__(self, **kwargs):
                raise AssertionError("live GitHub hub loader must not run")
        load = Mock(return_value="bundled-model")
        timestamps = Mock()
        read = Mock()
        fake = {
            "silero_vad": SimpleNamespace(load_silero_vad=load, get_speech_timestamps=timestamps, read_audio=read),
            "whisperx.vads.silero": SimpleNamespace(Silero=Silero),
            "whisperx.vads.vad": SimpleNamespace(Vad=Vad),
        }
        with patch.dict(sys.modules, fake):
            vad = packaged_silero()
            self.assertIsInstance(vad, Silero)
            self.assertEqual(vad.vad_pipeline, "bundled-model")
            self.assertIs(vad.get_speech_timestamps, timestamps)
            self.assertEqual(vad.chunk_size, 30)
            load.assert_called_once_with(onnx=False)
