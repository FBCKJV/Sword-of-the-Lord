Film set for the Planted ads. It steps the real game (from the FBCKJV/planted repo, `GAME=<folder>`, by default `/home/user/planted`) frame by frame on a fake clock and renders the game's own sound.

There are four films: `main`, `youth`, `church` and `home`. Their lengths, hymns and addresses are in `SET` in `shoot.cjs`; the scenes are in `FILMS` in `film.js`.

`FILM=youth OUT=<folder> node shoot.cjs t 5 14` takes stills at those seconds.
`bash make.sh youth <folder>` renders the sound, films every frame at 1080x1920 and encodes `<folder>/planted-youth.mp4`.

**Widescreen film.** `bash make-long.sh <folder>` films seven scenes (`l1` to `l7` in `shoot.cjs` and `film.js`), each with its own hymn, and joins them into `<folder>/planted-long.mp4` at 1920x1080. `stage.html` is the backdrop, phone and captions; the real game runs inside the phone.

**Tall versions.** `TALL=1 bash make-long.sh <folder>` films the same seven scenes at 1080x1920. `TALL=1 bash make.sh short <folder>` films a 58-second cut in one take, short enough to send in an Instagram message.
