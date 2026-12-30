# Planted
Phone games for memorizing King James Bible verses. Plain files, no build: serve the folder with any web server.

- **Verse Beat** is played in rounds of four verses that walk through the KJV Bible app's packs in order (Foundation, Wisdom, Prophets, Psalms). Rounds get faster, the wrong words get closer, and the help at the top fades. `hard()` and `helpAt()` in `game.js` set this.
- **Verse Trail** draws a path through one verse. Each tree has five stages and asks for water after 1, 3, 7 and 30 days.
- **Chapter Climb** lays a whole chapter as one scrolling trail. `CLIMB` in `game.js` sets the three speeds; `node build-chapters.cjs /path/to/KJVBible` makes both `chapters.js` (the suggested ones) and `bible/` (every book, fetched when picked). `TIERS`, `STILL`, `HEARTS` and `PTS` set the streak rewards.
- A theme opens when every verse in the one before has been finished in either game.

Files: `art.js` every drawing, as SVG, `game.js` games and orchard (progress is in localStorage under `planted`), `music.js` hymns as notes played live, `verses.js` made by `node build-verses.cjs /path/to/KJVBible`, `sw.js` offline play.
