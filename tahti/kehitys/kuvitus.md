# Tahdin kuvitukset

Kuvat ovat kansiossa [public/teemat](public/teemat). Julkaisukomento kopioi ne sellaisinaan kansioon [tahti/teemat](../teemat). Alkuperäisen kuvan lähde on [morning.png](src/morning.png). Sen WebP-versio on häviötön.

## Lehtilogo

[Lehtimerkki](src/tahti.svg) perustuu Emilin piirrokseen ja viimeisen luonnossarjan vaihtoehtoon 2. Yläpalkissa kuvakkeen tumma tausta piilotetaan ja sävyt vaihtuvat teeman mukana. Kotinäytön kuvakkeessa on yhtenäinen tausta ja merkin ympärillä tilaa iOS:n pyöristyksille. Luo se tarvittaessa uudelleen Inkscapella kansiossa `tahti/kehitys` ennen komentoa `npm run julkaisu`.

```sh
inkscape src/tahti.svg --export-area=-5:-5:49:49 --export-background=#061c26 --export-background-opacity=1 --export-width=180 --export-filename=public/teemat/tahti-lehti-180.png
```

## Väritön

Tänään-sivun viisi mustavalkoista taustakuvaa on luotu ImageGenillä. Sävymallina olivat Emilin kuvat märästä havunoksasta. Alkuperäisiä valokuvia ei tallenneta tähän projektiin.

Kaikissa kuvissa on syvät varjot, toisistaan erottuvat hiilenharmaat pinnat, pieni syväterävyys ja muutama hopeanvalkoinen valokohta. Kuvasuhde on 3:1. Vasen puolisko jää tummaksi otsikkoa varten. Aihe sijoittuu oikealle, jotta se säilyy myös puhelimen rajauksessa. Pienessä näytössä Opas on kuvan vasemmalla puolella.

| Valinta | Tiedosto | Aihe |
|---|---|---|
| Kaste | `kaste.webp` | Pisarat kaarevan havunoksan kärjissä |
| Saniainen | `saniainen.webp` | Avautuvan lehden hopeinen reunavalo |
| Seitti | `seitti.webp` | Pienet pisarat kaarevilla seittilangoilla |
| Lumme | `lumme.webp` | Puoliavoin kukka ja sen heijastus metsälammen pinnassa |
| Aamusumu | `sumu.webp` | Joutsen ja sen vana usvaisella järvellä |

Täysikokoiset WebP-kuvat ovat 2172 × 724 px. Kuvanvalitsin käyttää kunkin kuvan 336 × 112 px versiota, jonka nimessä on pääte `-pieni.webp`. Jos lisäät kuvan, tallenna molemmat versiot kansioon `public/teemat` ja lisää nimi sekä tunniste tiedoston `src/theme.tsx` luetteloon `scenes`. Tarkista rajaus myös 320 px leveydellä.

## Maisemakuvien yhteinen ohje

Kolmen uuden kuvituksen teossa käytettiin ChatGPT:n sisäänrakennettua kuvageneraattoria (ImageGen). Kullekin annettiin alla oleva yhteinen ohje ja kuvan oma kuvaus. Julkaisussa käytetään pienennettyjä WebP-kuvia.

Use case: stylized-concept. A single full-bleed ultra-wide panoramic 3:1 Finnish landscape illustration, 2112 by 704 pixels. Original high-end Nordic travel poster in layered gouache and delicate screen print texture, lush, quiet, atmospheric, strongly designed silhouettes with fine evocative details. For a panoramic mobile app background. Bare illustration, absolutely no lettering, signage, watermarks, borders, people, frames or UI. Compose for a very wide horizontal crop. The principal motif sits at x=75%, y=48%, fully visible within the middle 56% of the height. The left 42% shows equally beautiful but darker, lower contrast scenery with depth and foreground framing. Both the left and right sides must have visual interest even cropped.

## Havu · havu.webp

A magical midsummer Finnish woodland at the golden hour after rain. Layered tall dark spruce trunks, slender white birch trunks, lush fern fronds and inviting mossy forest floor in cool deep evergreen, jade and chartreuse. Sunbeams from the upper right sweep through delicate pale sage mist behind the trees. A striking single small wild orange red fox, black ears, white tail tip, alert in elegant side profile looking right on a mossy ledge in the light at three quarters across. A winding narrow sparkling brook leads into the forest. Green dominates.

## Iltarusko · rusko.webp

The Finnish archipelago at a vivid warm late summer dusk. An elegant slim ivory lighthouse with a small red lantern room, warmly lit beacon and tiny red keeper's cottage sits on a rocky islet at the right third, backed by a soft pale apricot sun and sweeping luminous persimmon and dusty rose clouds. Layered silhouettes of low pine-topped granite islands, distant gulls, broad rippling mulberry purple Baltic sea streaked with beautiful long copper reflections beneath. Frame left with curved dark windswept pine branches on the rocks. Palette of rich dark aubergine plum, wine, mauve haze and coral.

## Revontulet · revontulet.webp

Silent Finnish Lapland in the blue hour on a clear winter night. Luxurious sweeping luminous ribbons of icy aqua, pale periwinkle and hints of lilac aurora borealis arc above layered snowy indigo fells and a deep valley. A solitary majestic ivory white wild reindeer with delicate branching antlers in side silhouette looking left on a snow ridge at three quarters across, perfectly readable against blue. Powder snow drifts, tiered dark blue snow-laden spruce forest framing the valley especially at left, a few tiny silver stars. Saturated midnight ultramarine and cobalt with glowing silver snow. Dark and serene.
