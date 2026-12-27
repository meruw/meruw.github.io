# Handoff: the places behind the cat

State of the branch `home-places-wip` on 26 December 2026. Read `README.md` first for the rules and the test pages.
Where the two disagree about the places being repainted, this file is the newer one.

## In short

| Place | State |
| --- | --- |
| Glint lily | **approved**, with its entrance: do not touch |
| Lily cape | **approved** (few pale lilies, only the light moves) |
| Mirror rose | **approved** |
| Plume drift | **approved** (all 27 flowers of the photo, each measured against its own) |
| Dew peony | **approved**, with its entrance (fog and dew) |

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
- After a change raise `?v=NN` in `demo/magic.html` (now 131).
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

## Mirror rose: how it is made

`parts/next/mirror.js`. The photo is seen from under the water, looking up: the wood and a burnt gap of sun through the
surface, brown dark water below, roses almost burnt out, and the surface giving them back upside down, torn into bands.

- **The roses** (`ROSES`, `PAINTED`) are painted petal by petal, each after one of the picture: its outline, the way it looks,
  and how light every part of it is (rows from root to tip; over 1 is burnt by the sun, .3 is shade). Petals made by rules
  in 3D came out regular and pink, and were turned down twice. In `film.js` these are `extra` 4 to 7: a petal, a spot of
  ochre, the shade one leaves on another, a stamen. They are not lit: their light is painted, and the lens does the rest.
  A dark spot in the middle of the ochre makes the flower an eye. Coordinates are points of the picture (735x490), and
  `zz-twin`-like crops of both at the same place, with the mean colour of the same spots, are how they were matched.
- **We are under the water**, and the surface is over us: that has to be plain at first sight. Texture alone never did it. What
  does: the wood stands over the surface and is seen through it, the ripples begin where the surface comes near, the roses
  are given back upside down in it, shafts of light pass in front of the roses (`grade`), the roses are lit from above with
  the surface's light running over them (in `film.js`, only where there is `torn`), and bubbles and stalks.
- **The water is almost transparent, and has no colour of its own.** This is what the photo is about: "the original is almost
  transparent, the wood over the surface is seen well". A turquoise sea with sand and a net of light was clear water too, and
  was the wrong answer: it hid the wood. So: no veil, no window rim, no net, no fog over the wood; in the upper third it is
  nearly still and sharp (`cut_`, `much` in `torn`, `sw.xy`), then it goes to pieces, longer and longer, and near the line only
  clean dark is left (`haze`, which is nearly grey). The wood is no longer bent round a point overhead: that smeared it.
- **How it was checked:** a fresh pair of eyes was given the picture alone and asked where the viewer is. Worth repeating for
  any place with an unusual point of view.
- **The cat** stands in a little shade of its own (`air.js`, scene 26).
- **The ripples** (`ripple`, `torn`). Their shape was read off the picture, enlarged five times, after two tries that did not
  match (smooth waves with pale dashes; long level bands of light and dark). They lie side by side, all as thick, and
  slant about 12 degrees: down on the left, flat at the column (`line_.z`), up on the right. Each one carries what it shows
  a little to a side (`torn`), so an image keeps its shape and only its edges come out in teeth; near the line dark water
  shows between them and leaves a row of white strokes. The wood is cut into short, thin, sharp splinters over near black.
  Thick splinters read as confetti. `calm_` keeps the water quieter behind the cat.
  How strong they look depends on the light of the band more than on their contrast: with the same contrast as the picture
  but half its light they were "not noticeable enough". Where a rose goes in, its rings smooth the water (`wash_`).
- **The wood** (`GROVE`) is painted once, thousands of dabs, from far to near: haze, trunks, boughs, leaves, threads that hang.
  Leaves lit evenly look like wallpaper: `clump` gathers the light and leaves hollows, and the threads hang in curtains.
  The box is a fifth wider than the page, because `wood` draws the trunks together toward the top.
  Noise tinted green was turned down. Any place can do this: return `paint: { box, dabs }` from `scene`, with `back` as the
  ground. `burn_.xy` is the sun, and `burn_.z` turns on the smaller gaps to its right, which would fall behind the ears.
- **On the page** `scene(L)` has three layouts: wide, upright and phone. `pair` places a rose and its reflection; `at`
  leaves out whatever would fall behind the cat, unless it is `over`. On a phone the menu has words almost to the edge.
- `twin.html?n=mirror&T=50` gives a mean difference near 13.7. The number says little here: earlier versions had a better one and looked worse.

## Plume drift: how it is made

`parts/next/drift.js`. The photo is a pond seen from above at a slant: a pale sky lies in it, the wind breaks it, trees and a
black bank stand in it upside down, and 27 plumerias float with a wide glow.

- **The flowers** (`PLUMES`, `PLUME`). The first ones were a root, a tip and a width for each petal: paddles round a dot, and they
  were turned down. In the photo no petal is a paddle, so each is traced now: the points of one edge, of the other edge, and
  rows of light (one number, or edge, middle, edge). Coordinates are points of the picture (736x421). On top of the tracing,
  `light` adds what all of them share: the sun comes from behind and above (what stands up burns, what lies toward us does
  not), a crease down the middle, one edge that rolls; `full` (.34) fills the petal a little below its middle. An edge much
  lighter than the middle is a lip, and its light stays close to it.
- **Measured.** By eye the petals came out about a quarter too wide, which made all flowers alike. A test page then changed one
  number at a time (width, length, lean, taper, light, for every petal) and kept what brought each flower nearer to its own
  in the photo: the mean difference around a flower went from 17.9 to 12.8. The result is written into `PLUMES` itself.
  Hold the flowers still while measuring: afloat they move up to 1.4 points.
- **How they sit.** The dark under a flower is part of its own tile (kind 8), tight and just below it, plus a mist of its own
  light (kind 10) and, on the page, a faint reflection (`mirrored` floats). Without them the flowers hovered.
- **Their light.** Colours were measured at some eighty points of the photo and of ours (`zz-twin.html?pts=1`). The burnt parts are far
  above white, so the lens spreads them. `HAZY` keeps a few slightly out of focus. `fuzz` above .03 wipes out the folds.
- **At night** the place has a night of its own (`air.js`, scene 29): the water loses far more light than the flowers. Dimmed
  alike they went grey.
- **The sheet** (`back`, `TREES`): red is how much of a point is sky, green how much the wind roughens it, blue the warm
  light. It holds no colour: colours come later, in `water`.
- **The wind.** Five small waves, and over them the skin of the water: noise much longer than it is high, almost level. Where the
  sky ends it does not fade, the waves tear it into strips; on black, only a few flat glints in patches (`flock`). What failed:
  the same waves alone read as knitting, round noise as stone, warped noise as worms, slanted strokes as fur.
- **From the picture to the page** (`across`, `from_`, `to_`): the page is stretched so that the dark band of trees stands behind
  the cat and the black bank behind the menu. The words and the cat need no patch of shade. **All 27 flowers are on the
  page** (`group`): 15 were not enough, the picture is known by its crowd. It is smaller (about .65) and cut in groups; inside
  each the flowers keep the distances of the photo, and each group goes where there is room on its own side of the cat. In an
  upright window the upper half of the picture stands whole over the cat and the lower half before it. A phone gets a wreath,
  and seven fewer when it is short. `list` (top and bottom of the menu) comes from `needs` in `magic.js` for that.
- The ochre light of the photo read as a brown stain beside the cat, twice. On the page there is only a trace of it.
- `twin.html?n=drift` gives a mean difference near 6. The boughs of `TREES` are only in the photo's frame: on the page, squeezed,
  they looked like a bush stuck on the water, so only their dark is left.
- New in `film.js`: `grid` (more, smaller tiles), `painted` (no light maps for painted flowers), `from` on a float (`way_` in
  `arrive`), `spin_` and `grow_` (a flower that turns on the water and comes nearer), and painted kinds 8 (the dark under a
  flower) and 9 (its heart).

## Dew peony: how it is made

`parts/next/dew.js`. The photo is a wild garden at night, just after the rain: a shaft of cold light, a tangle of wet grass, and
peonies that burn where the light gets to them.

- **The peonies** (`PEONIES`, `PEONY`). The first version had a few broad pointed petals and read as paper lotuses. A peony is a heap of
  small ruffles, so it is painted ruffle by ruffle, those behind first: `ruff` is one, from its foot to its tip, and `crowd` many
  of them. Coordinates are points of the picture (735x490), and the light is written as it is going to be seen: 0 black, 1 white,
  over 1 burnt. `RAG` holds their colours. All 23 tiles of the picture are there, the small ones too.
- **The cloth** is `RUFFLE_F` in `film.js`, a program of its own (`ruffled: true` in the place), so the other places keep theirs as
  it was. Creases run together at the foot, and the edge is torn. Kind 11 has a burnt lip; kind 12 is softer, with finer folds.
- **Light comes in masses** (`LAMPS`). Without them all ruffles were alike and a flower looked like a hydrangea. A bright lip on every
  ruffle turned into a row of dots; broader petals with a weaker lip read as cloth.
- **The tangle** (`TANGLE`), about 20000 dabs on the painted sheet. What failed: long parallel strokes read as hair, straight ones
  as straw, strong colours as confetti. What works: short tufts whose neighbours lie together (`way`), each blade seen only here
  and there along its way, hollows between them (`hollow`, `clump`), veils of mist between layers, and grey rather than green.
- **The drops** (`DROPS`) are where the photo has them. Small ones gather round each bright one; large and even, they looked like beads.
- **Measured** with `zz-one.html?n=dew` (it keeps our picture alone) against the photo: mean light and spread around each flower and each
  patch of grass. The difference in number says little (12.6); the eye decides.
- **On the page** `scene(L)` keeps the frame of the photo whole on the left of the cat in a wide window. In an upright one the tangle
  goes down past the cat and the pink and white pair stands before its paws, with more grass round it (`more`). A phone gets the pair
  beside the menu. `group` moves flowers together, so they keep their distances, and `shade` keeps all of it away from the cat.
- It has its own softer shade behind the words, and its own night (`air.js`, scene 25).

## Every place has its own entrance

The first three all began the same way: closed buds, the sun comes in, they open. That was turned down as repetitive.
Now each has one gesture of its own, and the next places need another:

- Glint lily: the water lilies open with the sun. It is the only one that opens.
- Lily cape: nothing moves but the light, which comes over the sea before sunrise and gets to one lily after another.
  A gust was too chaotic, and one long breath with five petals was still "too much".
- Mirror rose: the roses fall into the water. One large rose first, alone; then two more, each in its own time. The others
  were there already (`STILL`, a luck below 0). Roses that only slid down, eight at a time, were "super underwhelming".

- Plume drift: the current brings the flowers. When the ring opens the place they are all there, up the stream and on their
  way; the stream parts around the cat like round a stone (`stream`), slows down, and leaves each where it belongs. A flower
  that goes with the water cuts no wake (that looked like scratches): it rocks, and leaves a thin ring each time (`wakes`).
  Meanwhile the wind dies down and the sky comes together in the water. Flowers that end side by side travel side by side
  (`LATE`), or they run into each other.

- Dew peony: fog and dew (`LIGHTS` in `dew.js`). The garden keeps still. It is dark and lies in a fog, all of it there, soft; the drops
  light up one by one, like the first stars, each with a halo in the fog; the fog thins and drifts off (`grade`), and where it
  has gone the drops are sharp and one sees the garden by their light. They were two entrances, and joining them was asked for.
  Turned down before: one drop that falls on the pink peony (too small); the garden squeezed to the ground by the rain and
  springing back ("like Looney Tunes"); and each head turning up about its neck ("now it looks odd"). The flowers are painted
  with their light on them: turned or carried, they are cut-outs. Do not move them more than the breath of air they have.
  In the dark, everything has to be dark: the mist, lit on its own, left a black hole in the sky where it was thin.

What makes the fall read as water, in `mirror.js`:

- **Speed.** It comes in fast, and the water takes its speed away at once (`sunk`, `sinks`): it sinks past its place and
  comes back slowly. `speed` draws its picture out along the way and sweeps its petals up; `above_` blurs it and breaks it
  while it is still over the surface. Both are set by `arrive` and read by the flower shader in `film.js`.
- **Air.** Each fall sheds 200 to 550 bubbles (`rise`): most at once, carried down a little, then up, the large ones
  first. `disc` from 3 to 4 is a bubble: a point when tiny, a glass rim and a crescent when large.
- **Rings** (`rings_`). The surface is a ceiling in perspective (`ceiling_`), so the rings are round on it and flat on the
  picture. They carry the wood and the reflections away with them, and hold sky on one side and dark water on the other.
  `calm_` keeps them quiet behind the cat.
- **Light.** Shafts come down where the surface breaks, and fade in about two seconds.

- **Details.** `falling` cuts the rose in two at the surface while it goes in: broken above it, clear below, with a line of
  light between. Drops are thrown up and come back as small rings, a few petals come off (tiles 11 and 12, `slim_` turns
  them over), beads of air stay on the rose and leave one by one, pollen comes out of its heart. `rise` says which is which
  by the whole part of `d.z`. Everything has to be over 6.4 seconds after the edge has gone by (`LAST` in `birth.js`).

The roses end where they are in the picture, at the same distances from each other: the column (an image, a tall rose, a
large one at its foot) has no gaps, and there is a lot of dark water round it. Squeezing the left side to fit everything
was turned down ("they are not in the same position"). The column stands left of the cat, because in the picture it is
exactly where the cat sits; what is at the right edge there is at the right edge here; what the cat or a word would cover
is left out. In a wide window the words of the menu reach .29 window heights.

Lily cape was chosen with few lilies on the page, pale and a little out of focus, with grass under each group (`few`).

It is done with `arrive`, GLSL inside a place: how far each flower still is from where it is going to be, how turned, and
how deep in the dark. It must return nothing once `young` is 0, and be almost nothing just before (`last.html` checks it).
`rise` does the same for glints that only live then, such as the bubbles. `dusk` is how dark the place is before its light, and `dawn` when that light comes.

## The shade of the cat

Places on film are there from the first moment, and so was the shade behind the cat: a faint disc on the sea of Lily cape
before there was any cat. In `air.js`, `cat_` now brings it with the cat, from the paws up, in every place on film.
Lily cape and Mirror rose share the softer shade behind the words and the cat, and each has its own night (`grade`).

## What was checked on this state

- After the changes to `film.js` for the fall, Glint lily is the same as before, point by point.
- Milliseconds per frame while a place begins, at 1440x900: Mirror 3.9 to 9.7 (Opal tide was 9.2 in the same run), Cape 4.6 to 7.4, Opal 4.1 to 7.3. Measured
  on the desktop computer only.
- Mirror rose does not flicker (`steady.html`), and was looked at with the menu at 850x995, 1440x900 and 375x812 (a phone's size, not
  a phone), at night, and opened from another place through a bubble.

- Plume drift: nothing jumps when its entrance ends, it costs the same as Opal tide in the same run (3.7 to 8.3 ms a frame), and
  its programs are ready in about 1 second. Looked at with the menu in the same three sizes and at night. Only its first version was looked at through a bubble.

- Dew peony: nothing jumps when its entrance ends, no flicker, it costs the same as Opal tide in the same run (3.6 to 8.8 ms a frame), and
  its programs are ready in about .9 seconds, sooner than the others. Looked at with the menu at 1440x900, 850x995 and 375x812, at
  night, opened from Opal tide through a bubble, and without the menu in ten more sizes. The other four places on film gave the
  same numbers as before.

Not checked: a real phone, and Mirror rose, Plume drift and Dew peony on the laptop, which is slower.

## A trap in `film.js`

`vary` decides how to send a list of numbers by its length: 9 are a matrix, 12 are four vec3, more than 12 are vec4. `hits_`
was cut from eight vec4 to three, which are 12 numbers, and the rings and the light of the fall were gone without an error.
The browser only warns. After changing a uniform, read the console's warnings too, and look at the fall again.

## How long a place takes to get ready

`zz-build`-like timing of the programs matters as much as the time per frame: loops over uniforms are unrolled by the
driver, and `noise` is written out every time it is called. Mirror rose needs about 2 seconds the first time, Glint lily .9.
`rings_` is worked out once per point for that reason. In `magic.js` the ring now waits for the place to be ready, up to
5 seconds after its moment; before, a slow machine could open it on black.

## Next

Every place is approved. What is left is to look at them on the laptop and on a real phone, and then to bring the demo to the live
site, which needs an explicit yes: `main` is what people see.
