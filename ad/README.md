Film set for the Planted ads. It steps the real game (from the FBCKJV/planted repo, `GAME=<folder>`, by default `/home/user/planted`) frame by frame on a fake clock and renders the game's own sound.

There are four films: `main`, `youth`, `church` and `home`. Their lengths, hymns and addresses are in `SET` in `shoot.cjs`; the scenes are in `FILMS` in `film.js`.

`FILM=youth OUT=<folder> node shoot.cjs t 5 14` takes stills at those seconds.
`bash make.sh youth <folder>` renders the sound, films every frame at 1080x1920 and encodes `<folder>/planted-youth.mp4`.
