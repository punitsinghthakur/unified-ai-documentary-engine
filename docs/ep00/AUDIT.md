# V1.4.2 integration audit

The fetched main branch was 97e12d58fefaf14329537a4c590cb82d558291f7, merge of PR 1. Its tree matched feature/v1.4.1-unified-engine. All changes are on feature/v1.4.2-historical-documentary.

| Existing path | Reused behavior | Change for this pilot |
|---|---|---|
| unified/story.mjs and scripts/config.mjs | TXT/JSON normalization, speech, source checks, global and scene modes | Registers historical and validates history via unified/history.mjs |
| src/types.ts, scripts/validate.mjs, src/root.tsx | Separate original Remotion schema and legacy stories | Unchanged. Send historical JSON through the unified runner |
| unified/voice.py, unified/audio.mjs | Explicit Mithi, Kokoro and Indic selectors, pronunciation substitution, 24 kHz PCM, timed SRT | Satvik with the pinned Mithi snapshot, measured line ends and the episode pronunciation dictionary |
| unified/frame.js and unified/render.mjs | Browser compositing, Three.js, incremental MP4 segments, FFmpeg mux and decode | Native instanced architecture, layered illustrations, dates and review labels. Records measured scene starts, duration in frames and optional plate use |
| unified/assets.py and unified/setup.py | Local OpenVINO inference on the runner, PNG verification, human hash approval | Historical workshop, explicitly reviewed imports and separate year-based maps |
| tests/, docs/check_media.py | Regression, subtitle-window RMS and stream verification | Adds verbatim opening, date, mode, source, era, actor and bundle checks |
| .github/workflows | Original render.yml, background-drafts.yml, unified.yml | Original workflows retained. Unified batch accepts the episode path. Added historical-art.yml and historical-approval.yml |

## Supported authoring contract

For the unified parser only, use environment historical and history containing set, integer year and source (a zero-based index into meta.sources). Documentary metadata and HTTPS references are required. Optional residents are IDs from historical/characters.json. Age is the calendar year minus the fictional birth year. The engine rejects children below five and unknown IDs. They are anonymous composites, unrelated to named historical figures. Clothing and silhouette are stylized. Optional plate selects an approved background request, with the year in its name. Missing optional approval leaves the illustrated scene active. A changed approved PNG fails its hash check.

Strict 2D provides street, government, chamber, newspaper, radio, document, atlas, timeline, ruins and memory. Native Three.js provides street, ruins, government, chamber and memory. Hybrid supports those spatial sets with Canvas overlays. Flat illustrations reject 3D requests. Strict 3D excludes 2D characters and image plates. Titles, review disclosures and subtitles are still drawn. Portrait assets can be generated separately. The movie is landscape. Text-to-speech is the only audio in the pilot. There are no fabricated voices of historical figures, invented dialogue, graphic violence or archival claims.

## Assets and rights

* historical/sets.json and historical/characters.json describe original geometric assets. The postwar scenes and furnishings are representative. They do not reproduce an identified street, parliament room, newspaper issue or government document. The January 1933 appointment card is illustrative.
* The renderer fetches no live data during a shot. unified/setup.py maps downloads SHA-256-pinned GeoJSON snapshots from [A. Ourednik, Historical Basemaps](https://github.com/aourednik/historical-basemaps/tree/2bc211ee968eef5706857a171e68c199ae47c80f/geojson) at runtime setup. See the [GPL v3 license](https://github.com/aourednik/historical-basemaps/blob/2bc211ee968eef5706857a171e68c199ae47c80f/LICENSE). Geography is separate data and remains under its license. The setup excludes original GeoJSON from Git. The pilot credits the source on its schematic 1930 map. Six city locations were sampled for each dataset. Only 1914, 1930, 1938 and 1945 exist. These are generalized year snapshots. The 1938 data represents Austria after annexation. The 1945 data represents postwar zones, without faithful four-sector Berlin detail. Do not use it for wartime front lines, legal boundaries, or a specific day. The 1930 view has no claim to exact survey accuracy.
* The [existing provenance register](../PROVENANCE.md) records voice licenses, third-party components and OpenVINO's upstream CreativeML Open RAIL-M conditions. That model is free to run under usage restrictions. Its weights are not unrestricted open-source software. No image weights are bundled. CI uses the existing requested model only for drafts. The delivered opening uses independently programmed visuals. It uses Three.js, Chromium, FFmpeg and Mithi. The existing repository still installs Remotion for legacy checks, under separate terms. Its renderer does not generate the new pilot. Use free CPU runners within GitHub quotas.
* Human review of rights and content remains mandatory. The films feature no animated public figure. The news and paper props are editorial symbols, not source reproductions.
