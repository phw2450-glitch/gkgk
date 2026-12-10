# FILM STILLS: sources

Browsing was done with headless Chrome via Playwright. Galleries were downloaded, low-key frames were pre-filtered by mean luminance, and the frames were viewed as numbered contact sheets of 400px tiles at 4×4. The 2001 contact sheet used 200px tiles. Every row in `scores.csv` was looked at. Viewed: 154. Selected: 39.

## Domains visited

| # | Domain | How I got there | Yield |
|---|---|---|---|
| 1 | **film-grab.com** | Brief starting point. I searched the site for the seed films: The Conversation, Blow Out, Her, Arrival, Ex Machina, The Social Network, Sound of Metal, Decision to Leave. From there I followed the same directors and DPs, and other films about listening, surveillance, terminals or sound: Berberian Sound Studio (sound studio, like The Conversation and Blow Out), The Lives of Others (surveillance listener), Zodiac (Fincher/Savides), The Insider (Mann's precise blue night), Michael Clayton and Tinker Tailor (Hoytema, from Her), Enemy and Blade Runner 2049 (Villeneuve, from Arrival), Parasite and Memories of Murder (Korean cinema, Hong Kyung-pyo), Gattaca and The Handmaiden. | 20 film galleries harvested, about 1,280 frames. 18 galleries were scored. The Handmaiden and Memories of Murder were harvested but not reviewed. 31 selected |
| 2 | **screenmusings.org** | Found while looking for a second login-free screencap archive. It has a cinematographer and colour index. The Her gallery duplicated film-grab, so I used 2001: A Space Odyssey: HAL's memory-module room and the planet limb shots, which fit the tile-grid and thin-line ideas. Full 1920px frames come from its /images/ path. | 8 scored, 2 selected |
| 3 | **theasc.com** (American Cinematographer) | Brief starting point (ASC articles). Site search led to the article "Universal Translator: Arrival" on Bradford Young (from Arrival) and the article "Zodiac: Cold Case File" (from Zodiac). | 7 scored, 1 selected |
| 4 | **stillsfrmfilms.wordpress.com** (Stills From Beautiful Films) | Searched for a curated still blog that needs no login. Its own search found The Social Network (a different frame set from film-grab), Moon (Duncan Jones, a lunar base computer) and TRON: Legacy (data walls). | 15 scored, 4 selected |
| 5 | **themoviedb.org** (TMDB backdrops) | Used as a login-free substitute for Letterboxd backdrops, which were blocked. I searched for Korean cinema: Decision to Leave and Burning (Hong Kyung-pyo, from Parasite). | 6 scored, 1 selected |
| 6 | **evanerichards.com** | Brief starting point. The archive has been taken down (post "All Good Things..."), so it has no images. | 0 |
| (7) | flim.ai, koreanfilm.or.kr (KoBiz), kmdb.or.kr | flim.ai: the search is behind a login. KoBiz and KMDb: the search runs in JS and returned no film pages headless. I did not pursue them further. | 0 |

## Login walls and blocks
See `login_walls.txt`. In short:
- flim.ai search requires login, and ShotDeck is behind Cloudflare and paid access.
- Criterion, Letterboxd, cinematography.com and IMDb returned 403 bot challenges.
- movie-screencaps.com showed a bot verification page.

## Notes for the lead
- 31 of the 39 selected frames come from film-grab, so the source spread is uneven. film-grab simply had the best coverage of the target films without a login.
- The clusters are fine-grained on purpose. The largest is 4 of 39, about 10%.
