# Unified AI Documentary & Animation Engine

V1.4.1 development candidate. Start with the [setup and phone guide](docs/GUIDE.md) or review [QA results](docs/QA.md). The Kargil pilot is a synthetic reconstruction for review. Release and full-series production are on hold.

After installing dependencies and Mithi, run `npm run unified -- inbox/kargil.json`. Review the MP4, SRT, scene plan and measured QA under out/. For a new Hindi story use a UTF-8 file under inbox/ or start with examples/dialogue.json. Keep private scripts off this public repository.

* [Architecture and supported formats](docs/ARCHITECTURE.md)
* [Script and asset prompts](docs/PROMPTS.md)
* [Recovery, source pins and licensing constraints](docs/PROVENANCE.md)
* [Changelog and roadmap](CHANGELOG.md)
* [Draft review](https://github.com/punitsinghthakur/unified-ai-documentary-engine/pull/1)

No weights or original asset packs are bundled. Use the pinned setup commands before running the legacy suite. See docs/history for earlier test reports.

#### Historical archive photographs (V1.4.2)
For documentary scenes, a reviewed photo can be selected by `history.archive` from
`historical/archive.json`. Use `animationMode: "2d"` with the manifest's allowed
set and context year; do not combine with a generated plate, cast or synthetic
effects. The on-screen label uses the asset's actual date, not the context year.
Run `python unified/archive.py` once to cache the pinned photos. Missing or
changed bytes fail closed rather than silently substituting generated visuals.
`npm run unified -- inbox/hitler-ep00-introduction.json full` renders the 60–90s
pilot using the existing voice pipeline. See [archive source and review notes](docs/history/ep00-archive.md).

#### Full Episode 00 (pilot approved)
`inbox/hitler-ep00-full.json` includes all eight chapters. It preserves the
original introduction story and uses actual Mithi Satvik audio duration.
```bash
python unified/setup.py mithi maps
python unified/archive.py
npm run unified -- inbox/hitler-ep00-full.json full
```
The standard renderer defaults to one worker for low-spec Windows PCs.
For a machine with sufficient CPU/RAM, set `RENDER_WORKERS=2` (maximum 4).
No paid service or background AI generation is required for this episode.
See [full editorial and source notes](docs/history/ep00-full.md).

### V2 Film Studio development branch
See [V2 cumulative audit and roadmap](docs/V2-MASTER-AUDIT.md) and [CPU proof and configuration guide](docs/V2-STUDIO.md). The candidate extends the existing engine without changing main or requiring GPU/paid services. Blender-generated, registered rig models are opt-in; legacy scenes and procedural assets are preserved.
