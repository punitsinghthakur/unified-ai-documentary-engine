# Untold Story V1.3.1 · रानीगंज

V1.3.0 पर पूरा upgrade patch लगाएँ। .github, src, scripts, tests, examples और stories सहित सभी बदलाव एक ही commit में रखें। केवल JSON पुरानी engine में नहीं चलेगी। अपनी custom scripts का backup रखें। Main पर push के साथ stories/*.json में बदलाव होने पर render अपने आप शुरू होगा।

Actions → Render Untold Story → Run workflow → stories/raniganj-part-01.json या all-raniganj चुनें। पहले Preview चालू रखें। पुराने all-bhopal और voice विकल्प भी उपलब्ध हैं। Auto में कहानी Microsoft Edge को भेजी जाती है। केवल runner पर आवाज़ बनाने के लिए kokoro चुनें।

एक ही वीडियो के लिए examples/raniganj-1989-2d.json को stories/raniganj-1989-2d.json पर कॉपी करें। अगर पुरानी पूरी JSON वहाँ है तो उसे बदलें। एक ही कहानी के duplicate renders बचाने के लिए combined version को examples में रखा है। Short sample के लिए examples/raniganj-preview.json को stories में कॉपी करें।

## Scene design
The 19 shots use environment coal_mine and a named mineView. See the combined example for the shot order. The mine is strict 2D. A mine_event action uses the end of the zero-based narration lineIndex, with an authored motion duration. The renderer holds back rising water, the escape, pump reveal, return flow, drilling, capsule descent, lifting, crane and last trip until their respective cues. Already established conditions can persist in subsequent shots. The pithead is the opening backdrop. These are schematic illustrations, not surveyed layouts, portraits or a literal headcount. The 320 ft annotation refers to reported mine depth. The blueprints are illustrative.

The full project archive includes a short Hindi Kokoro MP4 and a grid of all 19 compositions plus a second gallery frame for flood comparison under previews/V1.3.1. The small patch is for a complete V1.3.0 installation.
