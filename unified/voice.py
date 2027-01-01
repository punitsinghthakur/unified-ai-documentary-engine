"""Explicit CPU voices. No fallback."""
import os, sys, time, json
from pathlib import Path
import soundfile as sf
import numpy as np
from functools import cache

@cache
def engine(name):
    if name == 'mithi':
        sys.path.insert(0, str(Path('models/mithi').resolve()))
        from run import Mithi
        return Mithi(device='cpu')
    if name == 'kokoro':
        from kokoro_onnx import Kokoro
        return Kokoro('models/kokoro/kokoro-v1.0.onnx','models/kokoro/voices-v1.0.bin')
    if name == 'chatterbox':
        from chatterbox_voice import HindiVoice
        return HindiVoice()
    if name == 'indic':
        sys.path.insert(0, str(Path('scripts/hindi').resolve()))
        from indic_voice import IndicVoice, DEFAULT_MODEL_DIR
        return IndicVoice(os.getenv('INDIC_DIR',DEFAULT_MODEL_DIR))
    raise ValueError(name)

def synth(name,voice,text,file):
    start=time.monotonic()
    model=engine(name)
    temp = str(file) + f".{os.getpid()}.pending.wav"
    try:
        if name=='mithi':
            model.save(model.synthesize(text,lang='hi',voice=voice,seed=42),temp)
        elif name=='kokoro':
            y,sr=model.create(text,voice=voice,lang='hi')
            sf.write(temp,y,sr)
        else:
            model.synthesize(text,temp,speaker=voice)
        y,sr=sf.read(temp)
        if not np.isfinite(y).all() or np.max(abs(y))<0.005: raise ValueError('silent or invalid')
        os.replace(temp,file)
    finally:
        Path(temp).unlink(missing_ok=True)
    print(json.dumps(dict(voice=voice,engine=name,seconds=len(y)/sr,runtime=time.monotonic()-start,rms=float(np.sqrt(np.mean(y*y))))),flush=True)

if __name__=='__main__':
    Path('out').mkdir(exist_ok=True)
    if sys.argv[1]=='batch':
        for args in json.loads(Path(sys.argv[2]).read_text(encoding='utf8')): synth(*args)
    else:
        for voice in sys.argv[2:]:
            text='कारगिल की ऊँची पहाड़ियों पर, हवा बहुत ठंडी थी।'
            name='out/'+('indic-' if sys.argv[1]=='indic' else '')+voice
            synth(sys.argv[1],voice,text,name+'.wav')
            Path(name+'.json').write_text(json.dumps(dict(text=text)))
