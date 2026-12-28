# Moodboard and direction

28 Dec 2026. "Read" means the page or its search summary was read. "Not opened" means it is a lead that still needs a proper look.

## References

| Reference | What I take from it | Status |
| --- | --- | --- |
| [Bruno Simon, folio 2025](https://bruno-simon.com/) and its [Awwwards page](https://www.awwwards.com/sites/brunos-portfolio) | A portfolio can be a place with one toy-like idea. The toy is the memory. | Summary read |
| [Martin Laxenaire, "Self Doubt and the Quest for Fun"](https://tympanus.net/codrops/2025/10/06/self-doubt-and-the-quest-for-fun-how-i-ended-up-turning-my-portfolio-into-a-game/) | Fun is a UX decision, so there must always be a plain way through the content. | Intro read |
| [Brice Deguigne '26](https://tympanus.net/codrops/2026/11/25/brice-deguigne-3d-portfolio/) | 3D portfolio run as one continuous simulation, no hard cuts. | Not opened |
| [Emotion Agency, "a single world"](https://tympanus.net/codrops/2026/12/18/emotion-agency/) | One world for the whole site. Sections are places in it. | Not opened |
| [GSAP-driven shader uniforms](https://tympanus.net/codrops/2026/05/06/from-shader-uniforms-to-clip-path-wipes-how-gsap-drives-my-portfolio/) | One timeline drives one number, the shader does the rest. I use this for lighting changes. | Summary read |
| [QMK RGB Matrix effects](https://docs.qmk.fm/features/rgb_matrix) | Real keyboard effects: breathing, pinwheel, pixel rain, jellybean raindrops, reactive. One per section. | Summary read |
| [GMK Momo Yume keycaps](https://apos.audio/products/gmk-momo-yume-keycap-set) | Pastel caps with small sublegends under the main letter. | Summary read |
| [Voxel hipster with glasses](https://www.cgtrader.com/3d-models/character/other/voxel-hipster-adventurer-character) | Square glasses and big shoes keep a blocky character readable when small. | Summary read |
| [Josh Comeau, squash and stretch](https://joshwcomeau.com/animation/squash-and-stretch) | Wind-up, stretch, squash, settle. | Summary read |
| [Don McCurdy, emission and bloom](https://www.donmccurdy.com/2024/04/27/emission-and-bloom/) | Emissive does not glow by itself. I fake glow with cheap additive sprites so phones stay fast. | Summary read |
| [Naresh Khatri's 3D portfolio](https://github.com/Naresh-Khatri/3d-portfolio) | **What to avoid.** A 3D keyboard with skill logos on keycaps is already a widely copied template. | README summary read |

## Three directions

### 1. She types her name (chosen)
VISHAKHA has 8 letters and the site needs 8 sections. Mini-me jumps V, I, S, H, A, K, H, A, and by the end of the page she has typed her own name.
- **Look:** deep plum desk, warm cream keycaps, soft light leaking up between them. Cream picks up every colour.
- **Light:** each section owns one real keyboard effect, so a new section is a new mood.
- **Jumps:** the key she lands on sinks, and a ripple of light runs out from it.

### 2. Daylight desk
Bright, flat colour. Each landing floods the page with that keycap's colour. Cheerful and quick to load, but the RGB idea nearly disappears in daylight.

### 3. Under the keys
She falls through the key into the switch, and each section sits inside the machine. Most cinematic, but slow for a recruiter with thirty seconds, and weak on phones.

### Why 1
It needs no explaining, it cannot be reused by anyone with a different name, and it gives the lighting a job.

## The keys

| Key | Section | Light effect |
| --- | --- | --- |
| V | Vishakha (hero) | Gradient wave |
| I | I am | Breathing |
| S | Shipped (why you need me) | Ripple |
| H | Handy tools | Reactive |
| A | Abilities | Colour rows |
| K | Kind words | Raindrops |
| H | Highlights | Pinwheel |
| A | Ask me | Every key lit |

## Stack
Vite, plain Three.js, GSAP. The content is real HTML, so it is searchable, accessible and still there if 3D fails. No React: this is one scene and one page.
