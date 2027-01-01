# V2.0.0-dev.3 — tested contact and Hindi mouth-shape candidate

## Scope
Use opt-in `stylized.motionProfile: "contact-v3"` with a registered `*-blender-v3` family GLB. V1, V2 and procedural actors remain available and their story files are untouched. The 18-joint rig contract and 10 clips remain; V3 adds a real fifth face morph SpeechRound (in addition to open, spread, blink, concern). `build_cast.py --revision 2` remains the default; use `--revision 3` for V3. No new production dependency. Original character profile and license provenance preserved.

```sh
blender -b -t 2 --python-exit-code 1 -P tools/blender/build_cast.py -- --out out/assets --revision 3
STUDIO_REQUIRE_MODEL=1 node --test tests/contact-rig.test.mjs
python -m unittest discover -s tests -p test_family_visemes.py
VOICE_OVERRIDE=chatterbox:documentary STUDIO_OUTPUT_SUFFIX=-preview node unified/render.mjs inbox/raktvan-v2-dev3-poc.json preview 9:16
```

The workflow continues to build V1/V2 as well. On Ubuntu use the existing system NumPy environment scoped to Blender. The short 2-scene story preserves the Dev.2 speech text, voices and cameras. It adds a line-specific comfort gesture to Gauri while her other arm warns. The 12-scene authored variant `inbox/raktvan-ep01-3d-dev3.json` is validated separately, not automatically full-rendered on every push.

## Motion mechanics
- Contact targets are world-space anchors for each alternating support foot; the swing ankle interpolates to the next anchor and lifts. Step count derives from travel distance and character scale. Final stance uses two alternating pivot placements per half-turn, not rotating planted sandals with the body.
- Explicit 2-bone analytic IK rotates the Thigh/Shin/Foot skeleton; maintains segment length, clamps unreachable goals rather than stretching, keeps ankle height and foot world orientation. Pelvis lowers during gait. It is designed for flat scene ground, not arbitrary stairs/rocks or a physics collision solver.
- Frame sampling is stateless. Post-mixer edits are restored before seeking. Tests check actual skinned ankle target accuracy, planted positions and repeated/out-of-order frame poses.
- `focus` selects an in-scene actor for gaze; speech-aware gaze and small listener/speaker nods stay bounded. `interactions: [{"type":"comfort","actor":"gauri","target":"kishan","line":0,"hand":"left"}]` drives a gentle reach to the closest shoulder on the target during the selected line. Two actors must be registered V3 models and the cue is schema-validated. Reach is blended, limited to actual limb length; no general contact collision system or hand/finger grasping.

## Mouth shapes and QA
The existing offline Hindi `lipsync.py` phonetic shapes are applied to the actual spoken-text substitutions and measured pre-Foley speech envelope. Each frame has opening and signed width; the V3 model has separate spread and round targets, and only the active speaker receives them. Silence and bilabial closure are supported. This is heuristic timing, not exact phoneme alignment; ASR flagging remains separate. Prior Dev.2 WhisperX WER was 45% and CER 14.7%. A successful QA *job* is not a pronunciation acceptance gate. See [Dev.2 render artifacts](https://github.com/punitsinghthakur/unified-ai-documentary-engine/actions/runs/53138555205/artifacts/18400389532) and [Dev.2 ASR report](https://github.com/punitsinghthakur/unified-ai-documentary-engine/actions/runs/53138555205/artifacts/18400289512).

## Local vs CI
Tests sample actual loaded Three.js GLB skeletons; the contact metric tests ankle joint position against the flat-floor target, not a screen-space visual quality score. Local comparison may reuse the prior Dev.2 rendered audio/timing to isolate animation; the GitHub runner synthesizes its own audio as before, then compares cached shared utterances and audits final output. V3 default CI now renders short proof preview, full resolution and a Dev.2 preview. No waiting on GitHub rendering is required after push; check later. Full-length episode and human visual/pronunciation review remain pending. Not photoreal animation, no terrain-aware foot collision, mocap or exact lip alignment.

## Local development evidence
- Blender 4.3.2 exported all three V3 GLBs with 18 joints, 10 clips and five face morphs; 16 focused V1/V2/V3 Node checks passed. Contact proof sampled 121 frames, max ankle-target error about 0.00000103 m. All reach targets in the short proof were within solver range. This is numerical joint evidence, not an image-quality or general collision guarantee.
- 8 Python regression tests (including 2 new Hindi shape tests), 3 WhisperX unit tests, TypeScript and 8 workflow-selection scenarios passed.
- Full Node suite: 122/123 passed locally; the pre-existing Kokoro bundled-model hash check could not run because the prior scratch model fixture was unavailable and pinned legacy Git fetch failed certificate validation. No hash check was bypassed and no voice model was replaced. CI still runs the original legacy setup and full test suite.
- Local 540x960/12 fps comparison uses the Dev.2 completed render's exact 9.667-second Hindi audio, scene timing and measured envelopes, without synthesizing a new voice. Final Dev.3 production audio and full-resolution proof are generated by CI; entire episode not yet rendered.
