# Dev.5D — CPU performance and full Episode 1

Development checkpoint on Dev.5C (`ea64828`). No GPU, paid API or new dependency. Dev.6 waits for the owner's approval of the full comparison.

## Implementation

- **Less hidden work, opt-in unchanged settings**: opaque meshes draw near-to-far and shadow lookups are skipped on surfaces facing away from the light. Geometry, lights, antialiasing, resolution and FPS are unchanged. Only applies when the story opts in via artRevision v5d (in true 3D or 2.5D); legacy stories retain the prior draw/shader path until visual review. Minor silhouette pixel differences are possible.
- **Measured worker selection** for the full candidate: hosts with 4+ CPUs and 12+ GiB get a short, same-resolution three-scene serial/dual worker trial. Two workers only if the existing decoded-frame, RAM and ≥10% throughput gate passes; otherwise single-worker. Existing prior story decisions, explicit 1/2 and serial retry are kept.
- **Finished-scene cache** across workflow runs, saved even when a later step fails. Keys cover exact scene input and renderer bundle, scoped to Chrome and FFmpeg version. Cache hits must match stream dimensions, FPS and frame count; invalid entries are re-rendered. The default push verifies a warm full-episode rerender with zero graphics frames newly rendered. Cache is pruned to scenes used by the run.
- **Full Episode 1**: `inbox/raktvan-ep01-v5d-full.json`. Script, voices, scene order, marks, actions, sounds and tails equal `inbox/raktvan-ep01-3d.json`, which is untouched. Adds Blender V3 family, village kit, line-timed expressions, chapter title, speech-safe transitions and directed Foley. `artRevision: "v5d"` opts in to a room ceiling and a corrected hairline for the procedural worker (the original hair cap covers the eye line).
- **`episode-comparison` job**: renders the original episode on pinned engine `6a4de51` with the same SHA-256-verified synthesized voice files (no fallback synthesis); requires matching script, voice cache keys, cast, line/scene/frame timing and media dimensions plus raw and editorial SHA-256. Uploads both complete MP4s, frame-synchronous side-by-side MP4, contact sheet, QA, warm-cache/production-time JSON and comparison metrics. The acceptance job is limited to full 1080×1920/24fps with editorial enabled, as the baseline does not support square. Artifact: `episode-01-before-after`.
- Push now defaults to this episode, full quality, 9:16. The job summary reports end-to-end render-job minutes.

## Supplied patch author’s local evidence (2027-01-02; not independently reproduced)

Two-CPU machine, Chromium SwiftShader, 1080×1920 at 24 fps, one worker, one run each, 12 scenes, 2,953 frames, 123.04 s. **Placeholder tones replaced the real voices**, so length is approximate and nothing here judges narration.

| | Original, `6a4de51` | V5D |
|---|---:|---:|
| Graphics wall | 1148.3 s | 1043.4 s |
| ms/frame | 388.9 | 353.3 |
| Dual worker | not tested | not tested |

- Ten of twelve scenes are faster (7–41%). The two village scenes are slower (248→358, 294→359 ms/frame) because the new kit adds textures, geometry and lamps.
- Same-story effect of draw order plus shadow skip: about 7–32% in four profiled scenes.
- Pixel check of 14 existing scenes, four frames each at 540×960: at most 24 of 2,073,600 sampled pixels per scene changed, at silhouette edges. Not bit-identical.
- Editorial pass 67.4 s: title and four transitions, all outside speech.

## Open gates

Real Hindi voices, GitHub timing and measured dual-worker decision, WhisperX, 3–5 minute production inside 60–90 minutes, human listening, and the owner's approval of the before/after video. The original episode has 12 scenes and 13 spoken lines; final duration follows the actual voices, not a forced three-minute target.

## Integration review
- All eight existing touched files match exact Dev.5C Git blob IDs; the original episode remains untouched. Dev.5C GitHub run 53258061242 succeeded, 186/186 Node tests; square 1080×1080 Full HD 22.625s, 543 frames, 202.195s graphics, 204.932s render wall. Short 3-scene square A/B throughput 1.37×, camera composition differs.
- This review independently tested the supplied patch, exact 12-scene/13-line migration, opt-in budget and original worker rules, and a real FFmpeg fixture comparison including frame count, file integrity and contact sheet. Local full WebGL and real speech renders are not claimed. The actual narrated episode, warm-cache and baseline/after deliverables are pending CI. Separate baseline and upgraded job times are not the time for one production render; production clock includes setup, tests, worker trial and warm verification; WhisperX and artifact/comparison job overhead are separate.
- Dev.6 remains blocked until the owner sees and approves the full before/after video.

## Audio headroom fix (confirmed real-run failure)
GitHub run 53264868798 finished all 12 scenes (2,888 frames, 120.333 s; actual graphics 1,269.758 s, renderer wall 1,668.207 s, two workers). Measured worker trial 1.836× speedup with identical decoded frames. The run failed **after** successful video decode because AAC true peak was +1.38 dBTP (PCM peak −0.009 dBFS, zero full-scale samples); voice synthesis and graphics were not the problem. Serial retry reused all 2,888 frames but hit the same audio QA error. Comparison and WhisperX were skipped. This is a 2-minute episode, not the 3–5-minute production gate.

The supplied fix test-encodes the full directed mix before graphics, measures EBU R128, and if a sample reaches full scale or AAC exceeds −0.3 dBTP, applies one constant gain to the entire mix and matching speech stem. It remeasures up to four times; missing/unsafe measurements fail before expensive graphics, and final encoded QA remains in place. No limiter, retiming or relative level change; safe audio is unchanged. A completed raw-speech cache can now also be saved on a failed episode render (never save partial voices).

Independent regression on the actual failed-run artifact 18453661028: reconstructed exact mixed PCM using the stored speech stem and scene Foley plan; pre-encode reproduction matches original −17.54 LUFS/+1.38 dBTP. Constant −2.38 dB gain produces −19.91 LUFS/−0.97 dBTP, identical 2,888,000 audio samples, original frame clock and matching stem length. Repaired existing footage via video stream copy, not a new 3D render. Automated CI rerender, matching baseline and WhisperX remain pending. Dev.6 approval gate remains.
