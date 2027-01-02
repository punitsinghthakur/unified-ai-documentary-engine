# Dev.5A — optional native HyperFrames editorial layer

## Prior accepted evidence and unresolved CPU target

Dev.4C.3 [GitHub run 53246572959](https://github.com/punitsinghthakur/unified-ai-documentary-engine/actions/runs/53246572959) succeeded: 169/169 Node, 62 focused, eight legacy Python, five QA Python; actual narrated 1080×1920/24fps 22.625s/543 frames. [Studio artifacts](https://github.com/punitsinghthakur/unified-ai-documentary-engine/actions/runs/53246572959/artifacts/18444354320); [WhisperX QA](https://github.com/punitsinghthakur/unified-ai-documentary-engine/actions/runs/53246572959/artifacts/18445437509). Warm speech 0.530s, graphics 529.172s, render process 531.368s, PCM peak −1.177 dBFS/no full-scale samples; four flagged Hindi lines need listening review. Full HD matched 72-frame A/B group 57.880s vs close-up 114.044s, despite the latter's lower draw calls. One run, not a reliable speedup; complex scene 162 frames 251.815s. Linear example for five minutes at this observed aggregate rate ~117 minutes graphics alone, before setup/TTS/QA. Dev.8 60–90 minute acceptance remains unmet. Do not enable extra expensive 3D effects by default.

## Integration, installation and provenance

Local HyperFrames CLI exact version 0.10.87 (Apache-2.0 declared in installed package metadata; [upstream source](https://github.com/heygen-com/hyperframes), [render docs](https://github.com/heygen-com/hyperframes/blob/main/docs/guides/rendering.mdx)). Node >=22.19.0, Chromium, FFmpeg and Noto Sans Devanagari Bold (unmodified local fonts-noto-core system asset, SIL OFL 1.1, system package copyright reviewed). Separate optional package and lock; no changes to root production dependencies. npm lock metadata includes MIT, Apache-2.0, LGPL-3.0-or-later or combinations thereof (native image tooling), ISC, BSD-3-Clause, CC0-1.0, 0BSD; no new AI weights, hosted service, music or paid API. This is a local-execution evaluation, not a redistribution license review for the transitive native binaries. No bundled third-party fonts/models, no remote composition assets; telemetry and update checks off. Reuse installed browser; force CPU software, one worker. Actual native ProRes alpha returned by CLI, not a simulated HyperFrames integration. Original authored HTML/CSS and deterministic chapter fade/slide; registry v12 stores preset and font provenance.

Add a scene-specific optional field:
```json
"editorial": {"type":"chapter","title":"रक्तवन","detail":"जंगल से आई आवाज़","seconds":3}
```
Duration integer 2–4s, one per scene, at most eight/episode. Text bounded and HTML-escaped; no arbitrary HTML/JS or external assets. The card starts at the actual rendered scene frame, never adds frames to the story, fails if longer than the scene. Existing 3D scenes and TTS configuration stay intact; strip editorial metadata before graphics input/caching so the same normalized graphics input/signature is retained. The new Raktvan fixture differs only by one authored card.

```sh
npm ci --prefix optional/hyperframes --ignore-scripts --no-audit --no-fund
CHROME=/usr/bin/chromium node tools/render-editorial.mjs out/original.mp4 out/original.plan.json out/edited.mp4
```
Native code renders only the short transparent graphics plate, then existing FFmpeg techniques overlay it at the exact frame clock and stream-copy original AAC. Separate original/edited files and report; source hash, decoded audio hash and encoded audio-packet hash checked, exact dimensions/FPS/frames/audio duration and no decoding errors required before delivery. Alpha mid-frame and card placement checked to catch entire-screen opacity or blank output. Floating default watermark is composited into the original and remains unobscured in the tested portrait composition; potential overlapping top fixed watermark fails closed. Original captions/credits remain as baked pixels; other 2D/historical layouts need author review to avoid placing a new title over existing graphics. No global automatic title injection. CLI option `--fallback-original` explicitly copies original bytes and reports fallback on native/compose failure; default fails instead of masquerading as success. Invalid timeline/media or output validation errors fail closed. Original unchanged in either case.

Workflow inputs: editorial auto/off/native. Auto installs optional package only for authored cards; off preserves original; native requires cards. Existing render and WhisperX continue, native rendered proofs and JSON are nested in studio-v2 artifact, original audio ASR report remains applicable because original AAC and decoded audio match exactly. Existing preview/full, renderer, graphics, voice, ratio, subtitles, watermark and prior benchmark routes retained; default push fixture updated to Dev.5A. New workflow pending.

## Actual local results

| Evidence | Small native portrait | Actual previous CI Full HD narrated video + native card |
|---|---:|---:|
| Canvas and frame rate | 540×960/12 | 1080×1920/24 |
| Source/output total | 3.000s / 36 frames | 22.625s / 543 frames |
| Short card | 2s at 1s / 24 frames | 3s at 0s / 72 frames |
| Native card (includes launch and alpha check) | 5.431s | 15.258s |
| FFmpeg composition | 1.116s | 11.266s |
| Overall editorial wall (render/composition/verification; npm install and prior 3D render excluded) | 7.496s | 29.330s |
| Sampled worker tree RSS | 736092 KiB | 841580 KiB |
| Source / edited bytes | 215196 / 340461 | 2686706 / 4924295 |
| Exact original AAC packets + decoded samples | Pass (synthetic technical tone, not narration) | Pass (original Hindi narration/dialogue and sound mix) |
| Decoded / frame count / dimensions | Pass | Pass |

Full HD input retrieved from authorized prior GitHub artifact, actual MP4 SHA verified against its QA report (7f2f341260d6cfaef045979c700f221cce2b290e54cabb3c48d2056bcf8a2972), only added chapter metadata to rendered plan, same 543 source frames; final output hash 7d0f610862de2291c6cc4a8f40df540b7a5f76dd4e3be290f4a6abd8a9cbbb6d. Both local output reports retained with video. Review of before/after at 1.3s and 4.3s: original stylized actors/environment/watermark remain visible, animated Hindi title present then gone. First 72 frames cropped below the overlay yielded mean PSNR 55.03 dB vs original: video is re-encoded at CRF 17 (not bit-identical), while audio is unchanged; one trial. No quality/throughput guarantee. Native layout code unit-tested in portrait, landscape and square; actual native video tested portrait only. No square/2.5D pipeline change or independent long-run benchmark yet. Next Dev.5 work: automatic bounded transition planner, audio direction/loudness/silence, 2.5D/square, long-runtime close-up optimization before Dev.6.
