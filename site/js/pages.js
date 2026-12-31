// The pages of this game besides the settings.
import { miniature } from "./board.js";
import { dailyBoard } from "./daily.js";
import { Game } from "./game.js";
import { LAYOUTS, placesOf } from "./layouts.js";
import { newSeed, today } from "./random.js";
import { milestoneList } from "./settings-page.js";
import { store } from "./store.js";
import { clock, date, duration, k, language, percent, t } from "./texts.js";
import { el, figure, icon } from "./ui.js";

const NAMES = { pebble: k("Pebble"), garden: k("Garden"), cross: k("Cross"), butterfly: k("Butterfly"), diamond: k("Diamond"), fortress: k("Fortress"), pyramid: k("Pyramid"), turtle: k("Turtle") };
const best = (results) => (results.length ? Math.min(...results.map((r) => r.seconds)) : null);
export const again = (game) => Game.create({ layout: game.layout, seed: newSeed() });

export function playPage({ open, begin }) {
  const day = today(), board = dailyBoard(day), saved = store.game("daily"), daily = saved?.day === day ? saved : null, won = store.results().filter((r) => r.won), done = won.some((r) => r.day === day);
  const state = (game) => `${t("Continue")} · ${percent(game.progress)}`;
  return el("div", { class: "page" },
    el("button", { type: "button", class: "daily", id: "daily", onclick: () => (daily ? open(daily) : begin(Game.create(board))) },
      el("span", { class: "caption" }, el("small", {}, date(Date.now(), { weekday: "long", day: "numeric", month: "long" })), el("b", {}, t("Board of the Day")),
        el("small", {}, `${t(NAMES[board.layout])} · ${t("%lld tiles", placesOf(board.layout).length)}`), el("small", { class: "day-done" }, done ? [icon("check"), t("Cleared")] : daily ? state(daily) : t("Play"))),
      miniature(board.layout)),
    el("p", { class: "note" }, t("Take away two equal tiles. A tile is free when nothing lies on it and its left or right side is open. Any two flowers match, and any two seasons.")),
    el("div", { class: "layouts" }, ...Object.keys(LAYOUTS).map((layout) => {
      const game = store.game(layout), time = best(won.filter((r) => r.layout === layout));
      return el("button", { type: "button", class: "layout", "data-layout": layout, onclick: () => (game ? open(game) : begin(Game.create({ layout, seed: newSeed() }))) }, miniature(layout),
        time === null ? null : el("span", { class: "badge", role: "img", "aria-label": t("Cleared") }, icon("check")),
        el("b", {}, t(NAMES[layout])), el("small", {}, t("%lld tiles", placesOf(layout).length)), el("small", {}, game ? state(game) : time === null ? "\u00a0" : t("Best time: %@", clock(time))));
    })));
}

export function milestones(results) {
  const won = results.filter((r) => r.won);
  return [[t("First board cleared"), won.length >= 1], [t("10 boards cleared"), won.length >= 10], [t("100 boards cleared"), won.length >= 100], [t("All layouts cleared"), Object.keys(LAYOUTS).every((l) => won.some((r) => r.layout === l))],
    [t("Turtle cleared without a hint"), won.some((r) => r.layout === "turtle" && r.hints + r.shuffles === 0)], [t("Board of the day cleared"), won.some((r) => r.day !== null)]];
}

export function resultsPage() {
  const all = store.results(), results = all.filter((r) => r.won), number = (n) => n.toLocaleString(language);
  if (!results.length) return el("div", { class: "empty" }, icon("trophy"), el("h2", {}, t("No results yet")), el("p", {}, t("Your results will appear here.")));
  return el("div", { class: "page" },
    el("section", { class: "panel" },
      el("div", { class: "figures" }, figure(number(results.length), t("Boards cleared")), figure(clock(best(results)), t("Best time")), figure(duration(all.reduce((sum, r) => sum + r.seconds, 0)), t("Time spent"))),
      el("h3", {}, t("Milestones")), milestoneList(milestones(results))),
    el("section", { class: "panel" }, el("table", { class: "results" },
      el("tr", {}, ...[t("Date"), t("Layout"), t("Tiles"), t("Hints"), t("Time")].map((h) => el("th", {}, h))),
      ...results.slice(0, 100).map((r) => el("tr", { "data-result": r.id }, el("td", {}, date(r.finishedAt, { day: "numeric", month: "short" })), el("td", {}, t(NAMES[r.layout])), el("td", {}, number(r.tiles)), el("td", {}, number(r.hints)), el("td", {}, clock(r.seconds)))))));
}
