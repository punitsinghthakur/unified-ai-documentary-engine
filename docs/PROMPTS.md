# Story prompts

## Documentary

Return valid UTF-8 JSON for unified/story.mjs. Use only the supplied source passages. Include meta.kind documentary, meta.title, meta.date, meta.review pending, meta.sources entries with title and exact HTTPS URL, and config.animationMode hybrid. In scenes include chapter, location, environment highlands or industrial_city, weather clear or snow, camera pan, push, aerial or orbit, and one short native Hindi text sentence. Use historical dates verified against the passages. Label all visual descriptions as reconstructions. Flag uncertainties outside the draft for the editor. Never invent a quotation, military position, casualty figure or intent. Stop at one pilot. Do not convert an unsourced TXT file into a historical assertion.

## Dialogue

Write original Hindi dialogue with two named speakers. Return JSON with config.animationMode 2d, voices mapping names to mithi:satvik and mithi:charvi, and scenes containing speech arrays of speaker and text. Keep names stable. Add actors with matching asset names, normalized x and y, view front, side or three-quarter and action walk or turn. Use a prop only for a two-person transfer. Describe location, expressions, camera and pauses. Avoid real-person imitation and third-party characters.

## Asset request

Return a JSON object with prompt in English, orientation landscape or portrait and integer seed. Describe the environment, season, light and palette. Avoid insignia, identifiable people, readable lettering, simulated archive labels and claims that geography is exact. Submit the generated PNG and hash for manual approval.
