# V1.4.1 candidate

Recovered the mine engine by three-way comparison. Integrated native cartoon frames, Canvas overlays and Three.js, cached CPU narration, Hindi visemes and ASR, reviewable LCM drafts, MP4 validation and mobile workflows. Added short review scripts and separated previous reports from current evidence.

## Roadmap

* 1.4.2 expands historical assets and their source records.
* 1.4.3 improves terrain, lighting and cinematic camera direction.
* 1.4.4 improves speech quality, pronunciation and motion alignment.
* 1.5.0 targets production release after human approval and platform verification.

### V1.4.2 — EP00 archival-photo review
- Reusable, explicit strict-2D historical archive manifest; reviewed source URL, actual date, place, attribution, license, SHA-256 and contextual scene/year allow list.
- Seven downloaded period assets replace eight reconstructed pilot scenes; preserve original narration, subtitles, and the animated maps/timeline and symbolic scenes. Authentic stills are distinguished from reconstructed art; aspect-preserving camera drift without AI retouching.
- CPU archive cache and fail-closed verification wired into the existing renderer and preview/full workflow. Prior pilot remains intact, with a separate review-only reframe command.
- No full episode production or automatic merge. Archive review remains pending.

### V1.4.2 — Episode 00 full production (pilot approved)
- Separate full-story JSON retains all eight chapters and the approved two-line opening hook. The original 60–90s pilot remains unchanged.
- 90 scenes, 96 actual Mithi Satvik narration cues, 29 unique archived photos/postcards/primary documents (plus the existing 1938 portrait). Context dates and license labels distinguish originals from reconstructions. The uncertain Ischl print is not used in the full episode.
- New sourced July 1932 election chart, honest date/context labels, and bounded opt-in CPU render workers (1 by default; up to 4).
- Existing GitHub Actions full-quality batch targets only Episode 00, not subsequent episodes or main.

## V2.0.0-dev.1 (2027-01-01, development candidate)
- Base feature/whisperx-hindi-qa; selectively restored the already-tested balanced chronological 2D story and subtitles-off flag from Chatterbox/balanced dialogue branches. Preserve native full 3D and legacy paths.
- Added registry v2 generated-model metadata and a headless Blender rigged Arjun asset proof (GLB, 11 joints, three clips, speech morph); optional Three.js loader and real animation mixer, verified provenance.
- Added validated studio settings, narrator-only voice override, dialogue/Foley gain and PCM peak evidence; added word-edit QA details to existing WhisperX.
- New V2 branch-only CPU workflow for short preview/full/procedural comparison and final-audio QA. These are pending integration/visual review until successful workflow output is obtained.
- Cumulative upstream compatibility and implementation roadmap: docs/V2-MASTER-AUDIT.md. No paid APIs or GPU-only dependency activated. Main unchanged.

### V2.0.0-dev.1 CI fix
- First proof run 53135770246 failed before rendering because Ubuntu Blender 4.0.2 could not import NumPy in the glTF exporter, but Blender exited zero and the optional asset test skipped. Install system NumPy, expose the distro Python package path only to Blender, propagate Blender Python errors, check both generated artifacts and require the real GLB test on CI. No video was produced by the failed run.

## V2.0.0-dev.2 — reusable family characters and action timing (candidate)
- Preserve Arjun V1 and existing story JSONs; add original registry-driven Arjun, Gauri and Kishan V2 GLB assets, 18-joint shared rig, blended knee/elbow skin weights and unique costumes, faces and relative height.
- Ten named clips (all nine authored actions plus Talk) and four facial morph channels. Deterministic Three.js per-frame clip blending, speaker-only mouth/gesture control, staggered blinks, directed gaze and distance-driven walking ending before the first own dialogue where possible.
- Existing renderer, voice settings, 2D/3D stories, old asset backend and QA preserved. New short comparison story and separate full-length authored family rig variant; old worker/creature remain procedural.
- CPU workflow builds/caches all models, runs required real GLB/animation tests and renders Dev.2 short preview/full with a fresh Dev.1 preview on the same speech. Full-length variant is opt-in after visual review; no new AI dependency, paid service or merge to main.

## V2.0.0-dev.3 — contact-aware character motion and text-guided speech (development candidate)
- Prior Dev.2 CPU render and WhisperX job completed on run 53138555205, with 3 MP4s. ASR WER 45%, CER 14.7% and 100% recognized-word alignment; pronunciation review still required.
- Opt-in contact-v3 scene profile and V3 GLBs. Keep the shared 18-joint skeleton and ten clips; add an independent SpeechRound morph for rounded Hindi vowels. Dev.1/Dev.2 models, story scripts and render profiles stay available.
- Distance-based alternating world-space foot contact and analytic two-bone IK on actual skinned legs, pelvis lowering, level sandals and staged pivot foot placements. Deterministic gaze/nods, explicit scene focus and line-triggered gentle arm reach to another actor (comfort cue).
- Reuse offline Hindi phonetic mouth-shape rules plus the measured pre-Foley speech envelope and spokenText; separate open/spread/round influences, silence and bilabial closure. Not a phoneme forced aligner.
- New matched short comparison source and 12-scene full-length variant; workflow builds/verifies V1/V2/V3 assets and renders Dev.3 preview/full resolution and Dev.2 preview on shared utterances. No new production dependency, cloud GPU or paid API.

### V2.0.0-dev.3 — additive Dev.4–Dev.8 planning checkpoint (2027-01-01)
- Preserve the original master audit, branch, completed Dev.1/Dev.2 and active Dev.3 work. Extend the existing roadmap with cinematic PBR/terrain/water/atmosphere, director/continuity, audio direction, searchable versioned assets, independent graphics profiles, 2.5D and 1:1.
- Add docs/V2-ROADMAP-EXTENSION.md: current evidence and feature-by-feature classification, dependency-ordered acceptance gates, ten reference technology decisions supplementing the original 13-tool matrix, CPU benchmarks, commercial provenance checks, and mandatory final Dev.8 evidence report.
- Documentation only; all added functionality remains planned/partial/optional unless tested. No rendering, workflow, dependency, story, asset, or main-branch change; no extra CI requested for the planning update.

### V2.0.0-dev.3 — architecture and CPU graphics roadmap addendum (2027-01-01)
- Add G11–G20 to the existing Dev.4–Dev.8 extension (48 IDs total): reusable procedural architecture, displacement, existing InstancedMesh reuse, HDRI/IBL, optimized and baked shadows, wetness, CPU particles, lightweight fire/smoke/lighting, optional simulation/raymarching, LOD and resource optimization.
- Audit existing world/terrain/instancing/weather and stylized sets; add per-feature software-render A/B benchmarks and combined-profile default eligibility, historical provenance and license restrictions, fallbacks and final evidence requirements. Preserve all prior requirements and version gates.
- Documentation only; no runtime integration, benchmark, render, dependency or workflow changes. No extra CI requested; main unchanged.

## V2.0.0-dev.4a — environment kit checkpoint (development candidate)
- Dev.3 CPU and WhisperX jobs succeeded on run 53153541659; pronunciation approval still pending. Preserve prior rig/audio/scene pathways.
- Add opt-in original Devgarh village recipe (registry v5), shared canonical layout, searchable/versioned original asset ID, procedural colour/normal/roughness textures, batched repeated geometry, detailed houses and warm lamp lighting. Fast/Balanced/Cinematic settings independent of preview/full; legacy defaults preserved, Ultra rejected.
- Add matched day/night local SwiftShader benchmark and short narrated production proof story plus same-story legacy comparison workflow. All four local 4s silent graphics videos decoded and verified; real full production and new CI still pending. See docs/V2-DEV4A-ENVIRONMENT.md for measured render timings, 25 focused passing tests and existing missing Kokoro fixture.
- No new dependencies, model downloads, paid APIs or mandatory GPU. This is the first Dev.4a slice, not the complete Dev.4 feature set.

### V2.0.0-dev.4a.2 — original riverside environment
- Verified Dev.4a GitHub render and WhisperX workflow 53157777122. Balanced village profile exceeded CPU promotion budget; original defaults retained.
- Added registered shrine/ruin terrain kit, animated indexed river, spatial InstancedMesh and distance-based canopy LOD; shared V4 resource management and existing village layout. Explicit profiles only, no new dependencies.
- Added matched local software-rendered Fast/Balanced clips, tests and CI artifact path. Fast authored in new short proof; previous stories and existing pipeline preserved. New narrated preview/full and QA pending CI; see docs/V2-DEV4A2-RIVERSIDE.md.

### V2.0.0-dev.4b.1 — atmospheric CPU proof
- Verified Dev.4a.2 CI 53162081835 (132 Node tests, narrated preview/full and QA execution); pronunciation review stays open.
- Registry revision 7: explicit monsoon/after-rain presets, fixed-capacity rain and lamp particles, fog/direct-light controls, world-space wetness masks and rain Foley. Reuse existing environment resources and audio; visual-only off switch, no mandatory dependency or changed old scene defaults.
- Measured local matched Fast preview feature groups plus full-resolution off/combined; 30 focused tests passed. New proof, timing manifest and CI artifacts. No speedup/production quality claims from single short runs. Added 3–5 minute 60–90 minute CPU turnaround acceptance to roadmap; actual new narrated CI pending.

### V2.0.0-dev.4b.2 — HDR IBL, airborne effects and cast timing proof
- Dev.4b.1 GitHub 53164524374 passed 137 tests, narrated preview/full and WhisperX job. Voice WER .50/CER .107 require listening; 88.63s cold voice time for 9.33s output is a production bottleneck.
- Registry revision 8: original synthetic HDR-based IBL/PMREM, seeded dust & real instanced leaves, depth-tested tapered light shafts and optional smaller dynamic shadow maps. Old presets and defaults preserved.
- Four-shot original longer target proof with previous Arjun/Gauri GLB revision3, mixed narration/dialogue, per-scene effective renderer data and CPU timing. Matched local software rendering and tests; cast-heavy combined Full HD local median 702.1ms/frame exceeds provisional budget, no default promotion. GitHub narrated proof pending. Actual 3–5 minute acceptance not claimed; see docs/V2-DEV4B2-AIR-IBL.md.

## V2.0.0-dev.4b.3 — CPU HDR budget and raw speech cache (development checkpoint)
- Preserve the successful Dev.4B.2 run 53168143634 and all original stories/assets. New explicit cast-accent IBL scope limits costly HDR shading to cast + named architecture accents; full IBL still available and unchanged by default.
- Matched silent Full HD SwiftShader local 24-frame proof: 780.3ms full vs 447.3ms scoped median; all three variants decode. New 4B.3 narrated story differs only in IBL scope and metadata.
- Optional exact persistent raw WAV cache between workflow runs; atomic validated voice publications, unchanged engines/profiles/pacing/balancing, cache counts in timing QA. Actual reuse across runs still needs CI evidence; cached takes still require WhisperX and listening review.
- Added five tests and Full HD A/B benchmark CI with previous compatibility paths preserved. 146/147 local Node tests (old missing model fixture), 40/40 focused; see docs/V2-DEV4B3-PERFORMANCE.md. No paid API, GPU dependency or main modification.

## V2.0.0-dev.4b.4 — bounded CPU concurrency and Hindi QA (development checkpoint)
- Dev.4B.3 run 53174073134 verified success: 147/147 tests, 33.17s Full HD, graphics 413.85s (previous 955.39s).
- Shared production scene-clip/scheduler, sampled child process RSS, explicit worker input and guarded auto recommendation. Local 48-frame Full HD matched test: 29.24s serial vs 24.32s dual, all decoded pixels identical.
- Speech-only WAV and independent VAD-free ASR for bounded flagged lines; keep original global metrics and actual voice/quality. Cold 2/4 thread Chatterbox experiment pending CI; no automatic voice change. Exact story speech cache identity preserved.
- 4 Node and 2 QA tests added, old paths preserved. CI proof pending; no main change. See docs/V2-DEV4B4-CPU-QA.md.

### Dev.4B.4 CI fix
- Run 53218005253: all 151 Node tests, 44 focused tests and 8 legacy Python tests passed; two new QA tests failed before rendering because setup-python lacked NumPy. Install the existing Mithi runtime's compatible NumPy range in the early QA setup; no voice/model/render changes. The new run must verify actual render, worker selection and WhisperX.

## V2.0.0-dev.4c.1 — cinematic director (development checkpoint)
- Verified Dev.4B.4 run 53236827227 and actual 33.1667s Full HD/24fps artifact; 310.183s graphics, 5/5 cached voice takes, guarded dual worker proof and no clipping. Keep voice calibration unchanged; Hindi QA needs listening review.
- Opt-in registry v9 riverside cinematic director: actor-based framing, wide/follow/dialogue/reaction/reveal shot resolution, timed active speaker focus and line-end shrine reveal. Manual camera unchanged. New proof retains original voice, visuals and actor assets.
- Six tests, local four-second 540×960/12fps software rendering A/B: initial 16.263s manual vs 16.435s directed. Local full suite 156/157 (missing old Kokoro model checksum fixture); Full HD narrated workflow and 3–5 minute runtime acceptance pending. See docs/V2-DEV4C1-DIRECTOR.md. No mandatory dependencies or main-branch change.

## V2.0.0-dev.4c.2 — reusable original creature and timed expression cues (development checkpoint)
- Dev.4C.1 CI 53240139330 verified 157/157 tests, actual 33.17s 1080×1920/24fps, 310.563s graphics, 5/5 raw speech cache hits, no clipping; Hindi listening review remains.
- Registry v10: original Blender guardian GLB, 18-joint contact rig, 5 character-specific clips, 6 facial morphs and reproducible integrity/provenance. Existing family models, animation contract and scenes retained.
- Opt-in line-timed expressions and loom/idle blend preserve Hindi viseme priority; real foot-contact gait and speaker tracking, larger actor bounds with riverside-specific clear camera corridor. New proof scene reuses previous dialogue, then adds guardian walk and warning.
- Six new local tests; 163/163 full suite with actual legacy fixtures, local matched software rendering and revised visual proof. Full HD and narrated GitHub verification pending. No paid API, GPU requirement or main change. See docs/V2-DEV4C2-CREATURE.md.

## V2.0.0-dev.4c.3 — facial close-ups and registered scene continuity (development checkpoint)
- Dev.4C.2 run 53243782928 verified 163/163 tests, 22.625s Full HD/24fps, 331.167s graphics, zero full-scale audio samples and four independent QA flags. Three-actor throughput still needs production-scale optimization.
- Registry v11 adds opt-in riverside head-joint close-up director with actual line-start speaker/reaction cuts and pause holds. Original camera preset and existing models unchanged.
- Authored consecutive same-set continuity: inherited/verified stable actor model, previous exit position/facing, seed, lighting, and explicit cast entrances/exits. Normalized plan and final QA evidence included, invalid inputs fail closed. Exact prior speech signature and cast retained in new story fixture.
- Six new tests, required-model 169/169 full suite and 62/62 focused locally; actual matched group/close-up software proof and Full HD narrated CI gate. See docs/V2-DEV4C3-CLOSEUP-CONTINUITY.md. No paid API/GPU requirement or main branch change. Dev.5 follows successful CI verification.

## V2 Dev.5A — optional native HyperFrames chapter graphics

- Pin HyperFrames 0.10.87 in isolated optional package, output native transparent timed Hindi graphics and separate composited MP4 with original AAC stream unchanged.
- Add validated authored editorial metadata, exact scene frame scheduling, registry preset and optional workflow input. Existing 3D/speech paths unchanged; explicit original-file fallback.
- Local 174 Node tests and actual 22.625s Full HD narrated-source editorial proof passed; 29.33s measured editorial overhead, prior close-up CPU budget remains unmet. See docs/V2-DEV5A-HYPERFRAMES.md. GitHub proof pending.

## V2.0.0-dev.5B — Cinematic transitions and audio direction
- Opt-in speech-safe incoming-scene dip/cut, actual timeline scheduling and transition-only FFmpeg path; retain native optional HyperFrames title and exact editorial audio/frame checks.
- Rule-based scene ambience/Foley, suspense gaps, headroom-controlled speech ducking, actual EBU R128 secondary line refinement and encoded true-peak/PCM validation. Explicit authored overrides, voice cache, speech clock and legacy behavior preserved.
- Registry v13, actual prior Full HD Raktvan source remix/re-edit and automated regression tests; new integrated CI proof pending. No music bus or external music.
- Dev.5D full original Raktvan Episode 1 baseline/upgraded delivery and user approval required before Dev.6; 60–90 minute full-episode CPU goal remains unverified.

## V2.0.0-dev.5c (2027-01-02, development candidate)
- Explicit 2.5D depth-plate mode with live rigged cast, 1:1 output for all unified routes, and fail-fast validation of workflow choices. Existing 3D/2D/hybrid frames unchanged. See [Dev.5C evidence](docs/V2-DEV5C-LAYERED-SQUARE.md).

## V2.0.0-dev.5d (2027-01-02, development candidate)
- Opt-in CPU 3D optimization at unchanged render settings, measured worker selection on suitable hosts, validated finished-scene cache/warm proof, full upgraded Episode 1 and automatic exact-voice before/after comparison. Original episode retained. See [Dev.5D evidence](docs/V2-DEV5D-PRODUCTION.md).
