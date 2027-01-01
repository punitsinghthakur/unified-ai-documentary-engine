# Optional Chatterbox Hindi (experimental)

Uses the dedicated ResembleAI/Chatterbox-Multilingual-hi checkpoint, not the generic English model. The Hindi Space runtime is pinned to 449843a; its published model weights are downloaded on first inference and cached by Hugging Face. Model revisions are not yet pinned. Do not commit model weights. Preserve the model watermark and use only authorized reference audio; this integration uses the built-in voice and does not enable arbitrary voice cloning.

## CPU setup (Python 3.11)
Create a separate environment to avoid changing Mithi, Kokoro and Indic dependencies:
```sh
python3.11 -m venv .venv-chatterbox
. .venv-chatterbox/bin/activate
pip install torch==2.8.0 torchaudio==2.8.0 --index-url https://download.pytorch.org/whl/cpu
pip install -r unified/requirements-chatterbox.txt
python unified/chatterbox_voice.py --setup
python unified/voice.py chatterbox documentary neutral suspense
export CHATTERBOX_PYTHON="$PWD/.venv-chatterbox/bin/python"
```
On Windows use .venv-chatterbox\Scripts\python.exe and set $env:CHATTERBOX_PYTHON to its absolute path. The other pipeline components still need the usual environment (see GUIDE.md). On 8 GB RAM use a single render worker and consider GitHub Actions rather than running heavy inference locally.

Choose `"voice": "chatterbox:documentary"` at story level, or voice on a speech entry. Other presets are `chatterbox:neutral` and `chatterbox:suspense`. These are style parameters for the same voice, not distinct speakers. Defaults remain unchanged. If loading or inference fails, the explicit engine fails closed; no silent fallback. Long text is split without dropping words, but human review must confirm actual speech content. Timing is measured from generated audio. Example: `npm run unified -- examples/chatterbox-hindi.json`. No paid API is needed for local CPU inference. Verify licensing and pronunciation before publication.

Model: https://huggingface.co/ResembleAI/Chatterbox-Multilingual-hi
Runtime: https://huggingface.co/spaces/ResembleAI/Chatterbox-Multilingual-TTS-hi
