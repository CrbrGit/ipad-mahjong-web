// A game and a result as stored.
import { Game } from "../site/js/game.js";
/** Takes pairs, and shuffles when there is none, until `left` tiles are there. */
export function played(game, left) { while (game.left > left) { const [pair] = game.pairs(); if (pair) game.remove(...pair); else if (!game.shuffle()) break; } return game; }
export const savedGame = { ...played(new Game({ id: "99999999-2222-4333-8444-555555555555", layout: "turtle", seed: 7 }), 100).record(), seconds: 75, updatedAt: 1798700000000 };
export const finishedResult = { id: "11111111-2222-4333-8444-555555555555", slot: "garden", day: null, won: true, layout: "garden", tiles: 72, undos: 0, hints: 1, shuffles: 0, seconds: 312, finishedAt: 1798600000000 };
