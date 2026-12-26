# Handoff: the places behind the cat

State of the branch `home-places-wip` on 25 December 2026. Read `README.md` first for the rules and the test pages.
Where the two disagree about the places being repainted, this file is the newer one.

## In short

| Place | State |
| --- | --- |
| Glint lily | done and liked, with its entrance |
| Lily cape | done, with its entrance and its own night; shown, and the next place was asked for |
| Mirror rose | **in progress**: close to its reference in the test page, not laid out on the home page yet |
| Plume drift | not started with the new method |
| Dew peony | still the first painted version, which was turned down; not part of the current plan |

The goal of this round: the places must reach the *feel* of four reference photos. What was agreed:

1. One lens for the four places: light that is not clipped, a wide glow, blacks lifted into mist, whites that burn.
2. Every place is painted from nothing. The photos are only looked at and compared with, never used.
3. No general darkening. Words fall on the dark part of each place, the cat's shade stays inside its outline, and its
   face does not change.
4. Order: Glint lily, Lily cape, Mirror rose, Plume drift. Each is shown beside its reference before the next begins.

Explain the approach before writing code. `main` is the live site: do not push there.

## Run it

```
cd workbench
python3 build.py next
python3 -m http.server 8765 --bind 127.0.0.1 --directory demo
python3 shot.py
```

- **Always build with `next`.** Plain `build.py` writes the old versions of these places over `demo/ident/wonders.js`.
- `shot.py` is only needed by the pages that keep pictures in `shots/`. Run it from `workbench`.
- After a change raise `?v=NN` in `demo/magic.html` (now 84).
- The references are not in the repository and must not be: put them in `demo/refs4/` as `mirror.png`, `cape.png`,
  `glint.png` and `drift.png` (`night.png` for Dew peony). The folder is ignored by git, and so is `shots/`.
- `twin.html` and `cost.html` load everything afresh. If `steady.html` says "Failed to fetch", reload it.

## How a place on film works

`parts/next/film.js` is the engine; its first lines explain the order of the work. A place is
`STAGES.name = { film: true, sky: PRINTED, sun, soft, low, blooms(), torn, water, grade, scene(L) }`:

- `blooms()`: up to 16 flowers or leaves, each a mesh of petals. They are lit many times and kept as pictures in one sheet.
  `opens` is how many seconds one takes to open; `fuzz` a constant blur; `much` how strong the sun and the sky are.
- `water`: the shader of everything behind the flowers. `grade`: a last change of colour, used for the night.
- `scene(L)`: where things go. `L.frame` is true in `twin.html`: then it must lay out the composition of the photo.
  Otherwise it is the home page: `L.cx, L.cy, L.S` are the cat, `L.slim` a phone. `dawn` is where the light comes from,
  when, and how fast it travels.
- Petal kinds: 0 petal, 1 stamen, 2 floating leaf, 3 stalk or small leaf. On a petal `extra: 1` is the lily of the cape
  and `extra: 2` the rose.
- GLSL refuses names with two underscores in a row.

New for Mirror rose, and harmless to the others:

- `torn`: GLSL with `vec4 torn(vec2 u)`, how the waves carry what is seen in the surface (across, up, light, whether it
  shows at all). The wood and every float with `above: 1` go through it, so both break in the same waves.
- `frill` on a petal: a waving edge. `low: 0`: the flower sits in the middle of its tile.

`demo/ident/air.js` puts the place behind the cat. Places on film have their own rules there for the shade behind the words
and the cat. Lily cape (scene 27) has a softer version of both, and is not dimmed at night because it has its own.

## Mirror rose: what is there and what is missing

`parts/next/mirror.js`. The photo is seen from under the water, looking up: the wood and a burnt gap of sun through the
surface, brown dark water below, roses almost burnt out, and the surface giving them back upside down, torn into bands.
Those bands are what gives it its feel.

Works: the wood, the light, the dark water, the torn reflections, the composition. `twin.html?n=mirror&T=50` gives a mean
difference of 16.6 (Lily cape 12.6, Glint lily 9.6). The step before the last one gave 16.1: it made the roses too pale.

Next, in this order:

1. **The roses.** They still read as round, layered camellias. In the photo they are loose: few broad petals, gaps in the
   outline, a hollow heart of deeper pink with a lip in front. Edit the `lobes` lists; try fewer inner petals.
   The stamens should be a soft yellow cloud, not a star. Bring back some pink (`#fbd3e0` at the tips, `much` near `[5.4, 1]`).
   The small roses are the large ones made smaller, and it shows.
2. **The right third** is too bright, and its reflections are too wide and unbroken.
3. **The stems** are too green and too even.
4. **The home page.** `scene(L)` places flowers only when `frame` is true, so there the page shows the wood and the water
   with no roses. They go round the cat and never behind the words; `clear(x, y)` is ready for that. See how `cape.js` does it.
   - The gap of sun (`burn_`) falls right behind the ears. It has to move: nothing bright behind the cat.
   - The shade behind the menu shows as a dark box with an edge. Give scene 26 a softer one in `air.js`, as scene 27 has.
5. **The entrance.** Planned: dim water, closed roses and a rough surface; the sun comes in, the water calms and the roses
   open. `dawn`, `opens` and the `stir` in `torn` are written, but it has not been judged with roses in it.
6. **The night**: `grade` is written, but not looked at.
7. Then 1440x900, 850x995 and 390x844 with the cat and the menu, `cost.html`, `steady.html` and `magic-still.html`.

## What was checked on this state

- Lily cape and Glint lily are the same as the approved pictures, point by point, in `twin.html` at `T=50`, after the
  changes made to the engine for Mirror rose. Their entrances were not watched again after those changes.
- `cost.html` at 1920x1080, milliseconds per frame: Mirror 8.5 (without roses), Cape 9.3, Glint 9.0, Opal 5.9.
  The machine was slower than in the earlier run, where Cape took 7.1, Glint 6.9 and Opal 5.0.
- Mirror rose opens on the home page and in `birth.html` without errors.
- In a background tab the places took more than 10 seconds to appear. Lily cape did too. It was not timed again in a
  tab in front.

Not checked: a real phone; opening Lily cape or Mirror rose from another place through a bubble; Opal tide and Rain lotus by
eye after the changes in `air.js`, which are meant to act only on places on film.
