# Episode 00 pilot review — release pending

## Updated opening

[GitHub render 6705516](https://github.com/punitsinghthakur/unified-ai-documentary-engine/actions/runs/53082138195) adds a 3.292 s original archive still (see historical/portrait.md) before Chapter 01. Checked the first frame, file hash, full decode and 19 captions against the requested question and original text. 16 scenes, 1670 frames at 24 fps, 69.583 s, 0.333 ms stream difference. TinyASR WER 8.75%. It transcribed the opening as “एडॉल्फ हिटलर कौन था ये व्यक्ति था”. Check the ending by ear. See evidence/opening.

## Earlier pilot without archive still

All runs below are new for this feature. No inherited test counts are included.

* [Background workshop](https://github.com/punitsinghthakur/unified-ai-documentary-engine/actions/runs/53010926649) generated three CPU OpenVINO drafts. Checksums verified. No draft approved or used. The street looks too intact for 1945 destruction. Approval ticket flow awaits a human decision and end-to-end validation.
* [Preview and regression](https://github.com/punitsinghthakur/unified-ai-documentary-engine/actions/runs/53011525443) produced 360p opening, Bhopal 9.75 s, Raniganj 26.25 s and Kargil 11.92 s. All decoded. After reviewing the preview we adjusted the opening title and speech segmentation.
* [Review master](https://github.com/punitsinghthakur/unified-ai-documentary-engine/actions/runs/53012196946) used 48c5493a9af92a49241b83de5c0ce5da0b216d52. GitHub rendered 15 scenes at 1280×720, H.264/AAC, 24 fps, 1591 frames, 66.291667 s. Independent FFmpeg error-fatal decode succeeded for both the hybrid pilot and the 54-frame strict 3D check. Stream duration differences were 0.333 ms and zero respectively. All 17 cues contained audio signal and the combined SRT text matched the complete official opening after whitespace normalization. Sampled frames showed the title, reconstruction labels, street, interiors, timeline, map and props. No public figure likeness or music.
* Mithi Satvik CPU. Local TinyASR on downloaded audio measured 8.44% word error rate. Numeral formatting and spelling contribute. Listen especially to “वहां अब” recognized as “वहाँ आप”. Speech recognition cannot certify pronunciation, maturity, or cue alignment by ear. Human listening and visual review remain open.
* Fresh Linux checks passed including npm run typecheck (src), 81 Node tests, 3 Python tests, 20 legacy validations and eight workflow selection scenarios. Five workflow files checked for YAML and shell syntax. See evidence/ for logs and measurements. Windows i3/8 GB performance untested.

The expanded reading draft retains 86 original paragraphs in order. Its 12–15 minute target is an estimate. Only the opening was produced. Review RESEARCH.md before sign-off, especially the household count. Map coverage is limited to four snapshots (1914, 1930, 1938, 1945), six city checks per snapshot. The pilot uses a schematic 1930 map. No frame is archival evidence. Keep production paused pending editorial, voice, visual and licensing review.
