# Sword of the Lord 3D

First-person dungeon crawler built on the 2D game's verses, demons, difficulty
settings, sound, music and Verse Book. This is the site's main page (`/index.html`);
there is no build step. The original 2D game is in the git history.
**Bump `VERSION` in `/sw.js` on every deploy** or players keep the old files.

How it plays: follow the fish to an open Bible, read the verse, then face the
demon it belongs to and strike its words in order. Right words drive him back;
wrong words or delay cost a shield. The sword stays sheathed until a demon bars
the way and the player draws it. While the verse is being struck the demon
attacks: fiery darts (tap to quench), and one trick of his own: the hound leaps,
the wraith snatches the words away, the bone guard hides behind a shield, the
fiend scatters the words, the dervish veils them, and Satan does all of these.
Timings are in `ATTACKS` at the top of `js/duel.js`. The sealed gate asks where a verse is written.
Three depths, ending at Satan's throne.

| File | What to change there |
|---|---|
| `js/levels.js` | Maps (drawn in text), which demon and verse tier goes where |
| `js/duel.js` | Combat: speed, chaff, signature attacks |
| `js/armour.js` | The armour of God: verses, benefits, 3D pieces |
| `js/marks.js` | The fish and cross trail |
| `js/dungeon.js`, `js/textures.js` | Stone, torches, gates, throne room |
| `js/creature.js` | Demon materials and animation |
| `js/scores.js` | Top scores (Firebase) |
| `js/game.js` | Player, menus, scoring, game flow |
| `tools/build-models.mjs` | The demon sculptures (`npm install && npm run sculpt`) |

To replace a demon with a better model, save it over `models/<name>.glb`. It
animates if its bones use the same names (`root spine chest neck head jaw`,
`armL foreL handL legL shinL footL` and the `R` versions), are unrotated at rest,
and it stands about 1.9 m tall facing +Z.

On localhost, `?test` in the address exposes `window.__t` for automated play-testing.
