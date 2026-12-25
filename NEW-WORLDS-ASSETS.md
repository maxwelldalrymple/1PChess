# New worlds: where the models came from (built 2026-12-24)

**What changed while building** (this wins over the table below):
- Orbital Station's room is a space hangar (`8f10be0e8b5644e1845a2a5f12af5d6c`): the ISS scan was blurry and its floor cut through the board.
- Neon Alley: the android king and the police-drone pawn are its own. The knight is the forest's fox without its pedestal (the ninja file was warped), and the bishop and rook are Orbital's suit and robot (the first picks were copied from games).
- Sky Galleon plays on the open deck: the "cabin" file is the whole ship. Knight and bishop are swapped, because the horse's head has to be the knight.
- Jade Pyramid and the Looking-Glass garden are open on one side, so a second copy of the scene, turned round, closes it. The Nutcracker hall's open end is a tall window on a snowy night.
- Everything fits: the worlds take about 270 MB, and the whole site about 730 MB of the 1 GB limit.

All models come from Sketchfab, downloadable, and licensed CC BY or CC0 (credited in CREDITS.md). Sizes are Sketchfab's glb sizes.
Full candidate lists, with uids, authors and backups, are in the three helper reports. They are kept in the session scratchpad, not the repo.

**Honest headline:** only 2 of the 15 worlds have a real themed chess set: **Shogun** (samurai set) and **Sky Galleon** (steampunk set).
The others use six detailed models that each play one piece (king, queen, bishop, knight, rook, pawn). Each side is the same models in two
materials (for example chrome vs. black, jade vs. obsidian, ghost vs. bone).

| # | World | Pieces (detailed 3D models) | MB | Scene | MB |
|---|---|---|---|---|---|
| 1 | Orbital Station | King ISS station · Queen "Dark Astronaut" · Knight X-1 shuttle · Bishop comms satellite · Rook maintenance robot · Pawn astronaut | 39 | Realistic ISS-module interior | 25 |
| 2 | Lunar Base | King Apollo 11 lunar module · Queen detailed spacesuit · Rook Saturn V · Knight lunar rover · Bishop flag · Pawn astronaut (shared with Orbital) | 44 | Moon terrain to the horizon | 33 |
| 3 | Black Hole Observatory | Real glass Staunton set (crystal) | 36 | Spaceship bridge with a huge window (the black hole is drawn in code) | 2 |
| 4 | Abyss | King nautilus · Queen jellyfish · Knight seahorse · Bishop conch · Rook crab · Pawn starfish | 32 | Inside the Vasa, a real warship that sank in 1628 (photo scan of the gun deck) (`98286416bd00406daf027167053362a9`) | 177 |
| 5 | Through the Looking-Glass | Realistic Staunton set in red vs. white (no Alice set exists; Tenniel figures would have to be made) | 13 | A walled garden courtyard with a pool ("An afternoon in a Persian Garden") (`b13afbaf1aae4f6aad03aaa081ce471e`) | 105 |
| 6 | Pharaoh's Tomb | Ancient Egypt pack: 8 statues in one style (pharaoh, Cleopatra, Khonsu…) | 41 | Egyptian Temple: a painted, columned court (`c46e7c4460ab4bea9628823a037068ed`) | 89 |
| 7 | Shogun's Castle | **Samurai chess set** (complete, sculpted; lacquer red vs. black) | 9 | Zen tea house: tatami, shoji, a go board | 13 |
| 8 | Neon Rooftop | King android · Queen medical android · Bishop Titanfall-style android · Knight ninja cyborg · Rook X-12 mech · Pawn police drone | 62 | Japanese neon street at night (2,530 likes) | 112 |
| 9 | Ice Palace | Our Lewis pieces carved in ice vs. sapphire (nothing new to download) | 0 | Crystal cave that surrounds you, recoloured as ice (`b1af78254afb45b798f259c6d881194e`) | 65 |
| 10 | Enchanted Forest | King stag king · Queen owl totem · Bishop forest keeper · Knight kitsune fox · Rook Treeman ent · Pawn Truffle Man mushroom | 113 | Dirt Road Through Forest: real 3D trees all round (`c4676cdf7715484382400ff63faffd45`) | 123 |
| 11 | Sky Galleon | **Steampunk chess set** (complete, textured, gear bases) | 77 | Captain's cabin of the Golden Hind, fully furnished; clouds outside (`36adfcbf587f46c3b6200ae2708a8992`) | 57 |
| 12 | Venetian Masquerade | The glass set from Black Hole, in ruby vs. emerald, plus carnival masks on stands | 5 | Hallwyl Museum's Billiards Room (gilded, 2,285 likes) | 60 |
| 13 | Jade Pyramid | King Aztec lord · Queen Maya maize god · Bishop Maya priest stela · Knight jaguar · Rook glyph stela · Pawn turtle statue | 40 | Aztec Style Temple Kit: a walled temple court (`c7c5c028570f4e90a88814d9264cc31e`) | 67 |
| 14 | Nutcracker | King nutcracker · Queen music-box ballerina · Bishop jack-in-the-box · Knight rocking horse · Rook toy drum · Pawn small nutcracker | 32 | Modular Vintage Living Room: a big panelled hall, plus a Christmas tree and a snow globe (`d83c3f837bae4c9aa52fafc476500386`) | 61 |
| 15 | Haunted Manor | King grim reaper · Queen weeping angel · Bishop cloth ghost · Knight Death on horseback · Rook tombstone · Pawn skeleton | 48 | Scan of a real church crypt (St Pancras) | 83 |

**Scene rule (owner, 2026-12-24):** every scene must be one the player plays *inside*, like the King's Hall and the Parthenon. Eight picks were swapped because they were seen from outside or had missing walls.

**Download total: about 1.6 GB** (about 70 files) through your Chrome, signed in to Sketchfab.

**Fitting it online:** GitHub Pages allows 1 GB per site and the game already uses 445 MB. So after download, I shrink each world's
textures (2K max, JPEG) and leave the 3D shapes untouched. Most of these files are mostly textures, so that should bring each world to about
25–35 MB, about 450 MB for all 15. If one won't fit, I'll tell you before cutting detail.
