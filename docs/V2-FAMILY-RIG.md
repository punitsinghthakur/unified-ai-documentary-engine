# V2.0.0-dev.2 family rig development candidate

The existing Arjun V1 and original stories are preserved. The new registry revision 3 includes Arjun, Gauri and Kishan V2 original Blender GLBs. Each has the same 18 named skeleton joints and 10 clips: Idle, Walk, Warn, Talk, Sit, Reach, Look, Chop, Fear, Listen. Face morph channels: SpeechOpen, SpeechWide, Blink, Concern. Knees and elbows use continuous ring meshes with normalized blended skin weights; hand pieces and facial meshes are skinned. Facial features, outfits, hair, material colors and scale are character-specific.

The generator reads the trusted registry character records, does not fetch models, returns SHA-256 provenance and can generate an individual model with `--character arjun|gauri|kishan`. Add new character profiles and validate the skeleton contract before registering future models; generator currently implements only the three family identities, not arbitrary unknown characters. Default production registry entries remain explicit opt-in per actor.

```sh
blender -b -t 2 --python-exit-code 1 -P tools/blender/build_character.py -- --out out/assets
blender -b -t 2 --python-exit-code 1 -P tools/blender/build_cast.py -- --out out/assets
STUDIO_REQUIRE_MODEL=1 node --test tests/studio-v2.test.mjs tests/family-rig.test.mjs
VOICE_OVERRIDE=chatterbox:documentary STUDIO_OUTPUT_SUFFIX=-preview node unified/render.mjs inbox/raktvan-v2-dev2-poc.json preview 9:16
VOICE_OVERRIDE=chatterbox:documentary STUDIO_OUTPUT_SUFFIX=-full node unified/render.mjs inbox/raktvan-v2-dev2-poc.json full 9:16
```

On Ubuntu 24.04 distro Blender use the system NumPy package and `PYTHONPATH=/usr/lib/python3/dist-packages` scoped to Blender plus `--python-use-system-env` as the workflow does.

The loader verifies manifested SHA, provenance, declared clips/morphs and rig contract. Each actor gets an independent SkeletonUtils clone. The per-frame controller samples all clip times and weights deterministically; walk distance sets cycle phase and weight eases to idle at the destination. It attempts to finish walking before its own dialogue cue, turns to authored facing afterwards, and uses other speaker position for bounded gaze. Only active speaker drives speech morphs. Listening/warning and talk overlays are timed from actual dialogue lines; avoid overwriting seated/warning action with generic speech. Head and eye pose restoration prevents cumulative rotation on repeated frame seeks.

## Comparisons and scope

- Default workflow: `inbox/raktvan-v2-dev2-poc.json`, ~10-second short speech test derived from the prior proof. Renders Dev.2 preview and full resolution plus Dev.1 preview sampled from unchanged prior story. Same speech text, profiles and shared utterance cache; a deliberate correction assigns the warning gesture to Gauri instead of Arjun, so action directions differ. This comparison is not strictly visual-only.
- `inbox/raktvan-ep01-3d-dev2.json`: separate complete 12-scene source using registered family rigs; unchanged narration/camera/environment. Worker and creature stay procedural. This full-length source is validated by tests but not automatically rerendered on every development push; choose it at a later review gate.
- Existing `raktvan-ep01-3d.json`, `raktvan-ep01.json`, V1 proof and legacy pipeline are unchanged. Default watermarks/voices/subtitles are maintained.
- Visuals are stylized, not realistic photoreal or production-grade. No true IK foot locking, physics cloth, articulated individual fingers, facial phoneme/viseme alignment, detailed creature rig, advanced cinematic lighting or full Blender render adapter yet. Gait is distance-synchronized FK, not exact foot planting. The speech morphs are audio-envelope-driven, not WhisperX-aligned phonemes. WhisperX transcription flags still require listening.
- Source changes are development candidates until workflow and human visual review succeed. No paid services or GPU module activated; main remains untouched.
