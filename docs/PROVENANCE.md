# Source and license review

All original repositories were read as references. Only the unified repository received changes. The user requested reuse of their project code. No blanket license is granted by this integration. Do not redistribute externally until rights are confirmed.

## Recovery

The uploaded Untold-Story-V1.3.1-Raniganj-Patch.zip SHA-256 was 162c068b246bfc24e006cbaaf50599bb32aa0db4d007357d21b195d92891daf4. The comparison in merge.json stores classification and SHA-256 for base, patch and latest in that order, with null for absent paths. It describes the inputs before conflict resolution.

* Base demo-V1.2.4 V-1.3.0 bf03f9fcd612db2dcc364b06c668ef1d8bb09e8d, latest feature/v1.4.0-documentary-engine 0c98e358bffff29348b645322e85c40da6b5be84. Both pins and package versions matched. Neither contained src/mine.ts.
* Preserved highlands, character clips, backgrounds and newer speaker choices. Added mine_event, coal_mine and the view validator, intro pithead and 2D mine draw path. Restored the three parts, short and combined examples, mine tests and batch selection tests. Retained V1.4.0 package dependencies, updated the lock and added the unified encoder dependencies. The new top-level guide supersedes conflicting historic instructions. Prior reports under history/ are reference material.
* branches.json indexes branch tips, dependencies and source paths from eight owner repositories. The scan compared all 35 cartoon branch tips by filename against 76e8c1c7f72e20626836f3bf5af7a4c727bcddbd. Paths marked absent include moves such as cartoon/voice/lipsync.py, cartoon/skeleton/prop_grip.py and cartoon/rigs/stride_rig.py. This is a structural inventory. Behavioral parity across all old branches remains unverified.
* Untold reported 1.2.3. The cartoon project identifies itself as 0.6.16 and uses Python requirements. Sanatan 4.3.4 at 97cfd02839cdaca80d98882851813015c27b0830 and 4.3.3 at d6d1843e64c9d201bb728c98ba5252ae66ba43fd matched. Native ASR support adapts its audit scripts. Historical horror-video, sanatan-video, sanatan-saar-v3.1 and test-projectV1 supplied reference inventories only.

## Distribution constraints

The eight project trees lacked a root LICENSE at the scanned tips. No third-party character artwork, legacy audio library, model weights or API credentials are included in this Git tree. The optional cartoon checkout and legacy fixtures remain local. Check underlying artwork permissions, historical source rights and [Remotion licensing](https://www.remotion.dev/license) before release. Three.js uses MIT. FFmpeg licensing depends on the installed build and codecs.

* [OpenVINO conversion](https://huggingface.co/OpenVINO/LCM_Dreamshaper_v7-int8-ov/tree/340a03e5488f36f7f222e6efa29819850ad7e4be) and [LCM](https://huggingface.co/SimianLuo/LCM_Dreamshaper_v7) list MIT. The upstream [DreamShaper 7](https://huggingface.co/Lykon/dreamshaper-7) lists CreativeML Open RAIL-M and derives from Stable Diffusion 1.5. Preserve its use restrictions. No generated draft has publishing approval.
* [Mithi](https://huggingface.co/Oomni/mithi-tiny), [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) and [TinyASR](https://huggingface.co/TelegramMessenger/TinyASR) model metadata lists Apache-2.0. The local Kokoro conversion uses thewh1teagle/kokoro-onnx model-files-v1.0. Review voice and dataset terms separately. TinyASR native runtime c2e03f26442ab2e4b9e14c3919a85eede2f86d84 lists Apache-2.0.
* [AI4Bharat Indic-TTS](https://github.com/AI4Bharat/Indic-TTS/tree/ad2461c22c373f89a140c5d9fb617b101219bdad) source lists MIT. Checkpoint and speaker redistribution permission has not been established. Use official, checksum-verified files only. The underlying TTS loader deserializes trusted PyTorch checkpoints.
* unified/checksums.json records tested model bytes. A content hash does not grant usage rights. Artifacts are for private editorial review.
