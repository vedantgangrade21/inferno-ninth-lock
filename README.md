# INFERNO: THE NINTH LOCK

A browser-first, low-spec retro FPS. You are Lucifer, cast out and unsure what he did, descending nine circles to recover the Nine Locks.

A Dantean inferno reconstructed from biblical imagery, apocryphal traditions, classical mythology, and original dark-fantasy design.

## Play

Open `index.html` in a browser and click to capture the mouse. No build step, no assets, no internet needed.

- **WASD** move, **mouse** look in every direction (PgUp/PgDn/End also tilt and recentre), **click** fire, **1-5** weapons
- **Space** jump, **Shift** dash, **Q** Wrath Nova (unlocked as you progress)
- **Tab** minimap, **Esc / P** pause; walk over gold tablets to read lore

## Structure

- `index.html` — page, HUD and styles
- `data.js` — circles, bosses, lore, endings (all story content)
- `art.js` — procedural textures, sprites and weapon viewmodels
- `game.js` — game logic, AI, combat, menus, saving, software raycaster fallback
- `gl.js` — WebGL 3D renderer with full free look (used whenever WebGL is available)

Add `?debug` to the URL for cheat keys: F1 god mode, F2 kill regular enemies, F3 kill Wardens, F4 teleport to the boss arena.
