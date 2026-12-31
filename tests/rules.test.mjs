import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { vectors } from "./vectors.mjs";
import { wordProblems } from "./words.mjs";
import { boardOf, Game, groupOf } from "../site/js/game.js";
import { LAYOUTS, placesOf } from "../site/js/layouts.js";
import { finishedResult, played, savedGame } from "./samples.mjs";

const damaged = [{ layout: "x" }, { seed: 2 ** 32 }, { moves: [[0, 1]] }, { moves: [[0]] }, { moves: ["y"] }, { moves: null }, { hints: -1 }, { day: 1.5 }];
const start = (layout, seed) => new Game({ id: "a", layout, seed });

test("the layouts: even, without overlaps, nothing in the air", () => {
  for (const id of Object.keys(LAYOUTS)) {
    const places = placesOf(id), close = (a, b) => Math.abs(a.x - b.x) < 2 && Math.abs(a.y - b.y) < 2;
    assert.ok(places.length % 2 === 0 && places.length <= 144, id);
    assert.ok(!places.some((a, i) => places.some((b, j) => i < j && a.z === b.z && close(a, b))), `${id} overlaps`);
    assert.ok(places.every((a) => !a.z || places.some((b) => b.z === a.z - 1 && close(a, b))), `${id} floats`);
  }
  assert.equal(placesOf("turtle").length, 144);
});

test("faces come in pairs, the full board has the full set", () => {
  const count = (game) => game.faces.reduce((all, f) => { all[groupOf(f)] = (all[groupOf(f)] ?? 0) + 1; return all; }, {});
  assert.deepEqual(Object.values(count(start("turtle", 5))), new Array(36).fill(4));
  for (const id of Object.keys(LAYOUTS)) assert.ok(Object.values(count(start(id, 5))).every((n) => n % 2 === 0), id);
});

test("only free tiles that match can be taken", () => {
  const game = start("turtle", 5), { above, left, right } = boardOf("turtle"), top = game.there.length - 1;
  assert.ok(game.isFree(top));
  assert.ok(above.every((list, i) => !list.length || !game.isFree(i)), "covered");
  assert.ok(left.every((list, i) => !list.length || !right[i].length || !game.isFree(i)), "between two others");
  const [[a, b]] = game.pairs(), other = game.there.findIndex((_, i) => game.isFree(i) && !game.matches(a, i) && i !== a);
  assert.deepEqual([game.remove(a, a), game.remove(a, other), game.remove(a, 999), game.remove(a, undefined)], [false, false, false, false]);
  assert.ok(game.remove(a, b));
  assert.equal(game.left, 142);
  assert.equal(game.remove(a, b), false);
});

test("flowers match each other, and seasons, but not both", () => {
  const game = start("turtle", 5);
  game.faces = [34, 37, 38, 41, 0, 0, 1];
  assert.deepEqual([game.matches(0, 1), game.matches(2, 3), game.matches(1, 2), game.matches(4, 5), game.matches(5, 6), game.matches(0, 0)], [true, true, false, true, false, false]);
});

test("shuffling keeps the faces and leaves a way to win", () => {
  const game = played(start("fortress", 3), 60), sorted = () => game.faces.filter((_, i) => game.there[i]).sort((a, b) => a - b), before = sorted();
  assert.ok(game.shuffle());
  assert.deepEqual(sorted(), before);
  assert.ok(game.pairs().length > 0);
  const faces = game.faces;
  game.undo();
  assert.ok(game.shuffle());
  assert.deepEqual(game.faces, faces, "the same after undoing");
  assert.equal(game.shuffles, 1);
});

test("two tiles on each other cannot be shuffled", () => {
  const game = start("pebble", 1), top = game.there.length - 1, [below] = game.board.places.flatMap((_, i) => (game.board.above[i].includes(top) ? [i] : []));
  game.there = game.there.map((_, i) => i === top || i === below);
  game.faces[below] = game.faces[top];
  assert.equal(game.shuffle(), false);
});

test("records come back as they were, and damaged ones are refused", () => {
  assert.deepEqual(new Game(JSON.parse(JSON.stringify(savedGame))).record(), savedGame);
  for (const wrong of [{ id: "A B" }, { id: undefined }, { seconds: -1 }, { seconds: null }, ...damaged]) assert.throws(() => new Game({ ...savedGame, ...wrong }), JSON.stringify(wrong));
  assert.deepEqual(Game.checkedResult({ ...finishedResult, more: 1 }), finishedResult);
  for (const wrong of [{ id: 5 }, { slot: "x" }, { won: 1 }, { seconds: "2" }, { finishedAt: undefined }]) assert.equal(Game.checkedResult({ ...finishedResult, ...wrong }), null);
  assert.equal(Game.checkedResult(null), null);
});

test("every text has a French version, and none is left over", () => assert.deepEqual(wordProblems(), { missing: [], unused: [] }));

test("the iPad app and this one agree", () => assert.deepEqual(JSON.parse(readFileSync(new URL("vectors.json", import.meta.url), "utf8")), JSON.parse(JSON.stringify(vectors())), "made by tests/vectors.mjs"));

