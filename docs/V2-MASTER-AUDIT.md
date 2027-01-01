# Unified AI Film Studio V2 — technical audit and cumulative roadmap
Audit snapshot: 2027-01-01. Base: `feature/whisperx-hindi-qa` at `c8d2e6afde3dc9871bede8f3983f1c7bb3f9752c`. Development only: `feature/unified-ai-film-studio-v2`. This is an incremental candidate, not a release or replacement of V1.4.2.

## Branch evidence and decisions

| Branch | HEAD (short) | Relative to base | Decision |
|---|---|---|---|
| main | 97e12d5 | 32 commits behind | Do not modify |
| feature/v1.4.1-unified-engine | eb08583 | 33 behind | Legacy included; preserve |
| feature/v1.4.2-historical-documentary | a465a5d | 23 behind | Historical features included; preserve |
| feature/stylized-3d-cinematic-engine | e848d9a | 2 behind | Already ancestor; no redundant merge |
| feature/whisperx-hindi-qa | c8d2e6a | Base | Preserve QA functionality |
| feature/chatterbox-hindi-integration | f0b8875 | 1 ahead / 4 behind common ancestor | Hindi runtime and identical dialogue-level module already present; restore 2D story only |
| render/raktvan-ep01-balanced-dialogue | 52166d1 | 2 ahead / 4 behind | Same improved 2D story; branch-specific render triggers not merged wholesale |
| render/raktvan-ep01-cinematic-nosubs-20270101 | 4a25a0b | 1 ahead / 4 behind | Render-only workflow; no additional stable engine changes |
| test/voice-comparison-20270101 | 6460dd7 | 1 ahead / 23 behind | Standalone voice experiment workflow; not merge into V2 |

Actual successful historical runs: [balanced 2D](https://github.com/punitsinghthakur/unified-ai-documentary-engine/actions/runs/53128712093), [native 3D full](https://github.com/punitsinghthakur/unified-ai-documentary-engine/actions/runs/53129314260), [Chatterbox Hindi](https://github.com/punitsinghthakur/unified-ai-documentary-engine/actions/runs/53128685552), [WhisperX](https://github.com/punitsinghthakur/unified-ai-documentary-engine/actions/runs/53132908105). These are pre-V2 baselines, not V2 test results.

### Inventory / architecture audit

Two rendering routes are deliberately retained: legacy Remotion+React/TypeScript (`scripts/render.mjs`, `src/root.tsx`, scenes in `stories/`), and unified browser/Canvas/Three.js (`unified/render.mjs`, `unified/frame.js`, scenes in `inbox/`). Both use FFmpeg. The unified path uses 24 kHz signed 16-bit PCM, per-line voice selection, real measured clip durations, scene frame counts, cue synchronization, cache and final H.264/AAC + MP4 verification. It uses Node 24, Three 0.160.1, Remotion 4.0.242, Playwright 1.56.1 and esbuild 0.25.12. Do not upgrade all of these together. Python 3.12 existing CPU voice runtime; Chatterbox isolated 3.11 and pinned Hindi Space code. WhisperX 3.8.6 + Silero 6.3 on separate CPU environment (no diarization). The existing Chatterbox model card declares MIT, but the exact weight revision and all companion checkpoints still need pinning. Its style presets share one underlying voice; they are not distinct characters. Retain Mithi variants for character voices, never infer identity by voice cloning.

Input format: meta, config and scenes; `speech` with speaker/text/voice, story voice map, strictly validated global/per-scene animation mode, environment, camera, lighting, action and optional cues, background asset requests. Historical archive imagery requires manifest/provenance and hash approval; the 2D horror plates and procedural sets are intentional. `stylized_3d` has strict fiction-only 3D scenes with set/camera/cast IDs, X/Z positions, facing, action, destination, tail, ambience/effects. It is real geometry but primitive shapes with timed joint rotations, not high-end animation or anatomical deformation. Existing mouth motion is envelope-based. V2 extends cast with optional registry model key; incompatible model/actor/action fails closed. Old scenes use the same procedural code. 2D restored story is 10 shots; full native 3D source remains 12 shots. Both are regression baselines.
  
Asset registry V1 already has consistent characters, 5 sets, props, animation/camera, ambience and Foley IDs. V2 registry adds a generated model entry with asset identity, source, format, clip map, license and per-build checksum manifest. The generated file is cached under ignored out/assets; actual GLB bytes, provenance and animations are checked before render. Existing history and horror images stay untouched. Later extend categories to detailed creatures, structures, props, textures, materials, voice profiles and reusable animation clips. The current scene planner is rule/JSON-based, not a general autonomous story author. New asset requests require review: never silently insert unlicensed content.

Workflow inventory: legacy `render.yml`; `unified.yml` CPU studio and regressions; `chatterbox-hindi.yml` isolated voice tests; `whisperx-audit.yml` finished-artifact QA; `historical-approval.yml`, `historical-art.yml`, `background-drafts.yml` provenance/approval. New `studio-v2.yml` runs on the named development branch only; separate WhisperX job reads its artifact. Legacy push on V2 is excluded to avoid duplicate multi-hour renders; other branches remain unchanged. Manual dispatch of a newly added workflow requires it to be present on default branch, so until review the V2 proof runs by push.

## 13-tool compatibility matrix
Latest default-branch README, license/metadata and representative entry point or package manifest reviewed at the listed commits on Jan 1, 2027. These are upstream development snapshots, not recommendations to install HEAD. Blender MCP and official Blender are listed together (14 repositories, 13 tool categories). Model license is distinct from code license. Hardware ranges are upstream instructions or practical estimates, not benchmarks on the user's PC.

| Tool / upstream / inspected revision | License evidence | CPU/GPU and overlap | Integration decision |
|---|---|---|---|
| [Wan2.2](https://github.com/Wan-Video/Wan2.2/tree/1ea34ff48f87168174e12956e200b1d908b1c5ff) | Code and published model family Apache-2.0; verify selected checkpoint | Official commands describe 24 GB VRAM for 5B and 80 GB for larger variants; not practical standard CPU | Phase 7 optional isolated GPU T2V/I2V shots only; no mandatory GPU or paid service |
| [HyperFrames](https://github.com/heygen-com/hyperframes/tree/ef0547fe2781e0638bcbc7d31df343ffc00ed5cf) | Apache-2.0 | CLI 0.10.85 snapshot; Node 22.19+, FFmpeg, browser; CPU HTML graphics possible; overlaps Remotion | Phase 5 isolated HTML composition proof, render short clips to standard MP4, no cloud signup |
| [Manim Community](https://github.com/ManimCommunity/manim/tree/63d399eefc55327854b8d1a487716973614ec121) | MIT / MIT Community | Python >=3.11, Cairo and FFmpeg; LaTeX only where needed; CPU viable | Phase 6 timeline/map/graph MP4 overlay; not a general character-animation engine |
| [Blender MCP](https://github.com/ahujasid/mcp-for-blender/tree/b4b723bbe1f26c3c24ac14802c31eabddc50b0d9) / [Blender](https://github.com/blender/blender/tree/c35d17966fd05539ba55575f70ab0ab8902bbff1) | MCP GPL-3.0-or-later with separate MIT components; Blender GPL, exported original art not automatically GPL | MCP needs addon/client, interactive authoring; Blender CLI runs headless CPU, Cycles CPU expensive, Eevee needs suitable graphics runtime. Tested local Blender 4.3.2; Blender 4.0 docs support NLA_TRACKS export | Phase 2 POC implemented using direct bpy/CLI, no MCP server required for CI. Keep MCP as optional authoring aid. Full Blender scene renderer later |
| [Three.js](https://github.com/mrdoob/three.js/tree/6006eb97abfe460881948f421f78b2bb7b7c84e7) | MIT | Current upstream dev 0.188.0 vs pinned 0.160.1. CPU SwiftShader supported by browser; full portrait is expensive | Already integrated. V2 GLTFLoader/SkeletonUtils/AnimationMixer with pinned version; do not mass-upgrade |
| [ComfyUI](https://github.com/Comfy-Org/ComfyUI/tree/0aa03ca6f28b8002ead556df2a00683e9ee023c3) | GPL-3.0; weights and custom nodes have independent terms | CPU possible but slow, upstream optimized GPU/offload; light models may run on limited VRAM | Phase 7 opt-in offline/Python worker, approved pinned workflow and checkpoint, no remote API nodes; retain OpenVINO CPU backgrounds |
| [FFmpeg](https://github.com/FFmpeg/FFmpeg/tree/98908e3a4ec2c10e885a0c3332bf6b1d86533ef8) | LGPL-2.1+ by default; GPL components including builds with x264; no nonfree builds distributed | CPU; existing stable encoding, concat, resample, audio mix/probe | Core; keep installed executable. Improve QA and configurable gains rather than rewrite |
| [MoviePy](https://github.com/Zulko/moviepy/tree/211e4b15f6ce4f34a6a9efbfff40590e43a68f77) | MIT | Python >=3.9, FFmpeg/ImageIO, extra ndarray overhead | Do not add now. FFmpeg existing replacement; use only for a future Python-only need |
| [LosslessCut](https://github.com/mifi/lossless-cut/tree/9a66f96f729d1389999758660c51b8392e8ddbd2) | GPL-2.0 | Desktop GUI on Electron/FFmpeg; stream-copy keyframe constraints | Optional manual review/trimming. For automation use FFmpeg -c copy with keyframe caveat |
| [WhisperX](https://github.com/m-bain/whisperX/tree/46a4714dd56f39ff83c037dd63680abfcd287178) | BSD-2-Clause; verify Whisper, Silero VAD, and Hindi alignment model terms separately | Python 3.10–3.13 snapshot; current pinned 3.8.6 CPU int8; GPU optional | Phase 1 already integrated; extend line-level possible missing/extra/substitution tokens and timestamp coverage; QA only, no automatic truth/pronunciation guarantee |
| [Fish Speech](https://github.com/fishaudio/fish-speech/tree/0f8a12e8a651062fdee9c33a894bdccd3a8513f1) | Oct 2026 Fish Audio Community License; commercial use conditional (aggregate revenue under US$500k, no hosted service); S2-Pro research-specific weight license | PyTorch 2.8, GPU preferred; multilingual expressive quality and Hindi need benchmark | Defer; no integration until exact checkpoint/Hindi/terms approved. Not unconditional open commercial use |
| [Chatterbox](https://github.com/resemble-ai/chatterbox/tree/cc812d31d4a9b05452a1b906b086f5417a4cbd4a) / [Hindi model](https://huggingface.co/ResembleAI/Chatterbox-Multilingual-hi) / [Hindi Space](https://huggingface.co/spaces/ResembleAI/Chatterbox-Multilingual-TTS-hi) | MIT repo + Hindi model card; preserve watermarks and audit companion weights | Existing CPU isolated Hindi implementation; Hindi T3 alone ~2.14 GB; new English Nano/Turbo not Hindi replacement | Preserve 449843a Space adapter. V2 narrator override keeps authored character voices; explicit original selection supported |
| [AudioCraft](https://github.com/facebookresearch/audiocraft/tree/896ec7c47f5e5d1e5aa1e4b260c4405328bf009d) | MIT code, CC-BY-NC 4.0 weights | Python 3.9/PyTorch 2.1; GPU preferred for generative audio | Do not activate weights for monetized output without permission. Keep original procedural Foley and approved original SFX |

Official references: [Blender headless CLI](https://docs.blender.org/manual/en/latest/advanced/command_line/render.html), [Blender 4.0 GLTF exporter](https://docs.blender.org/api/4.0/bpy.ops.export_scene.html), [Blender glTF animation](https://docs.blender.org/manual/en/4.0/addons/import_export/scene_gltf2.html), [manual workflow dispatch](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow). Instagram post/reel inaccessible to automated content review here; no content copied. Visual goal is original cinematic staging, expressive poses, coherent lighting, continuity and true moving 3D geometry.

## V2 incremental roadmap and release gates
| Phase | Status | Required next gate |
|---|---|---|
| 1 stability / audio QA | Implemented candidate | Github full tests + same-render Hindi WER/CER/time review; human listening |
| 2 Blender reusable asset | POC implemented, local GLB exported, local animation diagnostic | Replicate on GitHub; build detailed skins/wardrobe, creature and sets; scalable registry, author approval, metadata |
| 3 Three GLB/rig/animation | Arjun POC implemented; loaded real skin and clips in Node | Actual browser preview/full/procedural comparison; expand Gauri/Kishan/creature, IK, blend transitions, gait, sitting, walking/running and gestures; phoneme lip sync |
| 4 cinematic lighting/camera/creature | Existing lighting/fog/shadows/camera and procedural silhouette kept | New hero assets, shot/lighting presets, believable animation, multi-camera staging and contact sheets |
| 5 HyperFrames | Planned | Pin release, CPU HTML shot, no remote service; compare with Remotion |
| 6 Manim | Planned | CPU factual timeline/chart/map shot with cited sources and clear labels |
| 7 ComfyUI/Wan | Deferred opt-in GPU | Independent asset workflow, license and cost review, no paid provider without permission |
| 8 complete production automation | Planned | Full-length 2D/3D Raktvan re-renders, asset reuse report, peak/QA thresholds/human review, CI cache benchmarking; review before merge |

No paid services/API or mandatory GPU were added. The V2 candidate is not release-ready. Keep `main` unchanged until all chosen gates pass and human review is recorded.

## Cumulative roadmap extension — 2027-01-01 (Dev.4–Dev.8)

The additional cinematic graphics, AI director, audio direction, asset-library and workflow configuration requirements are incorporated in [V2-ROADMAP-EXTENSION.md](V2-ROADMAP-EXTENSION.md). It is an additive planning checkpoint, not replacement of the original technical audit, repository compatibility matrix or completed work. The extension contains the evidence-qualified Dev.1–Dev.3 baseline, per-requirement classification/IDs, expanded dependencies and acceptance gates, CPU budget and license rules, and the required Dev.8 evidence/benchmark matrix. Dev.1 and Dev.2 short CPU workflows succeeded; Dev.3 is the active candidate with its own actual local evidence and ongoing workflow at inspection. Full-episode V2 verification and Hindi listening review remain open.

| Remaining version | Additions to existing phase, not a reset |
|---|---|
| Dev.4 | PBR maps, terrain/water/weather/atmosphere approximations, graphic profiles, director tracking/lighting/reveals, creature/rig continuity, versioned asset resolver; benchmark from day one. |
| Dev.5 | HyperFrames CPU editorial POC, 2.5D/square, compatible transitions, audio direction/leveling/ducking, voice controls. |
| Dev.6 | Manim CPU documentary sequences, cross-renderer ratio/timing and provenance verification. |
| Dev.7 | Opt-in ComfyUI/Wan workers, licensed weights, cache/reuse and fallback; GPU only when suitable/authorized. |
| Dev.8 | Full episode renders, aligned Hindi/audio QA, gated motion-blur experiment, complete matrix, workflow evidence, measured performance and optimization. |

No new functionality is claimed by this documentation-only checkpoint. Do not interrupt, wait on, or duplicate the active render. Resume implementation after Dev.3 verification; preserve CPU default, existing assets and stories, backward compatibility, and main branch. Heavy physically accurate effects remain optional/post-Dev.8 if CPU budgets fail.
