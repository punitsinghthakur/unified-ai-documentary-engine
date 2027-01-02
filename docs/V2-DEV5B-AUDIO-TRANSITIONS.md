# Dev.5B — Cinematic transitions and audio direction

Development checkpoint on `feature/unified-ai-film-studio-v2`. All new story controls are opt-in. Existing stories retain their prior render/audio behavior; no GPU, paid API or new mandatory dependency.

## Implementation

- `editorialTransition` on incoming scenes: auto, cut or dip. Auto selects a bounded luminance dip for location/light/set/reveal changes; continuity prefers a cut. The planner uses actual scene frame boundaries and measured dialogue timing, leaves a complete guard frame, and falls back to a cut when there is insufficient speech-free space. It does not remove frames, overlap scenes, shift dialogue or implement an overlapping cross-dissolve. A dip briefly darkens the existing baked-in watermark as well.
- `audioDirection` for stylized 3D: existing licensed/original procedural ambience and Foley selected by scene/environment/action; explicitly authored ambience and effects (including an empty array) take precedence. Short speech-free suspense windows attenuate automatic ambience, not dialogue. Speech ducking and bounded PCM headroom prevent effects from overwhelming the dry stem.
- Existing legacy RMS normalization remains the first pass. FFmpeg EBU R128 measures actual line PCM; secondary lines receive at most ±3 dB adjustment toward narrator median, further bounded by true-peak headroom. Narrator bytes, speech timing, voice provider, speed and cache identity are preserved. Very short, silent or unreliable measurements use legacy behavior. Encoded loudness, true peak, PCM clipping and timing are reported; directed clipping or missing measurement fails QA.
- Native HyperFrames chapter cards from Dev.5A remain optional. Transitions use FFmpeg in the same editorial pass; no HyperFrames installation for transition-only stories. Exact source audio packet/decoded checks and frame count remain enforced. Registry v13 records the new reusable presets.
- No music is added. A separately licensed music bus, music-specific ducking and human listening/WhisperX review remain outstanding. This checkpoint is not a generic visual or music generation system.

## Local actual proof

Used the already rendered Dev.4C.3 Full HD Raktvan proof and its actual Chatterbox/Mithi speech stem, not synthetic narration. Same three scenes, actors, text and timings as Dev.5A. Reused 3D source instead of rerendering; current workflow will test the integrated rendering path.

| Measurement | Result |
|---|---|
| Source/output | 1080×1920, 24 fps, 543 frames, 22.625 s |
| Actual audio remix wall | 5.161 s |
| Previous / directed encoded integrated loudness | −18.33 / −18.36 LUFS |
| Previous / directed true peak | −1.27 / −1.27 dBTP |
| Directed PCM clipping | 0 of 543000 samples; peak −1.1765 dBFS |
| Secondary line LUFS before | −18.52, −18.06, −17.94 |
| Secondary line LUFS after | −18.25, −18.26, −18.26; narrator reference −18.26 |
| Narrator PCM | Unchanged; all line boundaries preserved |
| Selected unmasked suspense gaps | Approximately 13–22 dB quieter; authored rustle retained |
| Transition | 14-frame dip at frames 234–248 around boundary 246; continuity cut at 381 |
| Editorial wall | 32.101 s; native 72-frame title included |
| Editorial output | 543 frames, unchanged remixed AAC packets and decoded audio, 22.625 s; verified decode |

The old voice balance was already close; measured improvement is incremental rather than a large change. The proof validates a real edit of existing footage, not another full 3D production render. Local Node tests: 180/180 including six new focused checks (real FFmpeg audio/visual transition regression); typecheck, 8 Python general tests, 5 QA tests, and workflow YAML/bash/eight story selection scenarios passed. Integrated GitHub run is separately verified when complete.

## Production gate

Dev.5C: 2.5D/square and validated controls. Dev.5D: CPU performance, voice/asset caches, comparable graphics quality, and full original Raktvan Episode 1 before/after approval gate (see roadmap). A 3–5 minute production video in 60–90 minutes is a target, not demonstrated by the short proof. Dev.6 must wait for the user's review of that full comparison.
