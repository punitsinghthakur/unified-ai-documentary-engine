# Unified AI Documentary & Animation Engine

## V1.4.2 historical documentary pilot

**Episode 00 • हिटलर — आतंक का इतिहास** is at the opening review gate. Only chapter 01 is scheduled. Use [GitHub Actions from a phone](docs/ep00/GITHUB-HI.md) for CPU narration, historical asset drafts, approval and video. The full quality option renders the same short opening at 720p. It never selects the remaining chapters.

* [Pilot input](inbox/hitler-ep00-introduction.json) and [unchanged editorial draft](scripts/hitler-ep00-narration-hi.txt)
* [Expanded reading draft](docs/ep00/expanded-hi.txt) and [historical references](docs/ep00/RESEARCH.md)
* [Rendering contract and licenses](docs/ep00/AUDIT.md), [QA](docs/ep00/QA.md) and [PR #2](https://github.com/punitsinghthakur/unified-ai-documentary-engine/pull/2)

## V1.4.1 reference

Start with the [setup and phone guide](docs/GUIDE.md) or review [QA results](docs/QA.md). The Kargil pilot is a synthetic reconstruction for review. Release and full-series production are on hold.

After installing dependencies and Mithi, run `npm run unified -- inbox/kargil.json`. Review the MP4, SRT, scene plan and measured QA under out/. For a new Hindi story use a UTF-8 file under inbox/ or start with examples/dialogue.json. Keep private scripts off this public repository.

* [Architecture and supported formats](docs/ARCHITECTURE.md)
* [Script and asset prompts](docs/PROMPTS.md)
* [Recovery, source pins and licensing constraints](docs/PROVENANCE.md)
* [Changelog and roadmap](CHANGELOG.md)
* [V1.4.1 merge](https://github.com/punitsinghthakur/unified-ai-documentary-engine/pull/1)

No weights or original asset packs are bundled. Use the pinned setup commands before running the legacy suite. See docs/history for earlier test reports.
