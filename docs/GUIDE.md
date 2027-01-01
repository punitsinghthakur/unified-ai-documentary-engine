# Running the candidate

For local use, install Git, Node 24 with npm, FFmpeg with ffprobe, Chromium or Chrome, Noto Sans Devanagari, Python 3.12 and curl. Use a short folder name on Windows, enable long paths and use the SSD for code and scratch space. Allow several GB per Python environment plus checkpoints. The first setup downloads from public repositories. Do not upload private scripts to the public repository.

## Windows PowerShell

```powershell
git clone --branch feature/v1.4.1-unified-engine https://github.com/punitsinghthakur/unified-ai-documentary-engine.git engine
Set-Location engine
npm ci
py -3.12 -m venv .venv
$env:PYTHON = "$PWD\.venv\Scripts\python.exe"
$env:CHROME = "C:\Program Files\Google\Chrome\Application\chrome.exe"
$env:OMP_NUM_THREADS = "2"
& $env:PYTHON -m pip install torch==2.8.0 --index-url https://download.pytorch.org/whl/cpu
& $env:PYTHON -m pip install -r unified/requirements.txt
& $env:PYTHON -m spacy download en_core_web_sm
& $env:PYTHON unified/setup.py mithi kokoro
npm run unified -- inbox/kargil.json
```

Adjust CHROME for your installation. Linux users can activate a 3.12 venv, run the same pip and setup commands with python and set CHROME to the Chrome executable. Default Linux executable is /usr/bin/chromium. Use UTF-8 text files. On the i3, start with a single preview, close other apps and keep models on the HDD if SSD space is limited. Use cloud runners for image generation. GitHub quotas and public artifact visibility apply.

```sh
npm run unified -- inbox/bhopal.json
npm run unified -- examples/raniganj-preview.json
npm run unified -- examples/dialogue.json
npm run unified -- examples/valley-smoke.json
npm run unified -- inbox/kargil.json full
python unified/voice.py mithi satvik charvi
python unified/voice.py kokoro hf_alpha hm_omega
```

Landscape preview is 640×360 at 12 fps; full is 1280×720 at 24 fps. For Reels/Shorts use `npm run unified -- inbox/hitler-ep00-introduction.json full 9:16` (1080×1920, 24 fps) or `preview 9:16` (540×960, 12 fps). The optional third argument defaults to `16:9` for CLI compatibility. The manual Unified CPU studio workflow exposes `screen_ratio` (default `9:16`). Portrait outputs use a `-portrait` suffix so the landscape files are not overwritten. Wide illustrations and maps are fitted rather than cropped; captions, archive credits, and titles are separately laid out for mobile. Scenic visuals are center-cropped without stretching. Use this candidate only for review. Movie, UTF-8 SRT, plan and QA JSON are in out/. Use different basenames to keep outputs separate. Clear out/cache after model or adapter changes. Scenes are cached by normalized data and renderer bundle. The program buffers the soundtrack in memory, so split long projects into parts.

## Optional Indic and ASR

Use a separate Python 3.11 environment for Indic. Install torch==2.5.1 and torchaudio==2.5.1 from the PyTorch CPU index, then install scripts/hindi/requirements-indic.txt. Run python scripts/hindi/prepare_indic.py for the official 1.52 GB ZIP and python unified/voice.py indic male female in this environment. Set INDIC_PYTHON to its executable for mixed stories. The prepared model lives under models/v1/hi unless INDIC_DIR points elsewhere. Use trusted checkpoint sources only.

On Linux with recent stable Rust, a C compiler, Bash and FFmpeg, run the following after producing voice WAV and JSON pairs in out/.

```sh
python unified/setup.py asr
bash scripts/hindi/install-tinyasr.sh
python scripts/hindi/tinyasr_qa.py out/tinyasr-audit out out/audit.json
```

## AI drafts

Install Pillow and openvino-genai==2026.5.1.0. Run python unified/setup.py lcm then python unified/assets.py requests/ridge.json or requests/vertical.json. Inspect the PNG and JSON under out/review. After manual review, repeat the assets command with the exact PNG SHA-256 as the last argument. This promotes the pair to approved/. Check the model license and image rights before sharing. The unified compositor matches landscape prompt and seed. Portrait generation is for separate asset review. When a scene requests a missing background, copy the request from out/requests to requests/ and follow these same steps.

## Mobile GitHub

1. In GitHub mobile web, switch to feature/v1.4.1-unified-engine. Create inbox/name.txt or inbox/name.json using a simple ASCII filename. One Hindi line per shot, optionally prefixed with the speaker name and a colon. Commit to that branch. The push starts Unified CPU studio. The legacy stories/ JSON workflow is separate.
2. Open Actions, choose the run for your commit, inspect Regression gates and Render selected stories, then download studio under Artifacts. Use desktop site mode if necessary.
3. GitHub displays Run workflow only when a workflow is registered on the default branch. Until then use branch pushes. Once registered, select this feature branch, task render, story path and quality. Regression runs three documentaries and dialogue. Compare synthesizes six clips and runs TinyASR.
4. Draft takes a requests/*.json path. Review the downloaded PNG. Approve takes that path, the draft run number from the URL and the PNG hash. The resulting studio ZIP includes approved/. Upload the reviewed pair to approved/ on the development branch or copy locally. This workflow has no repository write token.
5. Render Untold Story retains all-raniganj and all-bhopal batch choices. Leave preview enabled for the first pass. Explicit local voices fail on errors. Legacy auto is an opt-in network mode which warns and retries with Kokoro if Edge fails. Legacy default is Kokoro.

## Legacy and tests

Run python unified/setup.py legacy once for the exact documentary fixtures and quantized Kokoro files, which are excluded from Git. Use npm run render -- stories/demo-hybrid.json --preview for the original Remotion schema after npm run setup:browser. The original renderer retains its intro, pre-recorded audio and clip semantics. For tests run npm run typecheck, npm test, python -m unittest discover -s tests and python tests/workflow.py. Use npm run validate -- stories/raniganj-part-01.json for individual legacy scripts.

## Native cartoon adapter

Run python unified/setup.py cartoon to fetch the pinned cartoon source and asset library into the ignored .refs/cartoon folder. The same parser detects original bg_ scenes with speech, calls the upstream registry, cast expansion and validation, and requests each pose from the rig engine at the export frame rate. Use npm run unified -- path/to/story.json. Retain the original speech start times and duration fields. The shared timeline delays overlapping lines to preserve synthesized speech. Long narration may move speech past a planned beat. Use explicit voices keyed by actor ID for predictable casting. The separate legacy cartoon-clip bridge remains available for precomposited footage.

## Floating watermark (Unified renderer)

Every Unified preview/full render now defaults to `untoldstory1657`, with a translucent mark moving smoothly above the subtitle zone. Motion uses the absolute timeline and does not reset at scene changes. Both 9:16 and 16:9 are supported. Change `watermark` in `config.json` or override individual keys in story/scene `config.watermark`: `enabled`, `text`, `mode` (`floating` or `fixed`), `position` (corner preference for fixed mode), `opacity` (0–1), `fontSize` (12–56 at 1080 reference width), `color` (hex), and `period` (4–120 seconds). Fixed bottom placement stays above subtitles. On this branch, Unified CPU studio exposes `watermark` (`original`, `floating`, `fixed`, `off`) and `watermark_name` (blank keeps config). Locally use `WATERMARK_MODE=off node unified/render.mjs inbox/raktvan-ep01.json preview 9:16`, or set `WATERMARK_NAME` to override the brand. The legacy Remotion entry point is unchanged.

## Match the Chatterbox integration sample

In Unified CPU studio, use `voice: chatterbox:documentary` (first sample line) or `chatterbox:suspense` (second sample line). An explicit manual Chatterbox selection uses natural `1.0` speed for Chatterbox scenes, including the historical pilot; duration correction will not retime this selection. `original` preserves the story-authored speed. Different text can still produce different phrasing. The existing checkpoint and preset parameters are unchanged.

## Cinematic horror visual mode

`inbox/raktvan-ep01.json` opts into `config.horrorMode: true` for original fictional 2D stories. Each scene selects a reviewed original image plate by `horror.plate` from `horror/plates.json`, plus optional `camera` (`push`, `pan`, `pull`, `still`), `title` and `blackout` (seconds). The renderer crops and animates the shot natively in 9:16 or 16:9 with the existing watermark. The plates are cinematic still illustrations, not fully animated actors. Audio is unchanged; single short Hindi captions use estimated word timing within measured TTS line duration. The workflow stores SRT separately in `out/subtitles/` to avoid auto-loaded duplicate subtitles; the MP4 already contains captions. Foley notes remain editorial. To add a new shot, review an original image, record its exact SHA-256 and crop and select its ID in the story; unknown or modified assets fail closed.

## Subtitle output (opt-in)

Unified videos now default to `config.json` → `subtitles: false`: no burned-in narration captions or SRT file is delivered. Narration, the watermark, and authored scene titles are unchanged. Set `config.subtitles: true` in a story to enable captions and its SRT. Audio QA reads measured narration times from the scene plan, so caption-free videos still receive sync checks.

## Stylized 3D cinematic pilot (development branch)

`inbox/raktvan-3d-pilot.json` uses the new `stylized_3d` environment with strict `animationMode: 3d`. The original asset registry (`asset-library/registry.json`) defines procedural character appearances, a Devgarh house set, reusable camera shots and movement presets. No third-party models or paid API required. Each scene selects a set, camera and cast IDs with X/Z positions, facing and action; walk also has `to`. Unknown assets fail validation. Native 9:16 render uses Three.js meshes, lighting, shadows, and timed joint movements; speaking mouth motion is envelope-based, not phoneme-accurate lip-sync. The branch push triggers the preview pilot in Unified CPU studio. To run locally: `npm run unified -- inbox/raktvan-3d-pilot.json preview 9:16` (set up Mithi or Chatterbox as appropriate). No claim of full-series quality or exact reference style; this is an initial original 3D pilot for review.
