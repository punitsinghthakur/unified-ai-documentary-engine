# V1.4.1 candidate QA

Release remains open. This report describes the current Linux CPU runs. See [execution evidence](evidence/) for the logs and measured media metadata. Files in [history](history/) describe earlier versions only.

## Code and recovery

* TypeScript tsc --noEmit exited successfully for src/. Unified orchestration uses JavaScript and Python outside that check. Node 24 ran 78 tests with zero failures. Three Python unit tests passed. The independent workflow harness passed eight selection cases and syntax checks. Its invalid-path message is an expected negative test.
* All 20 legacy stories in stories/ validated after restoring ignored fixtures. The original mine tests verify 19 different views, equality of all three parts to the full script, strict 2D validation and narration-triggered activity. docs/check-views.mjs also rendered two synthetic cue frames per shot. The second frame yielded 19 distinct hashes. Human inspection of a contact sheet is still needed for final approval.
* Five original cartoon dialogue-staging tests passed in a local archive of the pinned Python project. Native prop-handoff-showcase scene two produced 108 frames with separate Satvik and Charvi lines. The independent shared-puppet dialogue sample produced 49 frames.

## Actual renders

The MP4 encoder used FFmpeg, H.264, AAC and headless Chromium with software WebGL. docs/check_media.py decoded each stream with -xerror, checked SHA-256, stream duration, non-overlap and in-range SRT timing, and non-silent PCM inside each subtitle interval. These checks cannot establish phoneme accuracy. No archival footage or background music was used in the three previews.

| Review clip | Size and fps | Frames | Video seconds | Absolute stream difference |
|---|---|---:|---:|---:|
| Bhopal, two-shot excerpt | 640×360, 12 | 117 | 9.750 | 0 ms |
| Raniganj, seven-shot ZIP preview | 640×360, 12 | 315 | 26.250 | 0 ms |
| Kargil, two-shot hybrid | 640×360, 12 | 143 | 11.917 | 0.333 ms |
| Native cartoon handoff | 640×360, 12 | 108 | 9.000 | 0 ms |
| Canvas dialogue | 640×360, 12 | 49 | 4.083 | 0.333 ms |
| Strict Three.js valley and Hindi TXT smoke, each | 640×360, 12 | 24 | 2.000 | 0 ms |

The valley test created actual terrain, water, rain, sun and shadows. The camera showed a village road and buildings. The pilot uses procedural highlands and schematic labels. It does not use an unapproved AI image.

## CPU inference

The common voice text was “कारगिल की ऊँची पहाड़ियों पर, हवा बहुत ठंडी थी।” The first sample per engine includes startup and model loading. CPU contention varied. Direct comparisons of quality or throughput need repeated trials.

| Voice | Output seconds | Wall seconds | Rate Hz | RMS | TinyASR WER |
|---|---:|---:|---:|---:|---:|
| Mithi Satvik | 3.350 | 16.81 | 24000 | 0.0514 | 11.11% |
| Mithi Charvi | 3.550 | 2.30 | 24000 | 0.0542 | 11.11% |
| Kokoro hm_omega | 3.499 | 10.67 | 24000 | 0.1614 | 0% |
| Kokoro hf_alpha | 3.520 | 6.86 | 24000 | 0.1698 | 0% |
| Indic male | 3.646 | 114.28 | 22050 | 0.1749 | 0% |
| Indic female | 3.600 | 10.42 | 22050 | 0.1413 | 0% |

TinyASR recognized ऊंची instead of ऊँची for both Mithi samples. The nine-word comparison is too short for a voice ranking. Indic peaks approached full scale. Listen before use. Indic used the checksum-verified official Hindi release, the shared IndicVoice adapter, PyTorch CPU 2.5.1 and TTS 0.22.0 in Python 3.11. Mithi and Kokoro used Python 3.12, PyTorch CPU 2.8 and ONNX Runtime 1.32 respectively.

OpenVINO GenAI 2026.5.1.0 completed four-step CPU inference at revision 340a03e5488f36f7f222e6efa29819850ad7e4be. Landscape 640×384 took 104.201 s. Portrait 384×640 took 83.915 s. Both PNGs passed structural checks. A repeat landscape request hit cache. A synthetic fixture tested approval, wrong hash and tampering. Real drafts await human review. The portrait process reached about 7 GB resident memory. The test environment had an 8 GiB cgroup and two CPU shares. OpenVINO telemetry file warnings did not prevent inference. Use cloud image generation on a memory-constrained PC.

## Editorial review

* [Department of Chemicals and Petrochemicals](https://chemicals.gov.in/index.php/bhopal-gas-leak-disaster) confirms the night of 2–3 December 1984.
* [The Tribune](https://www.tribuneindia.com/news/amritsar/recalling-heroic-efforts-of-capsule-gill-to-rescue-trapped-coal-miners-in-raniganj/amp) reports the 13 November 1989 flooding and rescue of 65 miners.
* [Ministry of Defence via PIB](https://www.pib.gov.in/PressReleasePage.aspx?PRID=1738991) links 26 July 1999, Operation Vijay and Kargil Vijay Diwas. Weather and landforms are illustrative. No direct historical quotations were invented.

Source spot checks do not replace line-by-line editorial signoff. The full series remains on hold. Human checks still cover historical detail, Hindi pronunciation, generated imagery, visual quality, licenses and each planned release. Windows 10 and Intel HD 620 performance, sustained full-length episodes and exhaustive source-branch parity have not been verified.

## Full setting and GitHub

The 1280×720 24 fps pithead smoke rendered 48 frames and decoded with matched 2.000-second streams. An identical second invocation reused the cached scene. Evidence files include the two encodes and sync results.

* [Initial unified pipeline](https://github.com/punitsinghthakur/unified-ai-documentary-engine/actions/runs/52996673621) succeeded.
* [AI landscape drafts](https://github.com/punitsinghthakur/unified-ai-documentary-engine/actions/runs/52996673691) succeeded.
* [Strict 3D and dialogue regression](https://github.com/punitsinghthakur/unified-ai-documentary-engine/actions/runs/52997137837) succeeded.
* [Latest implementation workflow](https://github.com/punitsinghthakur/unified-ai-documentary-engine/actions/runs/52997782521) succeeded on fd5c4b5b2272770c6ce613cf79625f0630192507. The native handover was exercised locally. Documentation and QA evidence were added after this run.
* [Legacy import](https://github.com/punitsinghthakur/unified-ai-documentary-engine/actions/runs/52996673738) skipped by design to avoid rendering every imported legacy story. Manual workflow dispatch, phone UI, full legacy batches, voice comparison workflow and human approval workflow were not exercised live. The submission remains a draft.
