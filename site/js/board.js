// The tiles on the screen.
import { boardOf } from "./game.js";
import { calm } from "./play.js";
import { settings } from "./settings.js";
import { play } from "./sounds.js";
import { k, t } from "./texts.js";
import { ask, el, iconButton } from "./ui.js";

/** Width to height of a tile, and how far each layer is shifted, in widths. */
const RATIO = 4 / 3, SHIFT = 0.1;
const HONOURS = [k("East wind"), k("South wind"), k("West wind"), k("North wind"), k("Red dragon"), k("Green dragon"), k("White dragon")], SETS = [k("%lld of circles"), k("%lld of bamboo"), k("%lld of characters")];
const nameOf = (face) => (face < 27 ? t(SETS[Math.floor(face / 9)], face % 9 + 1) : face < 34 ? t(HONOURS[face - 27]) : face < 38 ? t("Flower %lld", face - 33) : t("Season %lld", face - 37));

/** Size and position of all tiles so that a layout fills `width` by `height`. */
export function arrange(layout, width, height, most = 92) {
  const { places } = boardOf(layout), max = (f) => Math.max(...places.map(f)), columns = max((p) => p.x) / 2 + 1, rows = max((p) => p.y) / 2 + 1, layers = max((p) => p.z);
  const w = Math.min(most, width / (columns + SHIFT * (layers + 1)), height / ((rows + SHIFT * (layers + 1)) * RATIO)), h = w * RATIO, d = w * SHIFT;
  const left = (width - columns * w + (layers - 1) * d) / 2, top = (height - rows * h + (layers - 1) * d) / 2;
  return { w, h, d, at: places.map(({ x, y, z }) => [left + x / 2 * w - z * d, top + y / 2 * h - z * d]) };
}

/** A small picture of a layout. */
export function miniature(layout) {
  const canvas = el("canvas", { width: 480, height: 300, "aria-hidden": "true" }), ctx = canvas.getContext("2d"), { w, h, d, at } = arrange(layout, 460, 280, 44), { places } = boardOf(layout);
  at.forEach(([x, y], i) => {
    ctx.fillStyle = "#8d6f3a"; ctx.beginPath(); ctx.roundRect(x + 10 + d, y + 10 + d, w - 1, h - 1, 3); ctx.fill();
    ctx.fillStyle = `hsl(45 60% ${Math.min(97, 80 + places[i].z * 5)}%)`; ctx.beginPath(); ctx.roundRect(x + 10, y + 10, w - 1.5, h - 1.5, 3); ctx.fill();
  });
  return canvas;
}

export function createBoard(game, host) {
  const surface = el("div", { class: "surface" });
  const tiles = game.board.places.map((_, i) => el("button", { type: "button", class: "mj", "data-tile": String(i), onclick: () => tap(i) }, el("img", { alt: "", draggable: false })));
  surface.append(...tiles);
  let chosen = null, asking = false;

  function draw() {
    tiles.forEach((tile, i) => {
      const there = game.there[i], free = there && game.isFree(i), src = `tiles/${game.faces[i]}.svg`, img = tile.firstChild;
      if (img.getAttribute("src") !== src) img.src = src;
      tile.classList.toggle("gone", !there);
      tile.classList.toggle("blocked", there && !free);
      tile.classList.toggle("chosen", i === chosen);
      tile.disabled = !there;
      // For VoiceOver only the tiles that can be taken count.
      tile.setAttribute("aria-label", nameOf(game.faces[i]));
      tile.setAttribute("aria-hidden", String(!free));
      tile.tabIndex = free ? 0 : -1;
      tile.setAttribute("aria-pressed", String(i === chosen));
    });
    surface.classList.toggle("dim", settings.dimBlocked);
  }
  const again = (tile, name) => { tile.classList.remove(name); void tile.offsetWidth; tile.classList.add(name); };

  function tap(i) {
    if (host.over) return;
    if (!game.isFree(i)) { again(tiles[i], "shake"); return; }
    if (chosen === null || chosen === i || !game.matches(chosen, i)) { chosen = chosen === i ? null : i; draw(); return; }
    const first = chosen;
    chosen = null;
    game.remove(first, i);
    play("snap");
    host.changed();
    draw();
    if (game.isWon) setTimeout(won, calm.matches ? 0 : 350); else setTimeout(check, 450);
  }
  const won = () => host.complete({ detail: t("You cleared all %lld tiles.", game.there.length), figures: [[String(game.there.length), t("Tiles")], [String(game.hints), t("Hints")]], buttons: game.day === null ? [[t("New Game"), "again"]] : [] });
  function shuffle() {
    chosen = null;
    if (!game.shuffle()) return false;
    host.changed();
    again(surface, "shuffled");
    draw();
    return true;
  }
  /** Offers help when no pair is left. */
  async function check() {
    if (asking || host.over || game.isWon || game.pairs().length) return;
    asking = true;
    const answer = await ask(t("No more pairs"), t("Shuffle the tiles that are left, or take back your last moves."), [[t("Undo"), "undo", ""], [t("Shuffle"), "shuffle", "main"]]);
    if (answer === "shuffle" && !shuffle()) await ask(t("No more pairs"), t("Neither can shuffling help: the last tiles lie on each other."), [[t("Undo"), "undo", "main"]]).then(back);
    else if (answer === "undo") back();
    asking = false;
  }
  /** To the last position with a choice. */
  function back() {
    do { if (!game.undo()) break; } while (game.pairs().length < 2 && game.past.length);
    host.changed();
    draw();
  }
  function hint() {
    if (host.over) return;
    const [pair] = game.pairs();
    if (!pair) { check(); return; }
    game.hints++;
    host.changed();
    for (const i of pair) { again(tiles[i], "hinted"); setTimeout(() => tiles[i].classList.remove("hinted"), 2600); }
  }

  return {
    element: surface,
    buttons: [iconButton("shuffle", t("Shuffle"), () => { if (!host.over) shuffle(); }, { id: "shuffle" }), iconButton("bulb", t("Hint"), hint, { id: "hint" })],
    status: () => [["left", t("%lld tiles", game.left)], ["pairs", t("%lld pairs possible", game.pairs().length)]],
    layout({ left, top, width, height }) {
      const { w, h, d, at } = arrange(game.layout, width - 20, height - 14);
      surface.style.setProperty("--w", `${w}px`);
      surface.style.setProperty("--h", `${h}px`);
      surface.style.setProperty("--d", `${d}px`);
      tiles.forEach((tile, i) => { tile.style.left = `${left + 10 + at[i][0]}px`; tile.style.top = `${top + 4 + at[i][1]}px`; });
      draw();
    },
    start() { setTimeout(check, 300); },
    undone() { chosen = null; draw(); check(); },
    restyle: draw,
    restart: () => new game.constructor({ id: crypto.randomUUID(), day: game.day, layout: game.layout, seed: game.seed }),
  };
}
