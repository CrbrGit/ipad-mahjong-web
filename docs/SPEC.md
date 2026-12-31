# Rules and formats of Mahjong

What the web app and the iPad app have in common.

A tile can be taken when no tile lies on any part of it and nothing touches its left or its right side. Two free tiles match when their faces are equal, or both are flowers, or both are seasons.

Faces: 0-8 circles, 9-17 bamboo, 18-26 characters, 27-30 winds (east, south, west, north), 31-33 dragons (red, green, white), 34-37 flowers, 38-41 seasons.

Places are given in half tiles, sorted by layer, then from top to bottom, then from left to right; their number in this order identifies a tile.

## Dealing

The 72 pairs of the full set are: each of the first 34 faces twice, then (34, 35), (36, 37), (38, 39), (40, 41). With `random = SeededRandom(seed)`, `random.shuffled(pairs)` is cut to half the number of tiles. Then the board is cleared backwards: all places are filled, and for each pair (shuffled again at each attempt) the free places are listed, shuffled, and the first two get the pair and are emptied. When fewer than two are free, the next attempt begins; at most 200.

Shuffling does the same with the faces that are left, sorted and taken two by two, and `SeededRandom(mixed(seed, number of moves so far + 1))`.

The board of the day: `random = SeededRandom(mixed(0xDA110000, day))`, the layout is number `random.below(8)`, the seed `random.next()`. `day` is counted from 1 January 2001.

## Game

`{ id, day, layout, seed, moves, undos, hints, seconds, updatedAt }`. `moves` holds pairs of tile numbers, and `"x"` for shuffling. A game whose moves cannot be played is refused. One game is kept per layout, and the board of the day. So layouts and dealing must never change; new layouts go to the end.

## Result

`{ id, slot, day, won, layout, tiles, undos, hints, shuffles, seconds, finishedAt }`. `slot` is the layout or `daily`.

## Random numbers

`SeededRandom` is sfc32, as in `site/js/random.js`: started with (seed, 0x9E3779B9, 0x243F6A88, 1) and 12 numbers thrown away. `below(n)` is the next number modulo n; `shuffled` goes from the end (Fisher-Yates). `mixed(seed, n)` is `seed xor (n * 0x9E3779B9)` in 32 bits.

## Backup

JSON: `{ "format": "mahjong-backup", "version": 1, "settings": {…}, "games": […], "results": […] }`. Times are milliseconds since 1970, `seconds` the time played. What is unknown or damaged is left out when reading. Restoring adds to what is there: of two games in the same place the later one stays, results are joined by their id.
