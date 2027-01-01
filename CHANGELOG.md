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
