# Vishakha Sehgal, portfolio

A black page lit like a gaming laptop. As you scroll, five versions of her step out from behind her: the one who codes, the robot she builds, the boss, the rider and the nerd.

Built with Vite, GSAP and Three.js. The people are made, dressed, posed, lit and rendered in Blender with Python.

## Run it

```
npm install
npm run dev
```

## Change the content

| To change | Do this |
| --- | --- |
| The hero people and their words | `cast` in `src/content.js` |
| Projects, tools, skills, extras | `src/content.js` |
| Reviews | Add `{ quote, who }` or `{ image, alt }` to `reviews` in `src/content.js` |
| About text, numbers, timeline, contact | `index.html` |
| Colours | The first lines of `src/style.css` |
| Public address | `vite.config.js`, or set `SITE_URL` when building |

## Rebuild the people

`blender/people.py` renders the frames (its first lines say what it needs). `python blender/pack.py <OUT>/seq` turns them into the files in `public/cast`.

## Check it

`npm run build`, then `node scripts/test.mjs` (or one part: `sizes`, `phones`, `jump`, `modes`, `links`, `speed`). `node scripts/still.mjs` remakes the share picture. Both use Microsoft Edge.

## Credits

- Human generator: [MPFB](https://static.makehumancommunity.org/mpfb.html), MakeHuman Community. Skins, hair, suits, glasses, gloves and helmet are CC0 community assets.
- Race suit by Elvaerwyn (elvs) and wireless headset by punkduck, MakeHuman Community, [CC BY](https://creativecommons.org/licenses/by/4.0/). Both recoloured, and logos removed from the suit.
- Typeface: Saira, SIL Open Font License.

Design direction: [docs/moodboard.md](docs/moodboard.md).
