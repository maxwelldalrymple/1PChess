<img src="./icon.svg" width="96" alt="1st Person Chess icon: a gold pawn with an eye for a head">

# 1st Person Chess (1PChess)

Chess against Stockfish 17.1 where you never see the whole board: you only see through the eyes of the piece you are on.
Switch pieces to look around, watch Black's moves from where you stand, and try to win anyway.

**Play:** https://maxwelldalrymple.github.io/1PChess/

## Worlds
19 worlds, each with its own room, pieces and board. Every world has its own shuffled playlist: 15 songs in the first four, 6 in each of the newer ones.
- **King's Hall**: Lewis medieval pieces, medieval music
- **Parthenon**: Greek gods in gold and silver, Satie, Gluck and ancient Greek music
- **Library**: boxwood Staunton, Bach's Goldberg Variations
- **Drawing Room**: rosewood Staunton, Chopin nocturnes
- **Space**: Orbital Station, Lunar Base, Black Hole Observatory
- **Myth and history**: Pharaoh's Temple, Shogun's Castle, Jade Pyramid, Venetian Masquerade
- **Fantasy**: The Abyss, Through the Looking-Glass, Ice Palace, Enchanted Forest, Sky Galleon, The Nutcracker, Haunted Manor
- **City**: Neon Alley

Every world offers three boards: its own ornate board, a marble board with gold letters, and an onyx board.

## Controls
| Key | Action |
|---|---|
| Drag, or W A S D | Look around |
| Click a glowing square | Move there |
| Tab, Shift+Tab | Next / previous piece |
| 1 to 6 | Jump to a pawn, knight, bishop, rook, queen or king |
| Q, E | Snap turn 90° |
| F | Face forward |
| [ ] then Space | Aim at a move, then play it |
| C | Next world |
| B | Next board |
| U | Music on / off |
| M | Announce Black's moves |
| Shift+N | New game |
| H or ? | All keys |

Captured pieces stand beside the board, and you can still look through their eyes.

## Run it locally
```bash
python3 serve.py
```
Then open http://localhost:8765. Any static file server works; `serve.py` just keeps the big models cached.

## Credits
Every 3D model, texture and recording keeps its own licence. They are listed in [vendor/models/CREDITS.md](vendor/models/CREDITS.md).
The engine is [Stockfish.js](https://github.com/nmrugg/stockfish.js) (GPLv3), and rendering uses [three.js](https://threejs.org) (MIT).
