# V2 development candidate: use and verification

V2 preserves the legacy Remotion route, existing unified route and their schemas. It adds an opt-in Blender-generated, armature-bound stylized Arjun model with a 28-mesh character, an 11-joint skeleton, Idle/Walk/Warn glTF clips and SpeechOpen morph target. The skin uses rigid weights per articulated body piece; this is not smooth anatomical deformation, advanced facial rig or production-level visual quality. GLTFLoader imports the binary, SkeletonUtils clones its skeleton, AnimationMixer samples by actual render time, and the existing audio envelope drives the mouth morph while the character is speaking. It uses the old scene, camera, lighting and shadow engine. Other actors retain procedural meshes.

## CPU proof
```bash
blender -b -t 2 -P tools/blender/build_character.py -- --out out/assets
node --test tests/studio-v2.test.mjs
# after setup per CHATTERBOX.md and GUIDE.md, with a real local Chrome binary:
VOICE_OVERRIDE=chatterbox:documentary STUDIO_OUTPUT_SUFFIX=-preview node unified/render.mjs inbox/raktvan-v2-poc.json preview 9:16
VOICE_OVERRIDE=chatterbox:documentary STUDIO_OUTPUT_SUFFIX=-full node unified/render.mjs inbox/raktvan-v2-poc.json full 9:16
STUDIO_ASSET_BACKEND=procedural VOICE_OVERRIDE=chatterbox:documentary STUDIO_OUTPUT_SUFFIX=-procedural-preview node unified/render.mjs inbox/raktvan-v2-poc.json preview 9:16
```
The generated model must exist and match its manifest (and contain skin, registered animations and morph). The source-controlled generator and registry define provenance. No untrusted glTF URL, external buffer, textures or arbitrary filename. Workflow caches the generated model by source and registry hash. Story selects `"model": "arjun-blender-v1"` on the Arjun cast actor only for idle/walk/warn. Omit it for the original look. The POC is two short Raktvan-derived scenes; existing full 3D and improved balanced 2D scripts are still available.

V2 workflow push produces preview, full and same-story procedural-view preview at 540x960/12 and 1080x1920/24 (for portrait). It uses Chatterbox Hindi natural narrator and authored secondary voices, floating untoldstory1657 watermark, subtitles off. A separate job audits final sound via WhisperX. A new branch-only workflow does not support manual dispatch until workflow is present on default branch. No default-branch change was made. Legacy routes still support originally defined rendering.

Options via environment / corresponding V2 workflow fields: `STUDIO_MODE=original|2d|3d|hybrid` (validates, never falsely converts scenes); `STUDIO_RENDERER=auto|threejs|canvas`, `STUDIO_RESOLUTION=preset|540x960|720x1280|1080x1920` for portrait or landscape 640x360/1280x720/1920x1080; `STUDIO_FPS=12|24|30`; `STUDIO_SUBTITLES=original|on|off`; `STUDIO_DIALOGUE_GAIN` and `STUDIO_SFX_GAIN` 0.5–1.5 (dialogue) and 0–1.5 (Foley), default 1; `VOICE_OVERRIDE=original|chatterbox:documentary|chatterbox:neutral|chatterbox:suspense`; `WATERMARK_MODE`, `WATERMARK_NAME`. Character voices are selected by story voice map or speech line as before. Blender is an asset generator here (not the main full renderer); Remotion is existing separate route; HyperFrames/Manim not yet integrated.

QA: Existing MP4 full decode, dimensions, audio/video duration and checksum are retained. V2 records per-output PCM peak dBFS, count of full-scale samples needing review and generated model provenance. WhisperX aligns real output and records WER/CER, line-level possible missing words, possible extra/substituted words and timed-word coverage. These are ASR hypotheses; Hindi spellings/number variants/noisy effects may cause disagreement, not evidence that a pronunciation is objectively wrong. No exact phoneme lip-sync yet.

Local evidence: Blender 4.3.2 successfully exported GLB with 11 joints, 3 named clips and morph target; separate 25-frame 360x640/12 fps silent Workbench walk clip rendered and encoded via FFmpeg. Node test verifies true SkinnedMesh, bone quaternion change across frames, speaking morph and quiet morph reset. Local Chromium installation lacked its binary and local Chatterbox PyTorch runtime was unavailable; full video verification must use the GitHub runner. Do not count the silent diagnostic clip as an episode or narration test.
