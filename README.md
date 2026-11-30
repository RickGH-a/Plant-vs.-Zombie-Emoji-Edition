# Plants vs. Zombies: Emoji Edition — modular Version 69

This ZIP is a file-organization conversion of the supplied `plants-vs-zombies-v69-ability-visuals.html`. Game logic, content, CSS rules, Tailwind CDN usage, and script order were preserved; embedded CSS and JavaScript were moved into separate files.

## Run

Open `index.html` in a modern browser. An internet connection is required for the existing Tailwind CSS CDN dependency. If your browser restricts local-file behavior, serve this folder with a simple local static web server and open the local address.

## Structure

- `index.html` — game markup and stylesheet/script references
- `src/css/` — original CSS blocks, separated in their original order
- `src/js/` — original inline JavaScript blocks, separated and loaded in their original order

No fusion mode, new recipes, gameplay changes, or refactoring were added.

## Endless Gene Splicer Mode (new)
Unlocked on the **World 3 map** after clearing stage 19 (or with `?endless=1` / dev cheat). A 🧬 **ENDLESS RIFT** portal appears on the map.

New files (loaded after `lag-fix.js`):
- `src/js/endless-abilities.js` – the 64 Universal DNA abilities + 6 archetype drivers (`window.EGA`)
- `src/js/endless-splicer.js` – run state, roster/reserve, swap/recall/move, Mutation Lab (merge to any level), drafts, relics, waves, save/resume, map portal
- `src/js/endless-tutorial.js` – interactive Endless tutorial (practice run; never touches saves/records)
- `src/css/endless-splicer.css` – HUD, roster bar, level badges, modals

Small hooks added to `main.js`: `plantProgress.endlessSplicer` is preserved by `normalizePlantProgress`, and sky sun / the base victory check are skipped while `window.__ENDLESS` is set.
Run save key: `pvz_v69_endless_splicer_run`. Meta record: `plantProgress.endlessSplicer`.


### Endless mode update
- Sun-producing plants (Sunflower, Twin, Primal, Sun-shroom) are removed from the mode; more sun per stage (500 start, 450+100/stage).
- Zombies can drop plant seeds mid-wave; they appear in the roster instantly.
- Gene tools (Lab/Recall/Move/DNA/Save & Quit) live in the right rail; Reset/Home are hidden.
- New `src/js/endless-fx.js` and `src/css/endless-fx.css`: merge, DNA, drop, wave, relic and stage effects with new sounds.
- The Endless menu has a **📘 Tutorial** button. The main Beginner's Guide now also covers Speed, zombie ability warnings, training lessons, later worlds and Endless.
