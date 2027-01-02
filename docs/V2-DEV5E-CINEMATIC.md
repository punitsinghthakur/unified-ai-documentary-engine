# Dev.5E — cinematic visual quality upgrade

Base: Dev.5D `f09ecec31707b1839758ded330f10ecb6c6aa887`. The full Dev.5D
narrated episode and comparison run 53272577875 succeeded; Dev.6 remains
gated on owner's review. Main and the original story files are unchanged.
This is an incremental CPU-first art pass, not a new engine or a claim of
matching another creator's work.

## First checkpoint: charcoal shadow (implemented, owner review pending)

- Opt-in `stylized.shadowStyle: "charcoal-v1"` on true 3D animated forest or
  house shadows only. Legacy material, animation marks and fade/reveal timing
  stay unchanged when absent. Candidate `inbox/raktvan-ep01-v5e-candidate.json`
  differs from the Dev.5D full episode only in notes and two shadow style fields.
- Dark charcoal materials, faint emissive lift, bounded local view-dependent
  cool rim and modest shoulder/neck/elbow/hand contours; original faceless
  identity and story intent. No new lights, GPU requirement, textures,
  dependencies or hosted API. Only the silhouette casts its revised geometry.
- Unit tests check strict validation, candidate equivalence, unchanged default
  material, local shader and forest reveal/marks. Existing Dev.5D tests preserved.
- `node tools/benchmark-shadow-v5e.mjs` renders actual scenes 4 and 11 with
  the registered Blender V3 cast on Chromium SwiftShader. Two matched four-second
  shots, 540x960 at 12 fps, silent synthetic line timing/visemes. The side-by-side
  output has 96 frames (1080x960); each input is independently decoded and its
  frame hashes checked. Set BENCH_FULL=1 for 1080x1920/24fps per input.
  `CHROME` may select an installed Chromium executable.
- Locally reproduced: both before/after shots decoded, actual SwiftShader backend,
  28/28 targeted regression tests, TypeScript passed. Full local suite after generating ambience: 180 passed, 9 failed, 8 skipped; the unmodified Dev.5D baseline with the same inputs had the identical nine missing-fixture failures and eight skips (177 passed). Preview visually shows
  increased body readability in the interior; the forest remains dark and foggy.
  One non-controlled timing sample (ms): forest 2625 before/4898 after;
  house 6800 before/6815 after. Browser shader compilation and other startup
  costs are included; no speed improvement or acceptable Full HD budget proven.
- CI uploads `dev5e-shadow-before-after` separately; the default Dev.5D
  full episode and existing comparison workflow are deliberately unchanged.

## Remaining scope / gated order

1. **Materials and lighting:** reuse the current texture/registry and
   atmosphere path. Approved local ambientCG PBR/HDRI (license/hash manifest),
   original Material Maker-style baked textures, offline physical-material
   presets. Verify contrast, skin, texture scale and lighting in original shots.
2. **Environments/cast:** improve existing modular village/forest/house kits,
   details and materials, better visible character silhouettes and hand/prop
   interaction with existing rig. Use instancing, bounded LOD and texture budgets.
3. **Director:** extend existing director to compatible more sets with explicit
   authored overrides; wide/close/reveal and tracking, no continuity or
   caption safe-area regressions. Grade and limited focus effects opt-in,
   no heavy mandatory motion blur.
4. **Matched proof:** three representative shots, target 15–20 seconds total,
   same narration, marks and camera intent; compare real software-render wall
   time, draw/memory metrics and decoded pixels. Review with owner, then full
   candidate episode with original dialogue/voices, audio QA and cache evidence.
   3–5 minutes at 1080p in 60–90 minutes is a target, not an established result.

Evaluate Rhubarb Hindi, RIFE and Real-ESRGAN only if measurable benefit and
license/CPU budget justify them. Manim stays Dev.6, optional GPU/ComfyUI/Wan
stays Dev.7, final production optimization Dev.8. No mandatory paid service,
GPU or unreviewed third-party assets; keep locally cached assets and provenance.
