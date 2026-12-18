# Hokusai companion: to do

## Facts to verify
- Dates: now 1830-33 everywhere, as on the Dulwich label for Kajikazawa. Other rooms' wall colours may differ from the sage used for the carousels.
- Prussian blue arrival date (1820s) and the Manga / One Hundred Views volume details.
- Oi details (what the exhibition said about current research).
- Right-to-left reading of the Great Wave (fishermen as protagonists, allegory of Edo-era view of the outside world). Still unconfirmed.
- Emblem matches on #40 (porter's pack) and #36 (saddle-cloth), moderate confidence.
- How many impressions survive, beyond the British Museum's "many hundreds" for the Great Wave.
- Hodogaya province (kept as Musashi).
- Hotspots: 24 prints now have them, positions checked against crops of the scans. Eyeball them in the viewer; open the site with ?hot=edit and click an image to read exact coordinates.
- Hotspot captions to confirm: #19 sawyer/frame, #21 roofers and kite, #39 dancer and sleeping children, #45 palanquin (my reading of the images, not gallery text).

- Timeline dates to confirm: marriage (1780s) and first wife's death (early 1790s) are approximate, from Wikipedia; 1804 Daruma, 1839 fire and c.1843 Obuse stay from Wikipedia too. Era boundaries are rounded from his name changes.

## Content
- Capture the room and hang order without a floor plan or a walk-through mode. Easiest: a short ordered list per room from memory, plus a few "moment" cards (Kunisada wall, dry garden, stamp station).
- Hotspots: 45 of 47 images (46 prints plus Blue Fuji) now have them. Still none for #4 and Blue Fuji, and the boy with the publisher's bundle in #39 (I could not identify him with confidence). Captions are my plain readings of the images; eyeball positions in the viewer.
- Name-card images for Sori (c.1795) and Hokusai (1798).
- Guardian review: host was blocked from here, fetch it by hand.
- Print credits: add the holding museum per image.

## Photos and permissions
- Blue Fuji photo from Dulwich: ask Dulwich press for permission, or keep it with credit. The print is public domain, the photograph is not necessarily.
- Personal gallery photos (e.g. the turtle) stay off the site.

## Repo and site
- Make the GitHub repo private if wanted (only the owner can do this).
- *.md files are excluded from the deployed site via .assetsignore.

## Added after the audit
- Kunisada triptych scan (British Museum 1907,0531,0.204, via Wikimedia Commons): reuse terms of that scan not checked. Check the Commons file page / BM terms, or swap in an open-licence image (for example the V&A impression).
- Per-image holding museum (Met / Rijksmuseum / LoC / AIC) is only given generally in "About this page"; add per-print credits if the source data can be matched.
- Social card (img/og.jpg) uses the Great Wave scan; regenerate if the title changes.

## Spanish version
- Built as an English/Spanish toggle (EN | ES pill in the header; the page is built once per language, so switching reloads). Spanish text lives in es.js (generated from my translation); the mechanism is i18n.js. Default follows the browser language; `?lang=en` / `?lang=es` force it.
- The translation is mine, not a native review: have a Spanish speaker read it, especially print commentary (data in es.js `data.prints`), hotspot captions, and the workshop steps.
- Open Graph / share-card text and the static page title are still English (link previews are not language-aware).
- Print titles use common Spanish renderings (La Gran Ola, Fuji rojo...); check against how the Spanish-speaking press names them.
