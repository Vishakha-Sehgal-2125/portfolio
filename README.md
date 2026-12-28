# Vishakha Sehgal, portfolio

A keyboard you can walk on. VISHAKHA has eight letters and the site has eight sections, so a blocky mini-me jumps from key to key and types her own name as you scroll.

Built with Vite, Three.js and GSAP. The character is modelled, rigged and animated in Blender with Python.

## Run it

```
npm install
npm run dev
```

## Change the content

| To change | Do this |
| --- | --- |
| Photo | Save it as `public/photo.jpg` (4:5) and change `portrait.webp` to `photo.jpg` in the "I am" section of `index.html` |
| Reviews | Add `{ quote, who }` or `{ image, alt }` to `reviews` in `src/content.js` |
| Projects, tools, skills | `src/content.js` |
| Sections, light effects, jumps | `STOPS` in `src/scene.js` |
| Public address | `vite.config.js`, or set `SITE_URL` when building |

## Rebuild the character

```
blender -b --factory-startup --python blender/rig.py -- mini.glb
npx gltf-transform optimize mini.glb public/mini.glb --compress meshopt --texture-compress false
```

## Check it

With `npm run build` and `npm run preview` running: `node scripts/test.mjs <image folder>` tests shortcuts, reduced motion, the no-3D page and speed. It uses Microsoft Edge.

Research and design direction: [docs/moodboard.md](docs/moodboard.md).
