import { LAYOUTS } from "./layouts.js";
import { mixed, SeededRandom } from "./random.js";

/** The same board for everybody on the same day. */
export function dailyBoard(day) {
  const random = new SeededRandom(mixed(0xDA110000, day)), names = Object.keys(LAYOUTS);
  return { layout: names[random.below(names.length)], seed: random.next(), day };
}
