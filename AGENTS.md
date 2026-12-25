# 1st Person Chess: start here

Chess seen only through the eyes of your pieces, against Stockfish, in three.js. Players' guide: [README.md](README.md).

| Task | File |
|---|---|
| The game, camera and screen | `index.html` |
| Chess rules | `rules.js` |
| Rooms, boards and pieces | `sets.js` (first four worlds, loader), `worlds.js` (the 15 new worlds), `figures.js`; rules in [SETS-SPEC.md](SETS-SPEC.md) |
| Buttons and layout | [UI-SPEC.md](UI-SPEC.md) |
| Fit a downloaded model for the game | `tools/prep.py` with `tools/worlds.json`; look at it with `tools/look.py`, `tools/plan.py` (floor plan) and `tools/sheet.js` (8 in-game views) |
| Where the worlds' models came from | [THEMES-IDEAS.md](THEMES-IDEAS.md), [NEW-WORLDS-ASSETS.md](NEW-WORLDS-ASSETS.md) |
| Music | [MUSIC-PLAYLISTS.md](MUSIC-PLAYLISTS.md) |
| Icon (gold pawn with an eye for a head) | `icon.svg` is the master; `favicon.ico` (16-256 px, simpler drawing at 16 and 32) and `apple-touch-icon.png` are made from it |
| Demo videos | [DEMO-CHECKLIST.md](DEMO-CHECKLIST.md), [VIDEO-SCRIPTS.md](VIDEO-SCRIPTS.md) |

- Run: `python3 serve.py`, then http://localhost:8765 (tmux session `chess-server`). It does not work opened as a file.
- Set up a position for testing with `?fen=...`.
- After editing `worlds.js` or `sets.js`, bump the `?v=` number on its import (in `sets.js` / `index.html`), or browsers keep the old file.
- Don't read `vendor/`, `references/` or `previews/` to understand the code.
