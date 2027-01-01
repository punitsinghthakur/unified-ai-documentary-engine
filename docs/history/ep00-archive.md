# EP00: archive-photo review

The original pilot and opening narration are preserved. This review iteration replaces eight scenes with seven source-checked archival images; it does not start full episode production. The map, timeline, and symbolic 2D/hybrid scenes remain identified as reconstructions. No real people are artificially animated. Sources are verified against their Wikimedia Commons file pages; the archive manifest records the source URL, downloadable JPEG URL, byte size, SHA-256, actual date/location, credits, license and editorial limitations for each. Downloading requires connectivity once; cached bytes are reusable on CPU/Windows.

## Asset selection

- **berlin-street-1945** — 1945-06-03, Berlin, Germany. [Sgt A Wilkes / IWM BU 8604](https://commons.wikimedia.org/wiki/File:Destruction_in_a_Berlin_street.jpg). [Public domain (UK Government)](https://creativecommons.org/publicdomain/mark/1.0/). Postwar street; not the railway station in the 1930 image.

- **berlin-station-1930** — 1930, Warschauer Straße, Berlin. [Bundesarchiv Bild 183-1987-0911-501 / unknown](https://commons.wikimedia.org/wiki/File:Bundesarchiv_Bild_183-1987-0911-501%2C_Berlin%2C_S-Bahnhof_Warschauer_Strasse.jpg). [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/). Prewar station and bridge; not a matching before/after location.

- **weimar-refugees-1945** — 1945, Weimar, Germany. [U.S. Army Center of Military History / unknown](https://commons.wikimedia.org/wiki/File:Fl%C3%BCchtlinge_bei_der_Weiterfahrt_in_Weimar_1945.jpg). [Public domain (US federal government)](https://creativecommons.org/publicdomain/mark/1.0/). Actual refugees; no individual identity or family separation is asserted.

- **reichstag-1932** — 1932, Berlin, Germany. [Bundesarchiv Bild 146-1998-010-12 / unknown](https://commons.wikimedia.org/wiki/File:Bundesarchiv_Bild_146-1998-010-12%2C_Berlin%2C_Reichstagsgeb%C3%A4ude.jpg). [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/). Contextual parliament exterior, not a picture of the 1933 appointment or chancellery.

- **reichstag-chamber-1932** — 1932-09-12, Berlin, Germany. [Bundesarchiv Bild 102-13850 / unknown](https://commons.wikimedia.org/wiki/File:Bundesarchiv_Bild_102-13850%2C_Berlin%2C_Sitzung_des_Reichstages.jpg). [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/). Contextual 1932 parliamentary sitting, not a 1933 event.

- **berlin-arcade-1945** — 1945-06-03, Berlin, Germany. [Sgt A Wilkes / IWM BU 8608](https://commons.wikimedia.org/wiki/File:Destruction_in_the_Linden_Passage.jpg). [Public domain (UK Government)](https://creativecommons.org/publicdomain/mark/1.0/). Postwar shopping arcade.

- **ischl-1890s** — 1890s, Bad Ischl, Austria-Hungary. [Photoglob Zürich / Detroit Publishing Co. / Library of Congress ppmsc.09250](https://commons.wikimedia.org/wiki/File:Ischl%2C_Upper_Austria%2C_Austria-Hungary%2C_1890s.jpg). [Public Domain Mark (assumed old expiry)](https://creativecommons.org/publicdomain/mark/1.0/). Historical photochrom print, not a photograph of Braunau or 1889. Commons marks PD but notes theoretical uncertainty in country of origin; check jurisdiction before publication. Restoration by trialsanderrors.

The photograph of Hitler already included in the previous pilot has its own
credit in `historical/portrait.md`. CC BY-SA images are displayed intact,
scaled and moved within the frame; any adaptations of those images must be
shared under the applicable CC BY-SA license, with attribution and change
notice. Preserve these credits and the source manifest with publication.
Public-domain statements are jurisdiction-dependent; the Ischl photochrom
has an explicit uncertainty notice on Commons. It is used as contextual
illustrative material in this review only until publication rights are checked.
No photographs are presented as film footage.

## Commands
```bash
python unified/archive.py
npm test
npm run typecheck
python -m unittest discover -s tests
# Normal render (uses synthesis as before)
node unified/render.mjs inbox/hitler-ep00-introduction.json full
# Archive-only review, using verified prior Actions artifact's MP4, plan, QA, SRT:
node unified/reframe-archive.mjs inbox/hitler-ep00-introduction.json /path/to/prior-prefix out/ep00-archival-pilot
```
The reframe command verifies prior MP4 SHA-256, matches narration text and
voice IDs, enforces exact scene/frame timing, renders archive scenes using
the same browser canvas, retains original remaining frames, copies AAC
packets without re-encoding and copies the SRT byte-for-byte. Final video
is re-encoded, then decoded and checked for A/V duration and audio hash.
This is not new TTS inference. The full-episode review gate remains closed.

## Local verification, 2027-01-01
- Actual 720p H.264/AAC pilot, 24 fps, 1,670 frames, 69.583333 seconds. FFmpeg full decode and timed subtitle interval checks passed. A/V delta 0.333 ms. AAC packet hash and SRT unchanged from Actions artifact 18377453967 (run 53082138195). See [QA evidence](ep00-archive-qa.json).
- 83/83 Node tests, TypeScript, 3/3 Python tests, workflow syntax/selection and Bhopal/Raniganj/Kargil parser checks passed. Fresh archival download and repeat cached verification passed.
- This is local archive-only re-rendering, not new voice inference or full pipeline synthesis. Hosted CI for this change, Windows performance, and publication permissions for the photochrom remain outstanding. The visual and source review remains pending.
