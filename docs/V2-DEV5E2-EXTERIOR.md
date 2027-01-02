# Dev.5E.2 — visible cinematic exterior upgrade

Owner feedback: the previous charcoal-shadow change alone did not create a
sufficiently visible graphics difference. This checkpoint compares three
actual Dev.5D exterior shots with a new authored candidate. Main and both
earlier episode files remain untouched.

## Implemented
- Two new registered, opt-in original environment kits, retaining the canonical
  village locations and forest walk/reveal marks: `devgarh-village-v5e` and
  `raktvan-forest-v5e`. The old kit and legacy override remain available.
- Seamless seeded multiscale diffuse/normal/roughness data textures for soil,
  plaster, stone, wood, roof and foliage; no external assets, paid API or
  runtime network dependency. Continuous textured terrain/path and irregular
  edges; not photogrammetry or physically measured materials.
- Layered pitched roof tiles, timber framing, warm windows, detailed lanterns,
  threshold props and stone shoulders. Forked trees, buttress roots, clustered
  canopies, shrub/grass and rocks. Static bounded instanced meshes.
- Readable cool moonlight with warm local village lighting, depth fog; no
  additional shadow map, HDRI, volumetric simulation or depth-of-field claim.
- Candidate `inbox/raktvan-ep01-v5e2-candidate.json` retains all speech, camera
  marks, actor actions, editorial and timing intent; three scenes opt in.
  The other nine shots are unchanged. Character rigs and camera direction
  are not redesigned in this checkpoint.

## Reproduced local proof

`CHROME=/path/to/chromium node tools/benchmark-exterior-v5e2.mjs` uses actual
SwiftShader software WebGL, identical camera moves and synthetic line timing
and visemes on both sides. Silent three-shot proof at 540x960/12 fps (15 s,
180 decoded frames each), not the full narrated episode or a post-edit.
`BENCH_FULL=1` selects full HD/24 fps; that variant is not yet benchmarked.
Actual images inspected: more detailed village and visibly denser forest;
still stylized, not photorealistic. Forest shadow is partly framed by a tree.

| Scene | Before wall ms | After wall ms | Before final-frame triangles | After triangles |
|---|---:|---:|---:|---:|
| Village wide | 6815 | 9074 | 19572 | 70294 |
| Village lamps | 7685 | 12316 | 19404 | 42194 |
| Forest reveal | 3018 | 16619 | 18324 | 106786 |

Total matched clip wall time 17.5 s vs 38.0 s (~2.17x), including startup
and encoding; the forest is materially more expensive (~5.5x). This is
one local sample, not a performance promise. The bounded kit has 2518/2138
instances and 231/163 batches (village/forest), six/five PBR texture sets.
CPU Full HD budget, LOD/culling and shadow cost are open gates before rollout
across all scenes. Do not claim the 3–5 min/60–90 min production target is met.

33/33 targeted regression tests and TypeScript passed. Full local suite
184 passed, nine missing-fixture failures, eight skips (same nine pre-existing
failures and eight skips as Dev.5D/5E in this workspace). CI runs the new
matched proof and uploads `dev5e2-exterior-before-after`; existing Dev.5D
default full render/QA is unchanged. Owner preview approval is still required
before adopting the new style for the full episode.

Next: optimize distant foliage/shadow casters, then character geometry,
multi-actor actions, cinematography and interior material improvements.
