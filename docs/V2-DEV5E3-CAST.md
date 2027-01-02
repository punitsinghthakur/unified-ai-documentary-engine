# Dev.5E.3 — character and rig checkpoint

Dev.5E.2 environment accepted by the owner. This checkpoint keeps that exterior
and changes only registered cast model IDs in the new candidate
`inbox/raktvan-ep01-v5e3-candidate.json`; previous stories and main untouched.

## Original offline models
- New visual revision 4 for Arjun, Gauri, Kishan and the worker; existing
  rigVersion 3 / 18 joints / 10 clips / five facial morphs remain the motion
  contract. The worker now has a real skinned rig and a hand-bound axe.
- Refined face cross-sections, smaller inset eyes, brow/eye rim, nose shape,
  hair locks, shoulder shaping, tailored placket/pockets and garment folds.
  Original woven-cotton diffuse maps embedded in GLB with explicit garment UVs,
  no external weights, images or paid service. The material maps are original,
  not scanned PBR textures. Keep the previous costume palette.
- Revision-specific supplementary walk torso/head/hand motion and asymmetrical
  fear poses; existing contact gait, speech/viseme and expression system reused.
  No claim of general interaction or motion-capture realism.
- Registry and manifest integrity checks require visualRevision 4 alongside
  rigVersion 3. Legacy V2/V3 generation paths stay available.

## Proof
Generate with:
```sh
blender -b -t 2 --python-exit-code 1 -P tools/blender/build_cast.py -- --out out/assets --revision 4
CHROME=/path/to/chromium node tools/probe-cast-v5e3.mjs
CHROME=/path/to/chromium node tools/benchmark-cast-v5e3.mjs
```
The browser probe verifies real skinned ankle targets through 121 samples,
126 planted samples, zero unreachable targets, about 0.001 mm peak ankle target
error, zero repeated seek error, embedded cloth maps and speaker-only round
viseme weights on Gauri. This is limited flat-ground rig QA, not physical
foot contact for every pose or verified Hindi speech synthesis.
The matched graphics proof is three five-second shots (forest walk, Gauri
warning, child reaction), silent 540x960/12fps each. Camera, environment and
synthetic line timings are matched; no MP4 enhancement or audio claim.
`BENCH_FULL=1` is supported but not measured here.

23/23 targeted tests passed, TypeScript passed. Broader local suite: 186 passed,
nine pre-existing missing-fixture failures, eight skips. CI will generate
models and run the matched proof and browser rig audit; default full Dev.5D
regression render remains untouched. New cast remains opt-in until owner review.

Remaining: general character interaction/prop contacts, close-up cinematography,
interior environment detail and Full HD production performance optimization.

Final matched local clip wall timings, including setup/encoding: forest
18.205 -> 17.554 s; warning 8.822 -> 10.736 s; child 11.978 -> 11.354 s
(total 39.005 -> 39.644 s). One non-controlled sample; no performance
guarantee. Corrected textile sRGB encoding retains original palette.
Visual inspection shows clearer facial and garment details, and the largest
shape change is the worker; family characters remain visibly stylized.
