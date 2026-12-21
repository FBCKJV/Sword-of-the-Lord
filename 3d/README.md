# Sword of the Lord 3D

First-person dungeon crawler built on the 2D game's verses, demons, difficulty
settings, sound, music and Verse Book. Open `3d/` from any web server; there is
no build step. The 2D game is untouched.

How it plays: follow the fish to an open Bible, read the verse, then face the
demon it belongs to and strike its words in order. Right words drive him back;
wrong words or delay cost a shield. The sealed gate asks where a verse is written.
Three depths, ending at Satan's throne.

| File | What to change there |
|---|---|
| `js/levels.js` | Maps (drawn in text), which demon and verse tier goes where |
| `js/duel.js` | Combat: speed, chaff, signature attacks |
| `js/marks.js` | The fish and cross trail |
| `js/dungeon.js`, `js/textures.js` | Stone, torches, gates, throne room |
| `js/creature.js` | Demon materials and animation |
| `js/game.js` | Player, menus, scoring, game flow |
| `tools/build-models.mjs` | The demon sculptures (`npm install && npm run sculpt`) |

To replace a demon with a better model, save it over `models/<name>.glb`. It
animates if its bones use the same names (`root spine chest neck head jaw`,
`armL foreL handL legL shinL footL` and the `R` versions), are unrotated at rest,
and it stands about 1.9 m tall facing +Z.

`?test` in the address exposes `window.__t` for automated play-testing.
