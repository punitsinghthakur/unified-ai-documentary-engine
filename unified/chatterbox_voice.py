"""Opt-in dedicated Chatterbox Hindi CPU adapter; no engine fallback."""
import os, sys, subprocess, re
from pathlib import Path

SPACE = "https://huggingface.co/spaces/ResembleAI/Chatterbox-Multilingual-TTS-hi"
PIN = "449843a"
MODEL_ID = "ResembleAI/Chatterbox-Multilingual-hi"
RUNTIME = Path("models/chatterbox-hi/runtime").resolve()
PRESETS = {"documentary": (0.65, 0.45), "neutral": (0.5, 0.5), "suspense": (0.8, 0.4)}

def check_runtime():
    if not (RUNTIME / "chatterbox/src/chatterbox/tts.py").is_file():
        raise RuntimeError("Run python unified/chatterbox_voice.py --setup first")
    rev = subprocess.check_output(["git", "-C", str(RUNTIME), "rev-parse", "HEAD"], text=True).strip()
    if not rev.startswith(PIN):
        raise RuntimeError("Unexpected Chatterbox runtime revision; do not overwrite existing files")
    return rev

def setup():
    if not RUNTIME.exists():
        RUNTIME.parent.mkdir(parents=True, exist_ok=True)
        subprocess.run(["git", "clone", SPACE, str(RUNTIME)], check=True)
        subprocess.run(["git", "-C", str(RUNTIME), "checkout", "--detach", PIN], check=True)
    print("Chatterbox runtime", check_runtime(), flush=True)

def chunks(text, limit=150):
    # Preserve every word; split long narration at sentence/word boundaries.
    words = re.findall(r"\S+", text)
    if not words:
        raise ValueError("Empty Chatterbox text")
    out, line = [], ""
    for word in words:
        if len(word) > limit:
            raise ValueError("Chatterbox word exceeds chunk limit")
        candidate = (line + " " + word).strip()
        if line and len(candidate) > limit:
            out.append(line)
            line = word
        else:
            line = candidate
        if line.endswith(("।", "?", "!", ".")) and len(line) >= 70:
            out.append(line)
            line = ""
    if line:
        out.append(line)
    return out

class HindiVoice:
    def __init__(self):
        check_runtime()
        sys.path.insert(0, str(RUNTIME / "chatterbox/src"))
        import torch
        from chatterbox.tts import ChatterboxTTS, REPO_ID
        if REPO_ID != MODEL_ID:
            raise RuntimeError("Wrong Chatterbox checkpoint")
        torch.set_num_threads(max(1, min(4, int(os.getenv("CHATTERBOX_THREADS", "2")))))
        self.model = ChatterboxTTS.from_pretrained("cpu")
        self.torch = torch

    def synthesize(self, text, file, speaker="documentary"):
        import numpy as np
        import soundfile as sf
        if speaker not in PRESETS:
            raise ValueError("Chatterbox preset must be documentary, neutral or suspense")
        exaggeration, cfg = PRESETS[speaker]
        parts = []
        for i, line in enumerate(chunks(text)):
            self.torch.manual_seed(42)
            with self.torch.inference_mode():
                wav = self.model.generate(line, language_id="hi", exaggeration=exaggeration,
                                          cfg_weight=cfg, temperature=0.8)
            y = wav.detach().cpu().numpy().squeeze()
            if y.ndim != 1 or not np.isfinite(y).all() or len(y) < self.model.sr * 0.1 or np.max(np.abs(y)) < 0.005:
                raise ValueError(f"Invalid Chatterbox chunk {i+1}")
            if parts:
                parts.append(np.zeros(round(self.model.sr * 0.16), dtype=np.float32))
            parts.append(y)
        tmp = str(file) + ".tmp.wav"
        sf.write(tmp, np.concatenate(parts), self.model.sr)
        os.replace(tmp, file)

if __name__ == "__main__":
    if sys.argv[1:] != ["--setup"]:
        raise SystemExit("Usage: python unified/chatterbox_voice.py --setup")
    setup()
