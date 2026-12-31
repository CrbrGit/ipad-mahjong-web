// What the iPad app must reproduce exactly. After changing the rules: node tests/vectors.mjs, and copy vectors.json to the tests of the iPad app.
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { finishedResult, savedGame } from "./samples.mjs";
const backup = (app, settings) => ({ format: `${app}-backup`, version: 1, settings, games: [savedGame], results: [finishedResult] });
import { dailyBoard } from "../site/js/daily.js";
import { Game } from "../site/js/game.js";
import { LAYOUTS, placesOf } from "../site/js/layouts.js";
import { played } from "./samples.mjs";

export const vectors = () => ({
  layouts: Object.fromEntries(Object.keys(LAYOUTS).map((id) => [id, placesOf(id).map(({ x, y, z }) => [x, y, z])])),
  games: Object.keys(LAYOUTS).flatMap((layout) => [1, 22, 4_000_000_000].map((seed) => {
    const game = new Game({ id: "a", layout, seed }), faces = game.faces;
    game.shuffle();
    const shuffled = game.faces;
    played(game, 0);
    return { layout, seed, faces, shuffled, moves: game.moves, left: game.left };
  })),
  days: [9496, 9497, 9498, 10000].map(dailyBoard),
  backup: backup("mahjong", { sounds: false, showTimer: true, table: "navy", dimBlocked: true }),
});

if (process.argv[1] === fileURLToPath(import.meta.url)) writeFileSync(new URL("vectors.json", import.meta.url), `${JSON.stringify(vectors())}\n`);
