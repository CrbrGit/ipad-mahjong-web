# Mahjong for the web

**Play it: https://crbrgit.github.io/ipad-mahjong-web/**

Mahjong solitaire, the game of taking away matching tiles, as a web app for the iPad, usable offline from the Home Screen. Eight layouts from 44 to 144 tiles, a board of the day, hints, shuffling and undo without limit. Every board is dealt so that it can be cleared. English and French. No ads, no purchases, no tracking.

No server code, no build step, no libraries. The app only connects to the server it comes from. The [iPad app](https://github.com/CrbrGit/ipad-mahjong) follows the same rules and reads the same backup files. Sisters: [2048](https://github.com/CrbrGit/ipad-2048-web), [solitaire](https://github.com/CrbrGit/ipad-solitaire-web), [word search](https://github.com/CrbrGit/ipad-wordsearch-web), [jigsaw](https://github.com/CrbrGit/ipad-jigsaw-web) and [colouring](https://github.com/CrbrGit/ipad-coloring-web).

| ![The turtle](docs/turtle.jpg) | ![The layouts](docs/play.jpg) |
|---|---|

## Publish

Every push to `main` that passes the tests is published on GitHub Pages. For a server of your own:

Copy the contents of `site/` to any folder of a web server with **HTTPS and a certificate the iPad trusts**, and correct types for `.js`, `.svg` and `.webmanifest` files.

On the iPad: open the address in Safari, Share, Add to Home Screen. Open it from the icon while online and wait until Settings shows "Ready to play without internet". Games and results stay on the iPad and belong to the address: keep it, and make a backup in Settings now and then. Deleting the icon deletes them too.

## Change

After any change in `site/`, run `scripts/stamp.py`: devices fetch the new version in the background and use it at the next launch.

| Part | Where |
|---|---|
| Rules | `site/js/game.js` |
| Layouts | `site/js/layouts.js` |
| The tiles on the screen | `site/js/board.js`, `site/board.css` |
| The faces | `site/tiles`, drawn by `scripts/tiles.py`; the characters are outlines from Noto Serif CJK (SIL Open Font License) |
| Pages | `site/js/pages.js`, `settings-page.js`, `play.js` |
| Stored data and backup | `site/js/store.js` |
| Offline | `site/sw.js`, `site/js/offline.js` |
| Texts | `site/js/words.js`, `texts.js` |
| Rules and file formats in words | [docs/SPEC.md](docs/SPEC.md) |

Tests: `scripts/test.sh prepare` once, then `scripts/test.sh`, or `scripts/test.sh rules` for one suite. They need only Docker and Python, and run in WebKit, Safari's engine. On GitHub they run at every push. `tests/vectors.json` holds examples that the iPad app has to reproduce.

The files `main.js`, `play.js`, `store.js`, `offline.js`, `settings.js`, `settings-page.js`, `texts.js`, `ui.js`, `celebrate.js`, `random.js`, `sounds.js`, `style.css` and the scripts are the same in all four of these games.

## Licence

[MIT](LICENSE). Pictures and sounds were made for this app.
