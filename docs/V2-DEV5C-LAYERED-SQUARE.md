# Dev.5C — 2.5D, square video and validated controls

Development checkpoint on top of Dev.5B (`6a4de51`). Opt-in; no GPU, paid API or new dependency.

## Implementation

- **2.5D (W01)**: `animationMode: "2.5d"` on a registered `stylized_3d` set. The set is rasterized once into four overlapping depth plates (far, middle, stage, front) with 18% overscan; overlap and runtime edge guards aim to avoid uncovered canvas edges; general occlusion across depth cuts still needs visual review. Rigged cast, lip-sync, expressions, interactions, leaves, dust and light shafts stay live between the plates. Soft contact marks replace cast shadows on the ground.
- Scene control: `"layered": {"move": "still|pan-left|pan-right|push|pull|drift", "strength": 0.1–1, "framing": "cast|set"}`. `cast` (default) fixes one camera that holds every mark, including a walk's destination, in any ratio. `set` keeps the authored camera.
- Shots whose set itself moves (wide river/shrine bank, banyan crown, chained stone, door silhouette) are rejected, not frozen. The 3D cinematic director and close-ups are 3D only. A 3D story is never relabelled as 2.5D.
- **Square (W03/W04)**: ratio `1:1`, 540×540 at 12 fps and 1080×1080 at 24 fps, optional 720×720; output suffix `-square`. 3D/2.5D render natively; landscape-authored 2D, hybrid and historical scenes keep their full 16:9 picture between title and caption bands.
- **Validated controls**: `tools/preflight-studio.mjs` checks story, ratio, resolution, FPS, mode, renderer, voices, workers and watermark right after `npm ci`, before Blender, models or speech. Voices outside Mithi, Kokoro and the three Chatterbox presets are refused in this workflow.
- Automatic pushes to the development branch test `inbox/raktvan-v2-dev5c-poc.json` at 1:1. Same script, voices and cast as Dev.5B. Manual dispatch retains the 9:16 default.

## Supplied patch author’s local evidence (2027-01-02; not independently reproduced)

Chromium SwiftShader, two-CPU machine, Full HD 1080×1920 at 24 fps, three scenes × 96 frames, silent, synthetic line timing. Includes browser start, model load, plate bake and encoding. One run.

| Scene | 3D ms/frame | 2.5D ms/frame |
|---|---:|---:|
| 1 | 321 | 291 |
| 2 | 328 | 259 |
| 3 (3D uses close-ups) | 428 | 286 |

About 1.29× total throughput. Camera composition differs by design. This does not meet or prove the 60–90 minute production target.

- Prior output: 21 sampled frames across existing 3D, hybrid and 2D stories, portrait and landscape, are byte-identical to `6a4de51`.
- Complete 1:1 preview pipeline (250 frames, captions, transitions, native HyperFrames title) ran with **placeholder tone audio**, because speech models were unavailable locally.
- Not verified: real Hindi voices on this checkpoint, the GitHub Actions run, human listening and visual approval.

Reproduce: `BENCH_FULL=1 BENCH_SECONDS=4 BENCH_RATIO=9:16 node tools/benchmark-layered.mjs`

## Limits and next step

Plates are static: no flowing river, flickering lamp or changing wetness inside a 2.5D shot. Historical 2D portraits/archives in 1:1 are implemented but were not visually reviewed. Next is Dev.5D: CPU performance, caches and the mandatory full original Episode 1 comparison.

## Integration review on Dev.5B

All 13 pre-existing touched files matched the patch's original Git blob IDs. Patch applied cleanly; Node tests (186/186) and TypeScript check passed locally. The independent graphics benchmark could not start because the restored sandbox lacks the Chromium executable. The supplied benchmark and frame-equivalence figures above are author-reported, not a new measured result. CI now also runs a bounded Full HD square comparison (three scenes, one second per scene per mode, no synthesized speech) and uploads both clips and its timing JSON; preview/full production rendering and WhisperX remain the real-audio gate. Preflight handles BOM-prefixed JSON and validates the editorial option. No new dependencies or changes to main.
