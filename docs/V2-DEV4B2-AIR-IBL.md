# V2.0.0-dev.4b.2 — synthetic HDR IBL, airborne effects, explicit shadow budget and cast proof

## Prior checkpoint verified
[Dev.4b.1 workflow 53164524374](https://github.com/punitsinghthakur/unified-ai-documentary-engine/actions/runs/53164524374) succeeded: 137/137 Node tests, narrated wet/dry preview and 223-frame 9.292s Full HD, media checks, and WhisperX execution. [Render/benchmark artifact](https://github.com/punitsinghthakur/unified-ai-documentary-engine/actions/runs/53164524374/artifacts/18412620830), [Hindi QA](https://github.com/punitsinghthakur/unified-ai-documentary-engine/actions/runs/53164524374/artifacts/18411752315).
Actual GitHub 540×960 Fast median 70.4ms off, 71.7ms combined. Full HD off 237.3ms, combined 246.3ms (~1.04x). Full render graphics wall time 54.66s for 223 freshly rendered frames, cached audio 0.20s. Cold first preview voice time was 88.63s for 9.33s output; renderer process ~99.1s with preview graphics. Audio peak −2.19dBFS, zero full-scale PCM samples. WhisperX WER .50 / CER .107, both lines require human review; job success does not imply correct pronunciation. End-to-end workflow ~11 minutes including setup and both previews. No main merge.

The old environment-only throughput does not predict a cast-heavy 3–5 minute video. TTS is a material bottleneck as well as frame cost; one short cold/cached sample cannot prove sustained throughput. Measure longer mixed voices/character shots before changing quality/defaults or choosing caching/concurrency. Preserve voice profiles, pacing and synchronization.

## Implemented (opt-in)
- Registry revision 8: `sunbreak-v4b2` and `moonlight-v4b2`, original atmosphere recipe revision 1, compatible with registered riverside set. Existing V4a/4b.1 presets, camera paths, stories and default graphics are unchanged. One new authored medium-wide river-path camera.
- True image-based lighting using a generated 64×32 linear half-float equirectangular HDR map (day/night analytic radiance peaks 5.43/2.58), filtered with Three.js pinned r160 PMREM, assigned to scene.environment and tuned per-material environment intensity. One prefilter per scene/WebGL context, no external assets or paid model. Temporary source and PMREM resources released correctly; no cross-context GPU texture cache. This is a synthetic original radiance probe, **not** photographed HDRI or scene-accurate reflections. Optional feature only. Explicit removal via atmosphere features/off; no silent downgrade.
- Reuse prior fixed Points pool and shared soft-disc texture for drifting dust/motes (72 Fast / 110 Balanced / 160 Cinematic). Real geometric leaf instances (24 / 38 / 56) with one shared leaf mesh and seeded movement independent of frame order. No additional shadow caster or physics. Only Fast/short Balanced proofs measured so far; Cinematic untested.
- Two/three tapered, additive depth-tested world-space light shaft quads with across/length alpha falloff; not a 2D screen overlay, volumetric scattering simulation, or physically shadowed raymarch. Beam placement handcrafted; no automatic director yet.
- Optional Balanced 512 vs 1024 and Cinematic 1024 vs 1536 dynamic directional shadow map budget. Retain original frustum/direction and dynamic casters. Fast remains without dynamic shadows; global off takes precedence. No baked shadows; lower map resolution can lose fine detail. Local Balanced comparison retains visible cast shadows, no measured reliable speedup. Do not promote.
- Authored four-shot `inbox/raktvan-v2-dev4b2-poc.json` tests a longer ~30–60s target narrative (actual Chatterbox/secondary-dialogue timing determines duration, not claimed yet). Existing Arjun/Gauri registered Blender GLB revision3, walking/listening/fear, pose/position/identity continuity, wetness endpoints continuous, Hindi narration plus Gauri dialogue, original Foley. First shot deliberately Balanced, other shots Fast; no hidden profile switch. Day path shot follows walking backs; shrine night reveal frames Gauri and shrine (Arjun partly/out of frame); final path shot stages both. No assertion of new body/creature animation.
- Production manifest records actual stylized renderer stats (including PMREM and effective shadow state) for newly rendered scenes; cached scene statistics may be absent. Prior per-stage timing preserved. No additional dependency; no music or downloaded HDRI.

## Local software-render benchmarks
Actual Chrome ANGLE Vulkan SwiftShader plus FFmpeg FFprobe/decode; same day walking cast and night shrine shots (first/third from the longer proof); 4-second silent clips. Off retains existing lighting, wetness, lamp group to isolate new features. One run per setting, pooled median includes render/readback and first-frame costs; no claim of statistically reliable optimization. Process RSS sums shared pages and is approximate. Actual two reusable GLB cast models loaded and animated in each shot. Off and combined view clearly differ: day warm fill, visible beams, leaves/motes and subtle night illumination; still low-poly stylization. Day main-pass draw calls 142 -> 145, triangles 50,767 -> 50,917; night 97 -> 100, triangles 31,043 -> 31,191.

| Fast 540×960 at 12fps | Median ms/frame | Relative | Peak RSS MiB |
|---|---:|---:|---:|
| Off | 199.0 | 1.00x | 701 |
| IBL only | 243.7 | 1.22x | 716 |
| Dust only | 213.3 | 1.07x | 708 |
| Leaves only | 224.6 | 1.13x | 711 |
| Shafts only | 218.4 | 1.10x | 721 |
| Combined | 229.5 | 1.15x | 735 |

IBL PMREM initialization measured 25–45ms in combined local runs (separate from initial scene startup, includes flush). Values are short shared-machine measurements, not throughput promises.

| Balanced 540×960/12fps | Median ms/frame | Relative | Peak RSS MiB |
|---|---:|---:|---:|
| Original dynamic 1024 shadow | 228.1 | 1.00x | 757 |
| Budget dynamic 512 shadow | 226.7 | 0.99x | 731 |

Full HD local combined graphics-only evidence: 96 frames at 1080×1920/24fps, 702.1 ms/frame median (day warm 726.0, night warm 689.3), total 76.53s and approximate 1083 MiB peak tree RSS. This local sample exceeds the provisional 500ms/frame graphics budget; if comparable median held across 7,200 frames, graphics alone would be ~84 minutes even before narration/setup/QA, so no production promotion. Full off/combined matched comparison is scheduled in GitHub rather than claimed from local combined-only. Actual GitHub runner and representative full-length scene mix may differ. The synthetic prefilter was 32–35ms; sustained frame shading/geometry/readback, not PMREM startup alone, must be optimized..

Reproduce:
```bash
CHROME=/path/to/chromium BENCH_STORY=air BENCH_PROFILES=fast node tools/benchmark-v4.mjs
CHROME=/path/to/chromium BENCH_STORY=air BENCH_PROFILES=balanced BENCH_VARIANTS=off,shadow,combined node tools/benchmark-v4.mjs
CHROME=/path/to/chromium BENCH_STORY=air BENCH_PROFILES=fast BENCH_VARIANTS=off,combined BENCH_FULL=1 node tools/benchmark-v4.mjs
```
Output dirs `out/dev4b2-benchmark`, `out/dev4b2-benchmark-balanced`, `out/dev4b2-benchmark-full`. GitHub performs all comparisons, then the longer actual narrated preview/full proof and QA, not a duplicate full narrated dry comparison. Actual GitHub result pending after push.

Tests: 35/35 focused; new 5/5; Node full local 141/142 (existing missing Kokoro model SHA256SUMS fixture; prior GitHub setup passed); TypeScript, Python 8/8, WhisperX 3/3, legacy workflow 8 scenarios and YAML/bash checks passed.

## Roadmap / CPU gate
Partial progress G14 (synthetic HDR IBL), G15 (dynamic map size), G17 (bounded dust/leaves), G18 (light-shaft approximation), L01/L03 (registered original environment/lighting recipes). Prior weather/render timing preserved. 30–60s intermediate fixture tests actual duration, actor load, mixed voices (+ existing whisper audit) and stage costs. No feature-wide default promotion. 3–5 minute 60–90 minute end-to-end acceptance remains pending; record average per-frame wall time, actual voice, setup, QA, cache behavior, memory and output. Bottlenecks may shift to narration on simple shots; no silent quality/voice downgrade. Prioritize a performance gate before broadening effects: profile IBL/material shader/readback, cast mesh/draw-call budgets and scene/voice cache; evaluate bounded scene concurrency with measured RSS; use existing manual profile/features for explicit quality decisions. Director shot selection/tracking/reveal, creature animation, improved LOD/shadow bake, true displacement/contact, motion blur/DOF, archival licensed HDRI and physically expensive effects remain pending or optional; preserve Dev.5–8 and original constraints.
