# V2.0.0-dev.4b.1 — CPU weather, wetness and lamp atmosphere

## Verified previous checkpoint
Dev.4a.2 [run 53162081835](https://github.com/punitsinghthakur/unified-ai-documentary-engine/actions/runs/53162081835) passed all 132 Node tests, the graphics benchmark, narrated Fast/Balanced preview, 1080×1920/24 fps full output (222 frames, 9.25 s), media checks and WhisperX job. [Render artifact](https://github.com/punitsinghthakur/unified-ai-documentary-engine/actions/runs/53162081835/artifacts/18410548034), [Hindi QA](https://github.com/punitsinghthakur/unified-ai-documentary-engine/actions/runs/53162081835/artifacts/18411121679). GitHub preview frame median 69.5ms Fast, 128.5ms Balanced. Actual full render stage took ~52 s after preview narration was cached. WhisperX WER 43.5%, CER 11.9%; successful execution is not voice quality approval, both lines need human review. No main branch merge.

## Working opt-in increment
- Registry revision 7 introduces original, versioned `monsoon-v4b` (village/riverside) and `after-rain-v4b` (riverside) presets. Compatible registered V4 kit required; explicit features and wetness endpoints validated. Older stories without the property retain their existing worlds/lights/audio. Plans and final QA retain recipe, feature subset, seed, profile and wetness endpoints per scene.
- One fixed-capacity world-space rain LineSegments pool (600 Fast, 1000 Balanced, 1400 Cinematic). Uses same seeded generator as environments, logical time including scene start, no per-frame array allocation and no extra shadow caster. Rain lines depth-tested, not a screen overlay. Terrain sampler approximates bottom height, no collision/splash simulation. Existing legacy rain/snow routes intentionally untouched.
- Weather lighting changes existing backgrounds, key/fill intensity and bounded fog, respects global no-fog flag. No shadow pass, volumetric simulation, or HDRI. Wetness shader modifies dielectric surface color/roughness using a deterministic analytical world-space mask with instancing transforms (no extra texture reads). Leaves, water, characters and lamp materials excluded; explicit interpolated wetness starts at .15, reaches .9, and continues .9 -> .6 after rain. This is a stylized wet-surface approximation, not water pooling, reflection probes or a physical moisture system.
- Existing shrine lamp material and point light flicker (no additional light); two soft-disc Points pools, 18 smoke/22 embers in Fast. Fixed absolute-time particle trajectories, depth-tested transparent material; subtle lamp-sized effect, not full fire/smoke simulation or raymarching. Smoke and embers are benchmarked as one lamp group, no claim of separate measured cost.
- Original rain ambience via current ducked procedural Foley; no generated music or downloaded asset. Rain SFX can be muted through existing SFX gain; additive rain limited to available speech headroom. No change to existing character/narration voices or dialogue balance. 
- New authored proof `inbox/raktvan-v2-dev4b1-poc.json` uses prior exact environment/camera/layout with weather. `STUDIO_ATMOSPHERE=off` removes only newly authored visual effects, not audio; same source and TTS for matched preview. Default original; there is no implicit weather on old stories. Fast explicitly authored for this proof. Workflow also retains older source options. No new project dependency/module weights, paid API, or external asset.
- Renderer QA now records per-scene cache hits/misses and elapsed time, uncached/cached frame counts, narration time, graphics wall time, encoding/verification and total renderer-process time. Workflow setup/WhisperX duration must be measured separately; no claims of cross-run clip caching (existing content-hash clip/TTS cache reused within run; persistent cross-run cache design remains open).

## Local measured software rendering
SwiftShader ANGLE Vulkan, actual browser JPEG readback and FFmpeg decode, same seeded geometry/camera; 2 seconds per shot. Five Fast 540×960 at 12 fps matched variants, 48 frames each: OFF (empty feature list), lighting only, wetness only, particles (rain in day / lamp group at night), all. Full resolution 1080×1920 at 24 fps off/combined, 96 frames each. Graphics-only, silent; not the full narrated workflow.

| Preview variant | Median frame ms | Relative to off | Peak sampled process-tree RSS MiB |
|---|---:|---:|---:|
| Off | 93.0 | 1.00x | 665 |
| Lighting | 121.1 | 1.30x | 658 |
| Wetness | 111.7 | 1.20x | 660 |
| Particles | 91.4 | 0.98x | 665 |
| Combined | 110.6 | 1.19x | 665 |

| Full resolution | Median frame ms | Relative to off | Peak sampled process-tree RSS MiB | Total seconds |
|---|---:|---:|---:|---:|
| Off | 272.3 | 1.00x | 1055 | 33.27 |
| Combined | 247.5 | 0.91x | 1052 | 32.28 |

Each number is one run; full benchmark overlapped part of local testing, and timing is variable. The lower combined full median is **not evidence of speedup**. Main-pass day calls 44 -> 45 and lines 10 -> 610; night calls 33 -> 35 and points 0 -> 40. No extra shadow map; approximate process-tree RSS counts shared pages. Actual rendered frame review: monsoon fog visibly lowers contrast/saturation (intentionally heavy rain); wet night ground shows pooled-looking specular light and flicker; smoke/embers subtle at wide camera. Stylized, not photorealistic. No profile-wide promotion; actual GitHub CPU repeated/long-run combined gates and visual review remain.

Reproduce from repo root:
```bash
CHROME=/path/to/chromium BENCH_STORY=weather BENCH_PROFILES=fast node tools/benchmark-v4.mjs
CHROME=/path/to/chromium BENCH_STORY=weather BENCH_PROFILES=fast BENCH_VARIANTS=off,combined BENCH_FULL=1 node tools/benchmark-v4.mjs
```
Outputs in `out/dev4b1-benchmark` and `out/dev4b1-benchmark-full`, including JPGs, decoded MP4s and benchmark JSON. New GitHub workflow runs both A/B sets plus existing narrated preview, matched dry preview, full and WhisperX jobs; results pending after commit, not presumed successful.

Local tests: 30/30 focused (new 5/5), TypeScript, Python 8/8, WhisperX unit 3/3 and 8 legacy workflow scenarios plus studio YAML/bash checks pass. Full Node 136/137: pre-existing local Kokoro SHA256SUMS fixture missing, passed in previous GitHub setup. No local Chatterbox render in this checkpoint.

## Production time requirement and remaining gates
3–5 minute real Full HD portrait 24fps video including narration/dialogues, effects, mixing, final encode, QA and setup on GitHub CPU in 60–90 minutes. Five minutes = 7,200 frames; provisional 60-minute graphics allocation = 500 ms/frame average **inclusive of render overhead**, reserving 30 minutes for other stages of 90-minute limit. Reallocate based on measured TTS/QA time; target not proven by 4-/9-second proofs or median-only extrapolation. Dev.4b/5 intermediate 30–60 second representative proof, Dev.8 actual 3–5 minute full 3D and 2D/hybrid test with cold and warm cache evidence. Do not trade resolution, voice pacing, sync, shot integrity or quality invisibly to meet time budget. Gate higher profiles/effects only after actual measurement. See master extension.

G04/G08/G10 (lighting/fog), G16 (wetness), G17 (rain/ember pool), G18 (lamp smoke/flicker) partially completed in tested opt-in kit. Next Dev.4b.2: HDRI or bounded synthetic IBL, dust/leaves, better mist/shafts, shadow optimization, director and creature work. No actual raymarch/fire simulation, complete volumetric clouds, historical accuracy or broad actor/terrain interaction claim. Dev.4a displacement and baked shadows still open; Dev.5–8 unchanged.
