# V2.0.0-dev.1 — CPU render verification (2027-01-01)

## Tested source
Base: feature/whisperx-hindi-qa, c8d2e6afde3dc9871bede8f3983f1c7bb3f9752c.
Tested source: 4c2916f94e568e85472cd9ef55929f30ef76b566 on feature/unified-ai-film-studio-v2. Main untouched.
Initial run [53135770246](https://github.com/punitsinghthakur/unified-ai-documentary-engine/actions/runs/53135770246) failed: Ubuntu Blender Python glTF plug-in needed NumPy. The patch installs system NumPy, enables system Python environment, propagates Python failure, and gates on a generated GLB. 
Successful [53136220804](https://github.com/punitsinghthakur/unified-ai-documentary-engine/actions/runs/53136220804): render and WhisperX jobs succeeded on CPU. The code commit was tested; this documentation-only commit does not change it.

## Evidence
[Render ZIP](https://github.com/punitsinghthakur/unified-ai-documentary-engine/actions/runs/53136220804/artifacts/18399804495) includes GLB, registry/asset manifest, plans, audio QA and MP4s. [WhisperX QA JSON ZIP](https://github.com/punitsinghthakur/unified-ai-documentary-engine/actions/runs/53136220804/artifacts/18400347625).
114 Node tests, six Python regression tests, three WhisperX tests, TypeScript, Blender GLB asset and Three.js skeleton integration passed. Eight workflow-option scenarios verified locally. MP4s downloaded and FFmpeg full-decode verified.
| POC output | Resolution | FPS | Duration |
|---|---|---:|---:|
| GLB full |1080x1920|24|9.667 s|
| GLB preview |540x960|12|9.667 s|
| Procedural preview |540x960|12|9.667 s|

Same short test story, narration/secondary voices and scene timing in these outputs. Full means full resolution, NOT complete episode. Audio/video stream duration difference 0.000333 s; PCM mix peak -3.75 dBFS, zero full-scale samples; all four speech lines matched active RMS ~-16.81 dBFS. Chatterbox documentary narrator; mithi Satvik (Arjun) and Charvi (Gauri). No paid services activated.

## Hindi QA — not a production pass
Short test: word error rate 45%, character error rate 17.3%, 20/20 ASR words aligned, 3/4 source lines flagged. A word (बाहर) exists in the transcript but crosses expected line timing, so line-level possible-missing output is not definitive. Hindi orthography and ASR errors can inflate the rates; listen and adjudicate before release. Existing previous full-episode QA flagged 12/12 lines, WER 74.7%, CER 60.9%; different clips are not comparable as a measured improvement. Word-level alignment is not phoneme/viseme lip-sync.

## Historical baseline, not new V2 full-length renders
[2D full baseline](https://github.com/punitsinghthakur/unified-ai-documentary-engine/actions/runs/53128712093/artifacts/18398007181): 110.75 s, 10 scenes.
[3D full baseline](https://github.com/punitsinghthakur/unified-ai-documentary-engine/actions/runs/53129314260/artifacts/18398289831): 121.42 s, 12 scenes.
Both 1080x1920/24 fps; existing source stories preserved. Neither full episode has been rerendered on this V2 commit.

## Remaining work/acceptance
POC uses real skinned GLB bone/morph animation, not image pan/zoom. Art is primitive stylized/toy-like and not production-grade. Only Arjun is a new GLB; other actors remain procedural. No complete Blender cinematic renderer, IK, advanced animation blending, detailed facial rigs, creature models or phoneme synchronization yet. HyperFrames, Manim and optional GPU modules deferred; model weights/companion dependency locks remain to be hardened. Instagram reference was inaccessible; no imitation attempted. Review visual and pronunciation results before extending the rig library, rerendering both entire stories, or merging anything to main.
