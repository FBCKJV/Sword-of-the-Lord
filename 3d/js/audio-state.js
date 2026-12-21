// The 2D game's sound.js / music.js read these two flags from core/state.js.
// index.html's import map points that import here, so both games share one
// score without the 3D page needing the 2D game's canvas and DOM.
export const state = { soundEnabled: true, musicEnabled: true };
