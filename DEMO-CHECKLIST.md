# Demo checklist (from the source, 2026-12-18)

Every line is a feature in index.html / rules.js / sets.js. The video script picks from these; each one shown gets a frame checked before the video is called done.

| # | Feature | How it is triggered (source) | In script |
|---|---|---|---|
| 1 | You only see through the eyes of one of your pieces | `inhabit(square)` | |
| 2 | Look around from inside the piece | W A S D (hold), Q / E quarter turns, F face front | |
| 3 | Jump to another piece | Tab / Shift+Tab, 1-6 by type (pawn..king), piece dock at the bottom | |
| 4 | Legal moves glow on the board | highlight discs | |
| 5 | Aim at a glowing square, then move | `[` `]` cycle, Space / Enter, or click | |
| 6 | The camera rides the piece as it slides and hops | `slide(... follow)` | |
| 7 | Stockfish 17.1 plays Black (Easy, Medium, Hard, Max) | engine worker, level select | |
| 8 | Black's moves are hidden: the list shows • • • | move list, "Announce Black's moves" off (M toggles) | |
| 9 | You watch Black's piece slide from your own piece | slide, line 660 | |
| 10 | Captured pieces stand beside the board; look out of one | line 426, 514 | |
| 11 | Promotion picker | Q / R / B / N or click | |
| 12 | Five chess sets, each with its own world and boards | C cycles sets, B cycles boards, set picker cards | |
| 13 | Each world has its own real music, cross-faded | U toggles music | |
| 14 | Compass shows which way you face | `#compass` | |
| 15 | Game over: the list reveals every hidden move; View board shows the whole board | `#over`, `#viewBoard` | |
| 16 | Side panel: player cards, captures, material lead | UI-SPEC.md | |
| 17 | The game survives a refresh | localStorage | |
| 18 | Keys panel | H or ? | |
