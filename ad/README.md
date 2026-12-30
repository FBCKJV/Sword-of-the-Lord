Film set for the Planted ads. It steps the real game frame by frame on a fake clock and renders the game's own sound.

`node shoot.cjs t 5 24` takes stills at those seconds. `node shoot.cjs a` renders `sound.pcm` (48 kHz stereo, 16-bit; turn it into `s.wav` with ffmpeg).
`bash make.sh` films every frame at 1080x1920 and encodes `planted-ad.mp4`. Make an empty `f/` folder first. Set `AD_URL=planted.fbckjv.app` to show the address.
