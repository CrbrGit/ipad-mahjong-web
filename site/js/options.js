// The settings of this game. OPTIONS are the switches beyond those that all games have: [name, text, explanation].
import { k } from "./texts.js";

export const DEFAULTS = { sounds: true, animations: true, showTimer: false, table: "felt", dimBlocked: false };
export const OPTIONS = [["dimBlocked", k("Darken Blocked Tiles"), k("Shows at a glance which tiles can be taken.")]];
