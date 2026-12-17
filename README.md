# PokeNotMon · Prismfall

[Play the opening chapter](https://sahlinkuykendall-lgtm.github.io/PokeNotMon/)

A star has fallen near Mossbrook. Choose one of three partners at Hazel’s observatory, battle Kai, and follow the music from the pond to Mirror Lake. Learn the three crystal melodies to meet a special companion. Visit Pip in the windmill after your first crystal for an optional upgrade.

## Controls

| Action | Mouse or touch | Keyboard |
| --- | --- | --- |
| Travel | Tap the ground, a person, or a building. Touch devices also have a directional pad. | WASD or arrows |
| Run | Hold B while moving | Shift or X |
| Dash | Tap Dash | F |
| Talk, read, select | Tap the person, dialog or A | Enter, Space or Z |
| Back | B or close button | X or Backspace |
| Field journal | Menu button | Esc or M |
| Guard | Tap when the marker enters gold | Enter in gold |
| Play a crystal | Repeat the shapes on the keys | 1, 2, 3 |

A successful guard halves incoming damage. To trigger **Echo**, land a move and then use a different damaging move. The gold label marks a 30% bonus. You can win without timed inputs.

The game remembers progress in your current browser. Continue uses your existing save. New Game asks before replacing it. Local files and the hosted page can have separate saves. On iPhone, open the hosted page in Safari and use Share → Add to Home Screen. Landscape is the default, with portrait available in Settings.

## Development

Serve the project directory with any static server, such as `python3 -m http.server 8080`, then open [localhost](http://localhost:8080). No package installation or compile step is required for the website.

- Run `node --test tests/*.mjs` with Node 22.13 or newer.
- Run `python3 tools/standalone.py ../PokeNotMon-Prismfall.html` to create a single offline copy.
- Update the asset list and cache version in `sw.js` when shipping a new version. GitHub Pages serves the root of the game branch.
- Keep future story plans in [PLAN.md](PLAN.md). The northern mountain is reserved for the next chapter.

`js/main.js` manages the game loop and saves. `js/camera.js`, `js/render.js` and `js/scenery.js` draw the angled world. `js/world.js` and `js/travel.js` handle motion and pathfinding. `js/prism.js` contains the crystal sequence. Packed WebP art in `art/` is shared by the world, menus, and battles through `js/art.js`.
