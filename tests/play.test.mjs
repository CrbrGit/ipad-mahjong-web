import assert from "node:assert/strict";
import { test } from "node:test";
import { Game } from "../site/js/game.js";
import { moving, showMoves, stored, visit } from "./browser.mjs";
import { played } from "./samples.mjs";

const saved = async (page) => (await stored(page, "mahjong-games"))?.[0];
const kept = (game) => ({ "mahjong-games": [{ ...game.record(), updatedAt: 1 }] });
const start = (layout, seed) => new Game({ id: "77777777-2222-4333-8444-555555555555", layout, seed });
const seen = (page) => page.waitForFunction(() => { const all = [...document.querySelectorAll(".mj img")]; return all.length && all.every((i) => i.complete && i.naturalWidth); });
/** Touches the part of a tile that no other covers, as a finger would. */
async function tap(page, i) {
  const b = await page.locator(`[data-tile="${i}"]`).boundingBox();
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
}

test("a new game: choosing, taking away, refusing, undoing, hint", async (t) => {
  const { page, shot, problems } = await visit(t, { reduced: true });
  await shot("play");
  await page.click('[data-layout="turtle"]');
  await seen(page);
  await shot("turtle");
  const game = new Game(await saved(page)), [[a, b]] = game.pairs();
  await tap(page, a);
  assert.equal(await page.getAttribute(`[data-tile="${a}"]`, "aria-pressed"), "true");
  await page.waitForTimeout(100);
  await shot("chosen");
  const fading = await moving(page, (i) => document.querySelector(`[data-tile="${i}"]`).click(), b);
  assert.ok(fading.includes("opacity") && fading.includes("scale"), `the pair is seen going: ${fading}`);
  assert.deepEqual((await saved(page)).moves, [[a, b]]);
  await page.waitForSelector(`[data-tile="${a}"]`, { state: "hidden" });
  game.remove(a, b);
  const blocked = game.there.findIndex((there, i) => there && !game.isFree(i) && !game.board.above[i].some((j) => game.there[j]));
  await tap(page, blocked);
  assert.equal(await page.getAttribute(`[data-tile="${blocked}"]`, "aria-pressed"), "false");
  await page.click("#undo");
  assert.equal(await page.isVisible(`[data-tile="${a}"]`), true);
  await page.click("#hint");
  assert.equal(await page.locator(".hinted").count(), 2);
  await shot("hint");
  await page.click("#back");
  assert.deepEqual(problems, []);
});

test("the last pairs, up to the congratulations", async (t) => {
  let game;
  for (let seed = 1; !game || game.left !== 8 || game.shuffles; seed++) game = played(start("garden", seed), 8);
  const { page, shot, problems } = await visit(t, { query: "?show=balloons", reduced: true, data: kept(game) });
  await page.click('[data-layout="garden"]');
  await seen(page);
  while (!game.isWon) {
    const [pair] = game.pairs();
    if (!pair) { await page.click('[data-answer="shuffle"]'); game.shuffle(); await page.waitForTimeout(450); continue; }
    for (const i of pair) await tap(page, i);
    game.remove(...pair);
    await page.waitForTimeout(520);
  }
  await showMoves(page);
  await page.waitForSelector(".finish");
  await shot("won");
  assert.deepEqual(problems, []);
  assert.equal((await stored(page, "mahjong-results"))[0].won, true);
  await page.click("#done");
  await page.waitForSelector('[data-layout="garden"] .badge');
});

test("no pairs left: shuffling helps, or going back", async (t) => {
  let game;
  search: for (let seed = 1; ; seed++) { game = start("fortress", seed); for (;;) { const pairs = game.pairs(); if (!pairs.length) { if (game.left > 8) break search; break; } game.remove(...pairs.at(-1)); if (game.isWon) break; } }
  const { page, shot, problems } = await visit(t, { data: kept(game) }), { length } = game.moves;
  await page.click('[data-layout="fortress"]');
  await page.waitForSelector('[data-answer="shuffle"]');
  await seen(page);
  await shot("stuck");
  await page.click('[data-answer="undo"]');
  const back = new Game(await saved(page));
  assert.ok(back.moves.length < length && back.pairs().length > 1);
  await page.click("#shuffle");
  await page.waitForTimeout(450);
  assert.equal((await saved(page)).moves.at(-1), "x");
  assert.deepEqual(problems, []);
});

for (const [name, size] of [["upright", { width: 834, height: 1112 }], ["sideways", { width: 1112, height: 834 }]]) {
  test(`all layouts fit: ${name}`, async (t) => {
    const { page, shot, problems } = await visit(t, { size, language: "fr-FR", dark: true, data: { "mahjong-settings": { dimBlocked: true } } });
    await shot(`play-${name}`);
    for (const layout of await page.$$eval("[data-layout]", (all) => all.map((e) => e.dataset.layout))) {
      await page.click(`[data-layout="${layout}"]`);
      await seen(page);
      const { left, right, top, bottom, width } = await page.$$eval(".mj", (all) => { const r = all.map((e) => e.getBoundingClientRect()); return { left: Math.min(...r.map((b) => b.left)), right: Math.max(...r.map((b) => b.right)), top: Math.min(...r.map((b) => b.top)), bottom: Math.max(...r.map((b) => b.bottom)), width: r[0].width }; });
      assert.ok(left >= 0 && right <= size.width && top >= 60 && bottom <= size.height, `${layout}: ${[left, right, top, bottom]}`);
      assert.ok(width > 48, `${layout}: ${width}`);
      await shot(`${layout}-${name}`);
      await page.click("#back");
    }
    assert.deepEqual(problems, []);
  });
}

test("the board of the day", async (t) => {
  const { page } = await visit(t);
  await page.click("#daily");
  await seen(page);
  const game = await saved(page), { dailyBoard } = await import("../site/js/daily.js");
  assert.deepEqual({ layout: game.layout, seed: game.seed, day: game.day }, dailyBoard(game.day));
});
