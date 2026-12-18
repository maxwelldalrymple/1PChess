# UI spec: match the top chess sites (2026-12-18)

## What lichess and chess.com do (looked at their live game screens)

These are the patterns we're borrowing; we copy neither site's branding.

- **Layout:** the board is the hero. A side column holds two **player cards**: opponent on top, you at the bottom.
- **Player cards:** avatar, name, rating or level, the pieces that player has captured, and the material lead (+1, +3).
- **Move list:** sits between the two cards. Numbered rows with two columns (White, Black); the last move is highlighted and the list auto-scrolls.
- **Colours:** dark warm-neutral panels, one accent colour, high-contrast text, muted secondary text. No clutter.
- **Controls:** one big primary button; everything else is quiet.
- **Game over:** a centred card with a big bold title, a one-line result, one primary button and one secondary.
- **Feel:** fast and smooth. Small rounded corners, soft shadows.

## Our version (the twist stays: you only ever see through your piece)

- **Status card (top-left):** small upper-case eyebrow, then a big status line, then a muted hint. A facing compass sits under it.
- **Side panel (right, glass):**
  - Opponent card: Stockfish 17.1, its level as a chip, the White pieces it has taken, and its material lead.
  - Move list: your moves in SAN. **Black's moves show as • • • unless "Announce Black's moves" is on.** The list reveals everything at game end, so the hidden-information game is kept.
  - Your card: you, the Black pieces you've taken, and your material lead.
  - Settings: opponent level, chess set, an announce switch, New game (the primary button), and the engine line.
- **Piece dock (bottom):** a glass bar of your pieces: glyph plus square. The current piece is gold, and pieces that can't move are dimmed.
- **Toasts:** a glass pill near the centre.
- **Keys panel:** glass, with each key shown as a key cap.
- **Game over:** a centred modal with Play again (primary) and View board (secondary; closes the card so you can keep watching the overview).

## Tokens

| Token | Value |
|---|---|
| Panel background | `rgba(24,22,20,.78)` + blur 14px |
| Border | `rgba(255,255,255,.08)` |
| Radius | 12px for panels, 8px for controls |
| Shadow | `0 10px 30px rgba(0,0,0,.35)` |
| Text | `#efebe4`; muted `#a39d94` |
| Accent | gold `#e4b24c` (hover `#f0c364`) |
| Danger / check | `#e0614f` |
| Type | system UI stack; 12 / 13 / 15 / 20 px; tabular numbers in the move list |
