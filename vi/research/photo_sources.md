# Sources: photo (PHOTOGRAPHY / FINE ART)

All browsing ran in headless Chrome through Node + Playwright, using page loads and `context.request`. There were small delays between page loads.

## Domains visited, and how each was found

| # | Domain | How I found it | Used for | Viewed / selected |
|---|---|---|---|---|
| 1 | ryojiikeda.com | Brief starting point (Ryoji Ikeda). Went from the news page to the project pages datamatics, test pattern and supersymmetry | data-barcode-mono, dark-gallery-glow, lab-light-table | 23 / 8 |
| 2 | sugimotohiroshi.com | Brief starting point (Hiroshi Sugimoto). Went from the artworks index to the series pages: Seascapes, Mathematical Models, Drive-in, Abandoned Theater, Colors of Shadow, Lightning Fields, Theaters, Architecture, Diorama | graphite-horizon, long-exposure-screen, electric-discharge, chrome-object-still | 16 / 8 |
| 3 | carstennicolai.de | Brief starting point (Carsten Nicolai). The home page showed no images, so I opened the work pages (`?c=works&w=…`): unitape, abtastung wellenform, grau, chroma wellenform, tired light, formula, sekundenschlaf, layer, ray collector, tele | dot-matrix-light, graphite-waveform, chroma-waveform, ink-waveform-paper | 13 / 5 |
| 4 | metmuseum.org (collection API v1.1) | Brief starting point (Met open access). Searched public-domain photographs for Marey, Muybridge, moon, spectrum, Atkins cyanotype, microscope, Talbot | chronophoto-motion, sequence-grid-archive, astro-specimen | 16 / 4 |
| 5 | rijksmuseum.nl | Brief starting point (Rijksmuseum). Searched photogram, röntgenfoto (x-ray) and spectrum. Followed up "Fotogram van hand" and the x-ray results | photogram-silhouette, xray-photogram | 17 / 4 |
| 6 | lensculture.com | Brief starting point. The public search page for "still life" showed mixed covers. No login needed, but the results were mostly colour documentary | (none selected) | 13 / 0 |
| 7 | booooooom.com | Brief starting point. Searched still life, long exposure and photogram. The photogram search led to Bettina Koller's "Hyperarousal" post. The search page led to Alex Bex's photo-awards post | film-trace-longexp | 10 / 2 |
| 8 | collection.sciencemuseumgroup.org.uk | Followed outward from the museum and scientific-imagery idea, after Cooper Hewitt hit a Cloudflare wall. Searched oscilloscope, stopwatch and spectrum photograph | spectral-plate | 13 / 2 |
| 9 | commons.wikimedia.org (API) | Followed outward from the Met and Rijksmuseum spectrum, x-ray and chronophoto results to open scientific imagery. Searched Lichtenberg, Lissajous, star trails, punched card, typewriter typebars, graphite, ruler, low-key still life | typebar-macro, star-trail-time, punchcard-grid | 22 / 5 |

Blocked before I could view anything (see login_walls.txt): Unsplash, Pexels, Aesthetica, Cooper Hewitt, MoMA artist page, Edgerton Digital Collections, and reubenwu.com, which a Booooooom article led to.

## Totals
- Images viewed: 143. Each one went into a labelled contact sheet in `sheets/`, and I opened every sheet with the Read tool.
- Selected: 38 (score ≥11). All 38 are in `sel/01.jpg`–`sel/38.jpg`, sorted by total score.
- Another 13 images scored ≥11 but were dropped as near-duplicates or to keep the clusters balanced. Their notes in scores.csv say so.
- The largest cluster is data-barcode-mono: 5 of 38 (13%).

## Gaps (honest)
- I found no good "laptop still life minimal", "matte black texture" or contemporary low-key product still life. Unsplash and Pexels were walled, and Commons searches returned stock-like or off-topic results.
- The Ikeda and Nicolai images are installation photos. They work as art-direction references, not as assets to use directly.
