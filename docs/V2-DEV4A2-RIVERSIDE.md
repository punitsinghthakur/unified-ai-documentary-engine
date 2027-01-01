# V2.0.0-dev.4a.2 — riverside terrain, water, architecture and vegetation LOD

## Previous checkpoint verified
Dev.4a [workflow 53157777122](https://github.com/punitsinghthakur/unified-ai-documentary-engine/actions/runs/53157777122) succeeded (render and WhisperX jobs; all 128 Node tests). [MP4s and benchmark](https://github.com/punitsinghthakur/unified-ai-documentary-engine/actions/runs/53157777122/artifacts/18408988259), [WhisperX evidence](https://github.com/punitsinghthakur/unified-ai-documentary-engine/actions/runs/53157777122/artifacts/18409197493). Narrated legacy/kit previews 540×960 at 12fps (106 frames each); full 1080×1920 at 24fps (211 frames). CPU matched village median frame times legacy 130.2ms, Fast 196.3ms, Balanced 310.8ms, Cinematic 319.9ms. Balanced is ~2.39x legacy, over the 1.5x budget; no default promotion. Successful QA execution is not human pronunciation approval.

## Working increment
- Registry revision 6 adds original fictional `devgarh-riverside-v4a2` recipe revision 1, indexed by tags, license, source and set. Resolves explicitly before generation; no downloaded assets. Both old village and new environment reuse the shared PBR map, material, geometry and instancing implementation. Old set names, stories, camera routes and defaults unchanged.
- Seeded, vertex-deformed real terrain with soil/vegetation/riverbank color blending. Original stone shrine with stepped roof and recessed entrance styling, ruined wall and masonry. Height sampler shared with environment props; flat central corridor to retain prior flat-floor rig assumption. This is not a historical reconstruction, erosion simulation, shader displacement-map proof or slope-aware IK.
- Real indexed river geometry with bounded animated vertices and moving surface streaks; deterministic absolute-time playback and fixed conservative bounds. No physical fluid simulation, reflection/refraction, raymarching or GPU dependency.
- Shared meshes and material/texture reuse; spatial chunks, 42 seeded tree centers for both proof profiles, explicit distance-based alternate crown meshes in Balanced/Cinematic. Only one mesh of each LOD pair visible. Static Fast uses low-poly crowns. LOD is a hard distance switch, not yet hysteresis/crossfade; batch-level rather than individual tree distance. Additional grass in higher profiles.
- Two authored day/night cameras preserve the landscape layout with new fog distance and warm point light. The fixture has no cast; validated flat corridor is not evidence of animated actors traversing sloped terrain.
- New kit needs explicit Fast/Balanced/Cinematic selection; legacy is rejected rather than silently selecting the wrong set. Fast is authored only in this short PoC; no changes to existing stories' default profiles. Existing Chatterbox and QA, 9:16 watermark untoldstory1657, no subtitles. Existing workflow defaults to this new PoC, with matched Fast/Balanced preview when preview is requested, full render and WhisperX; keeps prior manual stories and their comparisons.

## Local software-render proof (final camera/layout)
Actual SwiftShader ANGLE Vulkan backend, 540×960, 12fps, 48 frames/4s per profile, silent graphics-only clips; FFprobe and decode successful. These are combined profiles, not isolated feature A/B. One run per profile; local runner variance is substantial. Main-pass draw calls exclude shadow passes, RSS is a sampled process-tree estimate.

| Profile | Median frame ms | Main calls day/night | Terrain / water vertices | Peak RSS MiB | Total seconds |
|---|---:|---:|---:|---:|---:|
| Fast | 51.8 | 44 / 33 | 1681 / 174 | 664 | 5.10 |
| Balanced | 200.6 | 45 / 35 | 4225 / 369 | 670 | 13.79 |

Balanced: 320 logical instances in 61 batches, 20 canopy LOD pairs, 17–18 distant pairs on day shot and 11 on night shot; Fast 283 instances in 61 batches. Initial iteration before camera/layout tuning showed 107.5 and 141.8 ms; not directly comparable to final. Final image review: clearer river/shrine framing and warm night lighting; stylized low-poly, not photorealistic; visible terrain pattern. New Balanced cannot be promoted under CPU budget without repeated matching benchmarks. No claim that LOD alone is faster; future gate isolates LOD, terrain, water and material costs, and tests full resolution on CI.

## Validation
- Focused renderer/rig/environment tests 25/25 (new riverside tests 4/4). Full local Node 131/132; existing Kokoro SHA256SUMS fixture absent locally (passed previously in CI with setup). TypeScript, Python 8/8, WhisperX unit 3/3 and eight legacy workflow input-selection scenarios passed; studio workflow YAML/shell syntactic validation passed.
- New full narrated rendering and QA must be verified after the push; local clips are silent only.
- Reproduce: `CHROME=/path/to/chromium BENCH_STORY=riverside BENCH_PROFILES=fast,balanced node tools/benchmark-v4.mjs`. Output `out/dev4a2-benchmark/{fast,balanced}.mp4`, corresponding JPGs, `benchmark.json`.
- New dev.4a.2 fixture: `inbox/raktvan-v2-dev4a2-poc.json`. All prior fixture inputs remain valid. Workflow uses existing Three.js and FFmpeg; no new project dependency, paid API or model weights.

## Roadmap gates
G02 terrain, G03 water, G11 architecture, G13 instancing and G20 LOD progress in a tested opt-in kit. G12 displacement map, G15 baked shadows and isolated per-feature CPU budgets remain open. Dev.4b wetness, HDRI/IBL (license-gated), weather particles, lightweight fire/smoke, cinematic director and creature work follow; Dev.5–8 roadmaps preserved. Full episode, character interaction on terrain, full workflow evidence, human Hindi review and quality approval remain pending.
