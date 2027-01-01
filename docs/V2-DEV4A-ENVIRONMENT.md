# V2.0.0-dev.4a — original Devgarh environment kit (first checkpoint)

Dev.3 render and WhisperX jobs both succeeded on [run 53153541659](https://github.com/punitsinghthakur/unified-ai-documentary-engine/actions/runs/53153541659). [Render artifact 18406918234](https://github.com/punitsinghthakur/unified-ai-documentary-engine/actions/runs/53153541659/artifacts/18406918234), [Hindi QA artifact 18408260124](https://github.com/punitsinghthakur/unified-ai-documentary-engine/actions/runs/53153541659/artifacts/18408260124). Successful QA job execution is not a pronunciation approval; inspect QA and listen before final production. This checkpoint does not replace its rigs, characters, source stories, branch, audio or legacy worlds.

## First working slice of Dev.4a

- Existing Devgarh layout (five houses, lamps and existing plot) is extracted into a shared immutable layout helper, used by both the unchanged legacy path and the new opt-in kit. Village exteriors have modular mud/plaster surfaces, framed doors and windows, roof pieces, foundations and steps, textured path and shoulders, static foliage and lamps. Original stylized geometry, not an exact historical site or photorealistic environment. No downloaded model, texture, music, API or new dependency.
- Registry revision 5 adds a pinned procedural recipe `devgarh-village-v4a`, revision 1, source, license, tags and generator/layout path. Search existing approved-compatible recipes by set/tags/revision; exact ID must be found or validation fails. A named kit alone does not activate it. Seed, exact recipe, effective profile and settings recorded in production plan and QA. Existing character/GLB registry retained. Existing clip content-hash cache covers bundle, input and recipe. Geometry/material/data maps are reused within the scene; this is not yet a disk cache across episodes or a general generation pipeline.
- Original Three.js r160 MeshStandardMaterial colour/normal/roughness data textures, correct colour-space flags and mipmaps; metallic scalar zero for clay/timber/ground. Texture sizes bounded at 64/128/256; honor existing textures switch. No displacement map or contact-surface terrain change; no metallic texture for dielectric material. Five shared geometries and chunked static InstancedMesh batches. Bounds checked; resource disposal on benchmark shutdown; animated hero rigs untouched. Profile changes are explicit, and not automatic per-object distance LOD.
- Profiles: Legacy (default for existing stories and if only recipe named); Fast (64px, fewer foliage/roof details, no dynamic shadow casting for kit); Balanced (128px, 1024 shadow map); Cinematic (256px, 1536 shadow map). Reuse existing direct light/fog/camera; two limited warm non-shadow-casting points at night. Existing global shadow flag honored. Ultra unsupported, reject; no HDRI/IBL, baked shadows or physically accurate light yet.
- Short day/night authored proof `inbox/raktvan-v2-dev4a-poc.json` explicitly selects Balanced. Existing Dev.1–3 stories unchanged. New `graphics_profile` workflow input independent from delivery quality, aspect, FPS and voice. Default push targets the short V4a proof; previous story inputs and previous comparison logic preserved. Compare against the exact same proof story with graphics overridden to legacy. Retain Chatterbox Hindi narrator, floating untoldstory1657, subtitles off. Actual audio render and full-quality render to be verified in the triggered GitHub run, not presumed successful.

## Local CPU benchmarks: initial combined-profile POC

Software backend verified as ANGLE Vulkan SwiftShader on local Linux; pinned Three 0.160.1, Node 24, same two authored cameras, seed 291, same timing; 540×960, 12fps, 48 frames/4 seconds per profile, silent graphics-only clips. Each video FFprobe-verified and decoded. Browser render/JPEG readback sample median includes first render; total includes startup, render, encode and validation. Main pass draw calls and geometry resource counts are renderer counters, not shadow pass totals. RSS sampled sum over process tree, approximate and may double-count shared pages.

| Profile | Median frame ms | Relative | Main pass draw calls day/night | Geometries day/night | Approx peak RSS MiB | Total seconds |
|---|---:|---:|---:|---:|---:|---:|
| legacy | 195.7 | 1.00x | 112 / 77 | 150 / 135 | 646 | 13.1 |
| fast | 185.8 | 0.95x | 42 / 40 | 5 / 5 | 631 | 12.2 |
| balanced | 281.8 | 1.44x | 43 / 41 | 5 / 5 | 651 | 19.3 |
| cinematic | 260.2 | 1.33x | 43 / 41 | 5 / 5 | 672 | 16.8 |

One run per profile in the four-profile batch, shared local machine (other test workloads ran concurrently for part of this sample). Earlier two-profile run: legacy 124.7 ms, balanced 218.6 ms, 1.75x. Variability means no claim that Cinematic is faster than Balanced, or that Balanced reliably meets <=1.5x budget. The balanced/cinematic kit submits 647 instances across 43 chunks/material/geometry batches. Lower calls and resource counts, but more triangles than legacy; visual quality and wall time differ, so not a same-geometry isolated instancing speedup. Day/night frame inspections show roof/window/steps and PBR texture detail, warm lamp lighting; still stylized and composition/fog/distant silhouettes need director and atmosphere work. No production default switches. Benchmark each feature individually and combined on actual GitHub CPU plus full-resolution before promoting. Fast removes dynamic kit shadow casting explicitly; no silent substitution.

## Reproduce

```bash
node --test tests/environment-kit.test.mjs
CHROME=/path/to/chromium BENCH_PROFILES=legacy,fast,balanced,cinematic node tools/benchmark-v4.mjs
# Optional full-resolution short graphics-only proof (higher CPU time):
BENCH_FULL=1 CHROME=/path/to/chromium node tools/benchmark-v4.mjs
# Production render on existing configured runtime:
STUDIO_GRAPHICS=original STUDIO_OUTPUT_SUFFIX=-preview node unified/render.mjs inbox/raktvan-v2-dev4a-poc.json preview 9:16
STUDIO_GRAPHICS=legacy STUDIO_OUTPUT_SUFFIX=-legacy-preview node unified/render.mjs inbox/raktvan-v2-dev4a-poc.json preview 9:16
```

Benchmark produces local `out/dev4-benchmark/{legacy,fast,balanced,cinematic}.mp4`, frame JPGs and `benchmark.json`; same proof artifacts uploaded on CI. Silent only; no replacement for narration/WhisperX regression. Local focused tests 25/25, TypeScript passed, 8 Python/3 WhisperX tests and 8 legacy workflow selection scenarios passed; V2 workflow YAML and bash syntax pass. Full Node suite 127/128: existing Kokoro fixture `models/kokoro/SHA256SUMS` missing locally, not a new graphics test failure; previous Dev.3 actual CI passed. New actual GitHub proof pending.

## Roadmap status and next gates

Partial progress on G01 (PBR maps), G08/G15 (profile dynamic shadow budget), G11 (village architecture only), G13 (instancing plus combined benchmark), G20 (geometry/texture reuse, not general LOD), L01–L03 (recipe registry/search/provenance, not all asset categories), W02 (opt-in independent profiles). Existing G/D/A/L/W requirements remain. Separate isolated feature A/B, asset manifests/search for more categories, template variants/temple/ruins, terrain height/contact/displacement, water, spatial distance LOD/baked shadows, performance/full-resolution checks are Dev.4a follow-ups. Dev.4b remains atmosphere/wetness, particles, lightweight fire/smoke, HDRI/IBL, director/creature/lighting and continuity. Do not mark all Dev.4 done. No changes to user story text, previous episodes or main branch.
