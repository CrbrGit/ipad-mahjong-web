// The rules of mahjong solitaire. Stored are only the layout, the deal and the moves; the tiles follow from playing them again.
import { LAYOUTS, placesOf } from "./layouts.js";
import { mixed, SeededRandom } from "./random.js";

export const APP = "mahjong";
/** Faces: 0-8 circles, 9-17 bamboo, 18-26 characters, 27-30 winds, 31-33 dragons, 34-37 flowers, 38-41 seasons. */
export const FACES = 42;
/** Tiles of the same group match: equal ones, any two flowers and any two seasons. */
export const groupOf = (face) => (face < 34 ? face : face < 38 ? 34 : 35);
/** The full set of 144 tiles as 72 pairs. */
const PAIRS = [...Array.from({ length: 68 }, (_, i) => [i >> 1, i >> 1]), [34, 35], [36, 37], [38, 39], [40, 41]];
const usable = (n) => Number.isFinite(n) && n >= 0;

const boards = new Map();
/** For each place of a layout, the places above it and those directly beside it. */
export function boardOf(layout) {
  if (!boards.has(layout)) {
    const places = placesOf(layout), near = (a, b) => Math.abs(a.y - b.y) < 2;
    const where = (test) => places.map((a) => places.flatMap((b, i) => (test(a, b) ? [i] : [])));
    boards.set(layout, {
      places,
      above: where((a, b) => b.z > a.z && near(a, b) && Math.abs(a.x - b.x) < 2),
      left: where((a, b) => b.z === a.z && near(a, b) && b.x === a.x - 2),
      right: where((a, b) => b.z === a.z && near(a, b) && b.x === a.x + 2),
    });
  }
  return boards.get(layout);
}
/** Whether the tile at place `i` can be taken: nothing lies on it, and one of its sides is open. */
const isFree = ({ above, left, right }, there, i) => !above[i].some((j) => there[j]) && (!left[i].some((j) => there[j]) || !right[i].some((j) => there[j]));

/** Puts `pairs` on the places that are `there`, by taking tiles away backwards, so that there is a way to win. Null when chance finds none. */
function dealt(board, there, pairs, random) {
  for (let attempt = 0; attempt < 200; attempt++) {
    const left = there.slice(), faces = new Array(there.length).fill(null);
    const complete = random.shuffled(pairs).every(([first, second]) => {
      const free = left.flatMap((t, i) => (t && isFree(board, left, i) ? [i] : []));
      if (free.length < 2) return false;
      const [a, b] = random.shuffled(free);
      faces[a] = first; faces[b] = second;
      left[a] = left[b] = false;
      return true;
    });
    if (complete) return faces;
  }
  return null;
}

export class Game {
  /** Throws when the record breaks the rules. */
  constructor({ id, day = null, layout, seed, moves = [], undos = 0, hints = 0, seconds = 0, updatedAt = 0 }) {
    if (typeof id !== "string" || !/^[a-z0-9-]{1,80}$/.test(id) || !(day === null || Number.isInteger(day)) || !Object.hasOwn(LAYOUTS, layout) || !Number.isInteger(seed) || seed < 0 || seed > 0xFFFFFFFF || !Array.isArray(moves) || ![undos, hints].every((n) => Number.isInteger(n) && n >= 0) || !usable(seconds) || !usable(updatedAt)) throw new Error("Not a game");
    Object.assign(this, { id, day, layout, seed, undos, hints, seconds, updatedAt });
    this.board = boardOf(layout);
    this.there = this.board.places.map(() => true);
    const random = new SeededRandom(seed);
    /** The face at each place. Those of removed tiles stay, for undoing. */
    this.faces = dealt(this.board, this.there, random.shuffled(PAIRS).slice(0, this.there.length / 2), random);
    this.moves = [];
    this.past = [];
    for (const move of moves) if (!(move === "x" ? this.shuffle() : Array.isArray(move) && this.remove(...move))) throw new Error("Not a move");
  }
  static create({ layout, seed, day = null }) { return new Game({ id: crypto.randomUUID(), layout, seed, day }); }
  static slots = [...Object.keys(LAYOUTS), "daily"];

  get slot() { return this.day === null ? this.layout : "daily"; }
  get left() { return this.there.filter(Boolean).length; }
  get isWon() { return this.left === 0; }
  get started() { return this.moves.length > 0; }
  get progress() { return 1 - this.left / this.there.length; }
  get shuffles() { return this.moves.filter((m) => m === "x").length; }

  isFree(i) { return Boolean(this.there[i]) && isFree(this.board, this.there, i); }
  matches(a, b) { return a !== b && groupOf(this.faces[a]) === groupOf(this.faces[b]); }

  /** All pairs that can be taken now, the most helpful first: those that free the most other tiles. */
  pairs() {
    const free = this.there.flatMap((_, i) => (this.isFree(i) ? [i] : [])), found = [];
    free.forEach((a, n) => { for (const b of free.slice(n + 1)) if (this.matches(a, b)) found.push([a, b]); });
    const gain = ([a, b]) => {
      const there = this.there.slice();
      there[a] = there[b] = false;
      // When all tiles of a kind that are left are free, taking them can do no harm.
      const same = this.there.flatMap((t, i) => (t && groupOf(this.faces[i]) === groupOf(this.faces[a]) ? [i] : []));
      return there.filter((t, i) => t && isFree(this.board, there, i)).length + (same.every((i) => free.includes(i)) ? 100 : 0);
    };
    return found.map((pair) => [gain(pair), pair]).sort((x, y) => y[0] - x[0]).map(([, pair]) => pair);
  }

  remove(a, b) {
    if (!Number.isInteger(a) || !Number.isInteger(b) || !this.isFree(a) || !this.isFree(b) || !this.matches(a, b)) return false;
    this.past.push([this.there, this.faces]);
    this.there = this.there.slice();
    this.there[a] = this.there[b] = false;
    this.moves.push([a, b]);
    return true;
  }
  /** Changes the faces of the tiles that are left so that they can be won. False when their places do not allow it. */
  shuffle() {
    if (this.isWon) return false;
    const left = this.there.flatMap((t, i) => (t ? [this.faces[i]] : [])).sort((a, b) => a - b), pairs = left.flatMap((f, i) => (i % 2 ? [[left[i - 1], f]] : []));
    const faces = dealt(this.board, this.there, pairs, new SeededRandom(mixed(this.seed, this.moves.length + 1)));
    if (!faces) return false;
    this.past.push([this.there, this.faces]);
    this.faces = faces.map((f, i) => f ?? this.faces[i]);
    this.moves.push("x");
    return true;
  }
  undo() {
    if (!this.past.length) return false;
    [this.there, this.faces] = this.past.pop();
    this.moves.pop();
    this.undos++;
    return true;
  }

  record() {
    const { id, day, layout, seed, moves, undos, hints, seconds, updatedAt } = this;
    return { id, day, layout, seed, moves: structuredClone(moves), undos, hints, seconds, updatedAt };
  }
  result(finishedAt) {
    return { id: this.id, slot: this.slot, day: this.day, won: this.isWon, layout: this.layout, tiles: this.there.length, undos: this.undos, hints: this.hints, shuffles: this.shuffles, seconds: this.seconds, finishedAt };
  }
  /** A stored result with only what is known, or null. */
  static checkedResult(r) {
    const numbers = ["tiles", "undos", "hints", "shuffles", "seconds", "finishedAt"];
    if (typeof r?.id !== "string" || !/^[a-z0-9-]{1,80}$/.test(r.id) || !Game.slots.includes(r.slot) || typeof r.won !== "boolean" || !Object.hasOwn(LAYOUTS, r.layout) || !(r.day === null || Number.isInteger(r.day)) || !numbers.every((n) => usable(r[n]))) return null;
    return { id: r.id, slot: r.slot, day: r.day, won: r.won, layout: r.layout, ...Object.fromEntries(numbers.map((n) => [n, r[n]])) };
  }
}
