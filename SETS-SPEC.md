# Chess sets: spec from the owner's photos (2026-12-17)

Photos are in `references/`. There are 6 photos and 5 sets, because photos 3 and 4 show the same Greek set.

## A. Ivory & ebony queens with gold (photo 1)
- Seen: **queen only** (one white, one black). The bust is a woman in profile with braided hair, a jewelled gold crown and a gold filigree gown. She stands on a stepped round base: white/black body with gold rings. The board is glossy black and white marble.
- Not seen: king, rook, bishop, knight, pawn.
- Needs a sculpted figure (face, braid, filigree), so it can't be turned on a lathe.

## B. Classic Staunton, boxwood & ebony (photo 2)
- Seen: king (boxwood, cross finial), queen (ebony, coronet), bishop (ebony, mitre with slit), knight (boxwood, carved horse head with mane ridges and open mouth), rook (ebony, turret with notches), pawn (boxwood, lying down; green felt base).
- Not seen: the other colour of each piece. Assume the same shape in boxwood or ebony.
- Five of six pieces are turned on a lathe, so profiles can be traced from the photo. The knight is a carved sculpt.

## C. Greek mythology, gold vs silver metal (photos 3 + 4)
- Seen: rook = fluted Ionic column; knight = rearing horse; pawn = hoplite with round shield and crested helmet; bishop, queen and king = robed or muscular god figures. All stand on stepped round bases. The board is mother-of-pearl and black (photo 3) or red (photo 4) with an inlaid wooden frame, and photo 3 has a drawer with red velvet.
- Which god is which piece is not clear from these angles.
- Every piece is a cast figure, so all must be sculpted.

## D. Rosewood Staunton (photo 5)
- Seen: knight close up (carved flowing mane with drilled holes, open mouth). Bishop and rook are partly visible, with boxwood pieces blurry in the background.
- Not seen clearly: king, queen, pawn, and all the light pieces.
- The knight needs sculpting; the turned pieces can come from the parts we see plus standard Staunton proportions, but that last part is a guess.

## E. Medieval knights, silver & gold (photo 6)
- Seen, one colour only: rook = crenellated tower; knight = armoured rider on a horse with a lance; bishop = armoured man with sword (probably); king = crowned bearded man in a robe; queen = crowned lady; pawn = soldier with a crossbow or axe. The board has an ornate gold and silver frame with horse legs.
- Not seen: the other side's colours.
- Every piece is a figure, so all must be sculpted.

## What "exact" needs
- **Turned pieces (B, most of D):** I can trace profiles from the photos and build them in three.js. No cost.
- **Figures (A, C, E, and the B/D knights):** these can't be traced from one photo. The options:
  1. AI image-to-3D on a rented GPU (open models such as Hunyuan3D or TRELLIS): costs money and needs the owner's "affirmative". One mesh per piece from its photo crop, then cleaning, checks, and a side-by-side comparison with the photo.
  2. A paid image-to-3D service: the owner picks the vendor.
  3. Hand-modelled stand-ins in code: free, but nowhere near exact.
- Pieces with no photo (A: 5 pieces; D: most) need either more photos or the owner's OK to design them in the same style.

## Checks before "done"
- Every built piece is shown next to its photo crop.
- Game rule: the piece's eye height and footprint still fit one square.

## Status (2026-12-17)
- **B built** (sets.js `staunton`): king, queen, bishop and rook profiles measured from photo 2; cross, crenels and green felt added. Knight = side outline traced from the photo, extruded and bevelled, so it's a flat cut-out with no carved mane or mouth. Pawn = estimated, because it lies on its side in the photo.
- **D built** (sets.js `rosewood`): rosewood and boxwood with B's turned shapes. Knight = outline traced from photo 5, also a flat cut-out with no drilled holes or carving.
- Compare view: `http://localhost:8765/?lineup=staunton` or `?lineup=rosewood`.
- **A, C, E and real carved knights**: waiting on the GPU decision ("affirmative") and on photos of the unseen pieces.

## Update (2026-12-17, later)
- Owner: everything runs locally, and pieces built from code "suck". B and D now use **Poly Haven "Chess Set"** (CC0, by Riley Queen, 2k textures, about 20 MB, checksums verified) in `vendor/models/chess_set/`, along with its marble board.
  - B: the model's dark pieces as they are, plus its light pieces tinted boxwood. D: light pieces tinted boxwood or rosewood.
  - It's a polished Staunton set, not an exact copy of photos 2 and 5: the carving, wood grain and felt differ.
- `figures.js` (people and horses built from code) was dropped and isn't used.
- A, C, E: not built.
- **Medieval set added:** "Replica Lewis Chess Pieces on Chessboard" by Thomas Flynn (CC BY 4.0, credit required) is in `vendor/models/lewis/lewis.glb`. It comes with a wooden board and appears in the set menu as "Medieval · Lewis chessmen (scan)". These are the Lewis chessmen, not the silver-and-gold knights in photo 6. Credits are in `vendor/models/CREDITS.md`.
- Greek: no free set found yet. The Fab one is paid.
- **Greek set added (C):** "Scacchi Dei Greci" by Marco76 (Printables, CC BY-SA 4.0, credit required). Six STL files are in `vendor/models/greek/` and are read by a small STL parser in sets.js. The pieces are gold (White) and silver (Black) metal, on an ivory and charcoal board. The menu name is "C · Greek gods, gold vs silver".

## Rules from mistakes
- **R1 (2026-12-17):** in the lineup test view the camera looks at a correctly built piece from behind. The Lewis and Greek sets were "fixed" there and ended up facing backwards. Always judge which way a piece faces in a live game, from White's side, looking at both armies. The rule is also written as a comment in the lineup code in index.html.
- **Backdrops (2026-12-17):**
  - **Greek set:** the Acropolis scan sits on the horizon behind Black, and the Colosseum stands behind White.
  - **Lewis set:** the game is played on the floor of the King's Hall scan from Skokloster Castle. The hall is scaled up giant-size, and the board sits in front of the table.
  - **How they load:** `loadBackdrop` in sets.js loads each backdrop once, the first time its set is picked.
  - **Look:** photo scans are drawn unlit, because their lighting is already baked into the textures. The plain pillars only appear for sets that have no backdrop.
  - **Credits:** in `vendor/models/CREDITS.md`.
- **Backdrops, update (2026-12-17):**
  - **Greek set:** now played on the Colosseum's arena floor, as the owner asked ("inside it, not just background"). The Acropolis file is kept but no longer used.
  - **B · Boxwood & Ebony:** inside Pasha's wood-galleried library.
  - **D · Rosewood:** inside the Hallwyl Museum's Great Drawing Room scan.
  - **How the floor is found:** `floorAuto` takes the most common low height in the scan. `floorRay` casts a ray straight down at the board's centre.
- **Greek set, final backdrop (2026-12-17):** the owner rejected the Colosseum, so the game now takes place inside cmzw's Parthenon-style Doric temple (`backdrops/temple/`), with the colonnade all round. The floor is found with `floorRay` cast from half the temple's height, so the ray starts under the roof. The Colosseum and Acropolis files are kept but no longer used.
- (2026-12-18) A board test switched every world's board in the live page and saved over the owner's board choices; restoring the save on that same page didn't stick, because the page saved again afterwards. Rule: settings tests run in `?shot` mode (it never saves) or through the `?board=` URL override. If a live-page test is unavoidable, restore the backed-up save from a `?shot` page and read it back to confirm.
- (2026-12-18) The glare fix softened the textured boards (`surface()`), but the Greek board's plain `STONE` material kept its mirror polish, and the glare was still there on the live site. Rule: a material fix covers every material of that kind. Grep all `MeshPhysicalMaterial` definitions, and check a low view toward the sun on every world, not just the one in the report.
- **Every scene surrounds the player** (owner, 2026-12-24): the board stands inside it, with something to see in every direction, like the King's Hall and the Parthenon. Never a model seen from outside, a cut-away room or a diorama. Before downloading, open a large preview of each scene, not a small thumbnail. After fitting, take a shot from the board's centre in all four directions.

## Rules for downloaded worlds (each one came from a mistake, 2026-12-24)
1. **Play inside.** A room must surround the board. Check all four directions from the board's centre with `tools/sheet.js`; no side may end in empty sky or a floating edge. Close an open side with `twin`, `ground()` or a window.
2. **Mirror floors.** Some files carry a reflection value of 1000, which turns floors white. Every world file goes through `unmirror()`, and floors get `matte()`.
3. **Stale files.** `serve.py` must not tell the browser to keep `vendor/models/worlds/` forever, or a refitted model never shows up.
4. **Folded figures.** If a rigged model comes in curled up, use `bind: false` in `tools/worlds.json`.
5. **Scan holes.** Photo scans need `weld: true`: it joins seams before thinning, patches pinholes and mends stretched triangles. To tell holes from dark texture, paint the background magenta.
6. **Shared materials.** Change each material once (`mats()`), never once per mesh, or a tint multiplies itself to black.
7. **Dark scans.** Brighten with `lift()`; multiplying the colour does nothing when the picture sits in the glow channel.
8. **Things on the board.** Lamps, masts and tables that stand or hang where the board goes are removed with `cut`, and bumps are pressed down with `flat`.
9. **No copied game models.** Skip files that were ripped from games or films, whatever licence the page claims.
