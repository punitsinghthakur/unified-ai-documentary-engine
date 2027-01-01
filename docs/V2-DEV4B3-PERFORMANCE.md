# Dev.4B.3 — scoped HDR + persistent raw speech cache (CPU proof)

## Previous measured baseline
Dev.4B.2 GitHub run [53168143634](https://github.com/punitsinghthakur/unified-ai-documentary-engine/actions/runs/53168143634) succeeded (142 Node tests; 33.1667s full HD / 796 frames, 24fps; synchronized audio/video, peak -0.219 dBFS, no full-scale PCM samples). Full HD Fast representative off/combined median 378.6/1139.5 ms/frame. Four-shot full render took 955.4s graphics; first preview cold speech 241.5s, full speech hit 0.592s, whole workflow approximately 35 min including independent A/B tests, installs, two renders and WhisperX. WhisperX WER 65.5%, CER 46.7%: five lines flagged for listening; success of QA execution is not successful pronunciation. No model substitution or speed change in this checkpoint.

## Implemented
- Optional atmosphere.iblScope = "cast-accent" assigns the same original synthetic linear HDR PMREM texture to cast materials and named shrine/architecture accents only (trim, shrine-lamp), rather than all terrain, water and vegetation. No new dependencies or external HDRI. Scene-wide full remains the default for older scenes with no scope. No change to scene dimensions, camera, geometry, particle effects, shadows, audio, water motion, renderer or output settings. Disposal restores the original maps and intensities. This deliberately reduces environment fill; it is not pixel-identical to full IBL.
- Raw voice cache separated from scene/video cache. Workflow key derives from exact effective deduplicated text/voice pairs (including pronunciation replacement and narrator override), repository synthesis code/dependency/checksum hash and runner OS. Fixed thread setting; legacy local path unaffected unless explicit cache revision supplied. Custom Indic model directories are not eligible. Validated RIFF/WAVE headers/chunks; FFmpeg decodes each utterance as before. Voice worker atomically publishes only verified output. No speed/normalization/mix/cue changes. Preview and full report cache hits/misses separately; cross-run exact-key restore is optional (voice_cache off regenerates on next run; repeat rendering within a job still reuses). No broad prefix restore or raw video/PCM uploads to cache.
- Existing Chatterbox model identity is a pinned adapter runtime + named checkpoint, not a verified immutable weight hash. When updating upstream weights/runtime or rejecting a cached take, turn voice_cache off or bump the cache namespace/revision. Reused speech is **not** evidence of pronunciation or commercial model clearance; QA still runs. Cross-run restoration is pending a second actual workflow; short local tests exercise key, WAV, dedup and hit/miss logic with fixtures.
- New authored story is a matched copy of 4B.2 (same exact dialogue, actor poses, camera, wetness, graphics profiles, features, seed and frame settings), only explicit per-scene scope plus production note. All old stories and registry entries remain unchanged.

## Actual local graphics-only evidence
SwiftShader, two actual registered GLB actors, matched day and night shots, 1080x1920, 24fps, Fast profile. Half-second per shot for a 1-second / 24-frame *silent* smoke proof per variant; all MP4s fully decoded. Original full scene, direct-light-only and scoped run consecutively on same machine, all other effects retained. Sampled shared process-tree RSS (may double-count); medians are browser render/readback, total includes startup and encode.

| Variant | median ms/frame | total s | sampled RSS MiB | affected standard materials |
|---|---:|---:|---:|---:|
| IBL off | 425.2 | 17.21 | 820.6 | 0/36 |
| Full scene | 780.3 | 24.34 | 837.1 | 36/36 |
| Cast + accents | 447.3 | 17.21 | 831.4 | 28/36 |

43% lower median frame time than full and ~5% above IBL-off in this small sample. Day/night warm medians full 780.1/728.3 vs scoped 487.6/405.3 ms. Visual checkpoint: all three frames same composition; cast gets HDR fill in scope, terrain and foliage have lower ambient fill than full, shrine remains warmly lit. Stylized models still simple; no quality equivalence claim. No default promotion for old scenes; selected scope only on new proof. GitHub benchmark uses two seconds per shot (96 frames per variant), then 33s-ish narration preview and actual full HD render with final WhisperX QA.

Reproduce:
```bash
CHROME=/path/to/chromium BENCH_STORY=budget BENCH_FULL=1 BENCH_PROFILES=fast node tools/benchmark-v4.mjs
# Fast smoke only: add BENCH_SECONDS=.5; separate output dir, 24 frames.
```
Output: out/dev4b3-benchmark-full (or -0.5s), benchmark.json, three silent MP4s and matched JPGs. Normal GitHub production renders selected story at authored profiles with dialogue. 500ms/frame *average including graphics overhead* is provisional for five minutes, not guaranteed from a short median. 447ms × 7200 frames ≈ 54 min graphics alone; extrapolating prior cold TTS ≈ 36 min adds up before setup and QA, so cold 5-minute 90-minute target remains unproven and at risk. Repeat runs can save raw TTS, not first-time speech.

## Validation / next work
- 40 focused tests passed (required real model checks, five new tests). Full local Node 146/147, only pre-existing absent local Kokoro SHA256SUMS setup fixture; TypeScript, Python 8, QA 3, legacy workflow 8 scenarios and YAML/bash syntax passed.
- Dev.4B.3 GitHub proof and real speech-cache restoration are pending until measured. Do not mark full version complete on local smoke only.
- Next: diagnose individual WhisperX flagged lines, check original audio versus reference; benchmark Chatterbox CPU thread budget without changing timbre, render worker concurrency with memory budget, cast/scene cost (no hidden FPS/resolution changes). Continue original director/creature/shadow and editorial roadmap after performance evidence. Actual 3–5 minute Full HD cold/warm production and QA required before claiming 60–90 minute acceptance.

**Verified follow-up:** CI 53174073134 passed all 147 Node tests, rendered 796 Full HD frames (33.1667s), graphics wall 413.85s versus previous 955.39s, 5/5 raw speech hits within job and cache saved. Same-run Full HD scoped median 478.0ms vs full 849.9ms. WhisperX global WER .701/CER .50, so pronunciation remains review-needed. See [Dev.4B.4 evidence](V2-DEV4B4-CPU-QA.md).
