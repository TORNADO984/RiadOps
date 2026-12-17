# Demo imagery and fonts

The public experience in `public/nour/` uses original Higgsfield generations for this fictional hotel. Seedream 5.5 produced the architectural photographs, including three grids cropped into twelve room views. Seedance 2.5 generated three five-second clips using the courtyard, aerial and Suite Ambre images as references. The films and photographs are artistic interpretations of the Three.js spaces.

The Riad Nour tour in `public/nour/tour/` uses additional Higgsfield Seedream 5.5 images. Each numbered WebP is a room panorama. Four companion photographs per room were cropped from coordinated contact sheets. The courtyard panorama is named `patio.webp`. Both public and staff routes share these illustrative assets.

Higgsfield also produced twelve night panoramas in `public/nour/night/` and twelve sets of four panoramic viewpoints in `public/nour/spaces/`. The numbered suffixes 1–4 correspond to the bedroom, bath, salon and outdoor or window view. The viewer changes the lighting of these four viewpoints and the courtyard at runtime. The room overview switches between separate morning and night images.

The 72 grids in `public/nour/depth/` store relative depth as 192 × 96 unsigned bytes per panorama. The optional offline script `scripts/room-depth.py` computes them from the existing images with Depth Anything V2 Small. The model weights stay outside the app. The browser fetches only the grids needed for the current room.

Built-in OpenAI image generation created the older Riad Nour demo images in `public/images/`. They depict illustrative spaces. No externally sourced photography or third-party photo attribution is included. The application labels these images in context and only shows the room illustrations in the explicit demo. Private operational photos sit outside the public assets directory.

- **Courtyard** — public/images/courtyard.webp and courtyard-small.webp. Prompt: “Wide 3:2 real editorial travel photograph of a refined heritage Moroccan riad courtyard in Marrakech, photographed from eye level, view toward a central scalloped arch and warm glowing wooden doorway, broad carved cream plaster arcades, aged sand and peach limewash, tall date palms and lush greens, small emerald zellige fountain, sunlit architecture with soft morning shadows, quiet luxurious real hotel architecture, sophisticated architectural photography, warm analogue colors, sharp organic textures, no people, no text, no borders. All crop areas useful, central subject.”
- **Bedrooms** — public/images/suite-rose.webp and suite-olive.webp. Prompt: “Landscape editorial interiors photography diptych with two equal rectangular photographs edge-to-edge, exact hard vertical center division, no border. Left half: refined Marrakech riad suite bedroom in warm rose limewash, an arched plaster recess above the bed, cream linen, muted olive throw, artisanal brass lamps, quiet natural daylight. Right half: another Moroccan riad room with carved plaster arch, white bed linen, soft olive walls and plush terracotta textiles. Authentic boutique hotel, organic texture, daylight, no people, no letters, both scenes separate with a clear middle edge for cropping.”
- **Terrace** — public/images/terrace.webp. Prompt: “Real editorial hospitality photograph, landscape 3:2 framing. A tranquil rooftop terrace of a heritage Marrakech riad, soft terracotta parapet with scalloped arch niches, low built-in cream benches and earth-toned cushions, traditional green zellige side table, potted olive tree, muted distant medina rooftops in late afternoon sun. Warm analogue travel photography with natural colors and expressive texture, no people, no text or watermark.”
- **Amber suite** — public/images/suite-ambre.webp. Prompt: “Photorealistic editorial interior photograph for a premium Moroccan riad room gallery. A distinctive amber and cedar suite in Marrakech: hand-carved cedar canopy bed, warm ochre tadelakt, brass lanterns, low upholstered seating, patterned zellige bath niche visible through an arch. Natural late-afternoon light, authentic Moroccan craft, lived-in but immaculate, rich material texture, elegant restrained styling, architectural photography, wide horizontal composition, no people, no logos, no lettering.”
- **Majorelle suite** — public/images/suite-majorelle.webp. Prompt: “Photorealistic editorial interior photograph for a premium Moroccan riad room gallery. A distinctive cobalt blue Majorelle-inspired guest suite in Marrakech: geometric blue zellige wall, pale limestone floor, white linen king bed, deep indigo velvet cushions, arched opening to a small private courtyard, delicate brass lamps, contemporary Moroccan furniture, morning sun and crisp shadows. Authentic craftsmanship, sophisticated high-end architecture photography, wide horizontal composition, no people, no logos, no lettering.”
- **Garden suite** — public/images/suite-jardin.webp. Prompt: “Photorealistic editorial interior photograph for a premium Moroccan riad room gallery. A distinctive green botanical rooftop suite in Marrakech: sage and olive tadelakt walls, woven cane bed headboard, cream linen, leafy plants, floor-to-ceiling arched glazed door opening to a private roof terrace with Marrakech rooftops, small carved wood tea table, emerald and cream zellige bathroom glimpsed beyond. Soft golden morning light, exceptional authentic Moroccan craft, restrained luxury, architectural photography, wide horizontal composition, no people, no logos, no lettering.”
- **Rose bathroom** — public/images/bath-rose.webp. Prompt: “Photorealistic editorial architecture photograph of a luxurious private bathroom inside a Marrakech riad suite. Dramatic rose-colored tadelakt walls, hand-cut turquoise and cream zellige floor, deep stone soaking tub, carved brass taps, large arched mirror with aged brass frame, white towels and warm lantern light, intimate authentic Moroccan craft and careful material detail. Wide horizontal composition, no people, no logos, no lettering.”

Newsreader, Manrope and Noto Sans Arabic are self-hosted through Fontsource under the SIL Open Font License. The installed packages include their license files. Icons are from Lucide under the ISC license. The RiadOps arch mark is original to the application.

## 3D room models

The courtyard, cutaway floors and twelve interiors are original procedural illustrations made for RiadOps. The floor views simplify the furniture to keep the room numbers and shared spaces legible. Room dimensions, plans and service areas are illustrative. The atlas uses live room records and matches cleaning items and maintenance tickets by their descriptions.

Design research included Moroccan materials and architectural details from [Royal Mansour Marrakech](https://www.royalmansour.com/en/marrakech/riads/) and operational state labels from [hotelkit Housekeeping](https://hotelkit.net/products/housekeeping/). The navigation and room models were designed for RiadOps.

## Riad Nour courtyard and galleries

The built-in OpenAI image generator created the courtyard and five contact sheets. The four quadrants of each sheet were cropped and encoded as individual WebP files. The file lists follow reading order from top left to bottom right. The gallery also reuses the original Ambre, Majorelle and Rose bedrooms and the Rose bathroom. The generated illustrations are independent of the live 3D models.

### Courtyard

[public/images/riad-nour.webp](public/images/riad-nour.webp)

```text
Create a single exceptional ultra wide cinematic 2.5:1 architectural photograph for the full-width hero of a luxury Marrakech riad. A big, sumptuous, symmetrical rose-terracotta Moroccan palace riad seen very low from one end of its long turquoise swimming pool in a lush inner courtyard. The pool reflects the architecture and fills the lower third with exquisite glints and realistic ripples. A magnificent two storey U-shaped terracotta facade wraps around the pool, with a double-height hand-carved monumental keyhole arch in the center and colonnades of many smaller ivory-trimmed Moorish horseshoe arches, intricately carved cedar doors, balconies with wrought brass railings, emerald tile cornices and two setback rooftop pavilions with green glazed hip roofs. Tall date palms framing left and right, cascading bougainvillea, large leafy banana trees, olive trees, dreamy caramel-pink walls, cream stone paving, elegant ivory parasols and white cushioned teak loungers flanking the pool. Late afternoon golden directional sunlight, warm highlights, long palm shadows, bright clear soft blue sky. Exquisite photorealistic boutique hotel editorial, eye-level 24mm lens. Strong central vanishing point looking straight down pool. Deeply inviting, luxurious yet calm, actual textured materials, no people, no lettering, no borders, no watermarks. Keep the building centered with some sky and pool for vertical cropping.
```

### Gallery sheet 1

- [public/images/suite-safran.webp](public/images/suite-safran.webp)
- [public/images/bath-safran.webp](public/images/bath-safran.webp)
- [public/images/suite-cedre.webp](public/images/suite-cedre.webp)
- [public/images/bath-cedre.webp](public/images/bath-cedre.webp)

```text
One beautiful 3:2 landscape editorial hotel photography contact sheet, perfect 2 x 2 grid. FOUR separate full bleed horizontal 3:2 photographs in four EXACTLY EQUAL quadrants aligned at center horizontally and vertically. Zero margins, no gutters, no white borders, no text anywhere, no people. Independent architectural photographs of a highly luxurious Moroccan riad in Marrakech, authentic materials, richly textured and refined artisan details. Warm directional daylight, true natural photographic colors, boutique resort magazine style. Keep all important subjects within their quadrants.
Upper left: Chambre Safran: two SINGLE twin beds, saffron ochre blankets and ochre plaster, olive arched alcoves, ornate brass pendants, bright day.
Upper right: A warm ochre and muted olive tiled walk-in shower with Moroccan arch, brass rail, circular mirror, and marble washbasin.
Lower left: Suite Cèdre: bed seen sideways, exquisite dark cedar frame, sage silk bedspread and striking soft sage-green walls, private central orange tree courtyard garden through huge arch.
Lower right: A sage-green sunlit soaking bathroom with a freestanding copper tub looking out to a private orange tree courtyard, pale green glazed tile floor.
```

### Gallery sheet 2

- [public/images/suite-jasmin.webp](public/images/suite-jasmin.webp)
- [public/images/bath-jasmin.webp](public/images/bath-jasmin.webp)
- [public/images/bath-ambre.webp](public/images/bath-ambre.webp)
- [public/images/bath-majorelle.webp](public/images/bath-majorelle.webp)

```text
One beautiful 3:2 landscape editorial hotel photography contact sheet, perfect 2 x 2 grid. FOUR separate full bleed horizontal 3:2 photographs in four EXACTLY EQUAL quadrants aligned at center horizontally and vertically. Zero margins, no gutters, no white borders, no text anywhere, no people. Independent architectural photographs of a highly luxurious Moroccan riad in Marrakech, authentic materials, richly textured and refined artisan details. Warm directional daylight, true natural photographic colors, boutique resort magazine style. Keep all important subjects within their quadrants.
Upper left: Chambre Jasmin: ivory daybed with white muslin drapes and white limewash carved scalloped arches, romantic small indoor jasmine garden, serene.
Upper right: An all-white tadelakt shower nook with scalloped arches and potted jasmine, delicate brass lamps and porcelain vanity.
Lower left: Suite Ambre private bathroom, warm honey golden amber walls and dark cedar latticework, square sunken plunge bath clad in dark emerald and ivory mosaic zellige.
Lower right: Suite Majorelle stunning cobalt blue and white zellige hammam with a round sunken spa bath and pierced metal lamps, serene geometry, warm light.
```

### Gallery sheet 3

- [public/images/suite-zellige.webp](public/images/suite-zellige.webp)
- [public/images/bath-zellige.webp](public/images/bath-zellige.webp)
- [public/images/suite-atlas.webp](public/images/suite-atlas.webp)
- [public/images/bath-atlas.webp](public/images/bath-atlas.webp)

```text
One beautiful 3:2 landscape editorial hotel photography contact sheet, perfect 2 x 2 grid. FOUR separate full bleed horizontal 3:2 photographs in four EXACTLY EQUAL quadrants aligned at center horizontally and vertically. Zero margins, no gutters, no white borders, no text anywhere, no people. Independent architectural photographs of a highly luxurious Moroccan riad in Marrakech, authentic materials, richly textured and refined artisan details. Warm directional daylight, true natural photographic colors, boutique resort magazine style. Keep all important subjects within their quadrants.
Upper left: Chambre Zellige: two separate twin beds with striking jewel peacock teal blankets and hand-cut turquoise mosaic tile headboards, colourful geometric pattern, white arches.
Upper right: A bathroom featuring an elaborate floor to ceiling peacock teal zellige walk-in shower, brass fittings, beautiful light.
Lower left: Suite Atlas: elegant raised platform bedroom with Berber black and ivory geometric rug, dark wood beams, white sculptural fireplace, steps down to a private patio.
Lower right: A lofty contemporary plaster bathroom with bold black and ivory patterned tiled bath, dark beams, aged brass lanterns, dramatic lighting.
```

### Gallery sheet 4

- [public/images/suite-oud.webp](public/images/suite-oud.webp)
- [public/images/bath-oud.webp](public/images/bath-oud.webp)
- [public/images/suite-neroli.webp](public/images/suite-neroli.webp)
- [public/images/bath-neroli.webp](public/images/bath-neroli.webp)

```text
One beautiful 3:2 landscape editorial hotel photography contact sheet, perfect 2 x 2 grid. FOUR separate full bleed horizontal 3:2 photographs in four EXACTLY EQUAL quadrants aligned at center horizontally and vertically. Zero margins, no gutters, no white borders, no text anywhere, no people. Independent architectural photographs of a highly luxurious Moroccan riad in Marrakech, authentic materials, richly textured and refined artisan details. Warm directional daylight, true natural photographic colors, boutique resort magazine style. Keep all important subjects within their quadrants.
Upper left: Chambre Oud: sumptuous dark carved cedar alcove bedroom, dark burgundy sheets, ochre velvet armchair, Moorish intricate architectural details, luxurious mood.
Upper right: Deep rich burgundy and amber ochre intimate square hammam bath with dark carved cedar window shutters and warm lanterns.
Lower left: Chambre Néroli: airy white timber and pale powder blue bedroom with daybed facing a lush orange-blossom rooftop garden terrace, bright daylight.
Lower right: Powder blue bathroom shower, soft sky blue handmade Moroccan tiles, white timber shutters, pale marble sink overlooking an orange blossom garden.
```

### Gallery sheet 5

- [public/images/suite-menthe.webp](public/images/suite-menthe.webp)
- [public/images/bath-menthe.webp](public/images/bath-menthe.webp)
- [public/images/suite-cannelle.webp](public/images/suite-cannelle.webp)
- [public/images/bath-cannelle.webp](public/images/bath-cannelle.webp)

```text
One beautiful 3:2 landscape editorial hotel photography contact sheet, perfect 2 x 2 grid. FOUR separate full bleed horizontal 3:2 photographs in four EXACTLY EQUAL quadrants aligned at center horizontally and vertically. Zero margins, no gutters, no white borders, no text anywhere, no people. Independent architectural photographs of a highly luxurious Moroccan riad in Marrakech, authentic materials, richly textured and refined artisan details. Warm directional daylight, true natural photographic colors, boutique resort magazine style. Keep all important subjects within their quadrants.
Upper left: Penthouse Menthe. Grand indoor-outdoor rooftop penthouse suite seen from inside the elegant bedroom. Soft mint silks and pale green plaster. Panoramic folding doors to an emerald private infinity plunge pool with pergola, L shaped linen salon and lush plants, Marrakech skyline.
Upper right: An expansive private rooftop bathroom in mint green marble and emerald zellige, huge arched mirror, walk-in shower with views of a private plunge pool through an arch, warm sunlight.
Lower left: Penthouse Cannelle. Luxurious panoramic open plan bedroom and expansive salon with cinnamon silk and terracotta plaster, broad arched doors to rooftop dining terrace with ivory parasol overlooking Marrakech at sunset.
Lower right: Stunning circular spa bath in copper rose and cinnamon tadelakt penthouse with an ornate carved arch, overlooking a private dining terrace with parasol and Marrakech at golden hour.
```
