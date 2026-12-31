// Stores the app on the device and serves it from there, online or not.
// VERSION and FILES are written by scripts/stamp.py. A new version is fetched in the background and used at the next launch.
const VERSION = "37df16381b32";
const FILES = {"board.css": "b7a24a6b5090", "icons/icon-180.png": "1f8688c3480c", "icons/icon-192.png": "368796fcbf79", "icons/icon-512.png": "fb6329a2a35c", "./": "b4c112ab8a65", "js/board.js": "6a6f09cf8f46", "js/celebrate.js": "739f97b636b1", "js/daily.js": "72dd0265f616", "js/game.js": "73e9d5b41956", "js/layouts.js": "109a86f5ea0a", "js/main.js": "240120cd1828", "js/offline.js": "23f1133684f7", "js/options.js": "4a57cfd8b49d", "js/pages.js": "891156d96e68", "js/play.js": "6efeb8ea83a9", "js/random.js": "3c47e8e2c1bc", "js/settings-page.js": "46f997acdcfa", "js/settings.js": "c9687eabf3c4", "js/sounds.js": "51993cde7d0d", "js/store.js": "7faac8114cd2", "js/texts.js": "d6c6947af804", "js/ui.js": "1779d94ea99e", "js/words.js": "d36fb7549156", "manifest.webmanifest": "9f68dd4f8bba", "sounds/finish.wav": "9c30720788de", "sounds/snap.wav": "06fd5cab6c63", "style.css": "be581ff5f8f2", "tiles/0.svg": "26d23eb2f55e", "tiles/1.svg": "553ce23e2da0", "tiles/10.svg": "515285420000", "tiles/11.svg": "612e639f38c3", "tiles/12.svg": "ca88f57ea24a", "tiles/13.svg": "7ec41cf74751", "tiles/14.svg": "aa7f085d9d60", "tiles/15.svg": "231967f379c4", "tiles/16.svg": "61aea2161675", "tiles/17.svg": "7e8ea3d767e6", "tiles/18.svg": "d0ce84986cc2", "tiles/19.svg": "19002c69840f", "tiles/2.svg": "40c11610c45b", "tiles/20.svg": "033f0bfec51e", "tiles/21.svg": "11ed18d3022f", "tiles/22.svg": "8cdf64e3c572", "tiles/23.svg": "6d6f8fcb42e2", "tiles/24.svg": "7a9d7fd9140f", "tiles/25.svg": "0c2b67275af7", "tiles/26.svg": "abfefb75d5c8", "tiles/27.svg": "595847fa1217", "tiles/28.svg": "a0d00fa14711", "tiles/29.svg": "f6b1090ac366", "tiles/3.svg": "f35e3d4adc68", "tiles/30.svg": "5b409d033190", "tiles/31.svg": "53d4be1ccc48", "tiles/32.svg": "487a2e9c129e", "tiles/33.svg": "9d037ee9b011", "tiles/34.svg": "0f56d8e92455", "tiles/35.svg": "fe6afdbcaa14", "tiles/36.svg": "2da0412caf90", "tiles/37.svg": "e1d6cdf340aa", "tiles/38.svg": "0ecfab32c4c1", "tiles/39.svg": "a3fc2dcc4a8e", "tiles/4.svg": "5337f246e2c5", "tiles/40.svg": "763b12be626f", "tiles/41.svg": "4a40e0a095f2", "tiles/5.svg": "07a0e4eeeae4", "tiles/6.svg": "3aedbd448d16", "tiles/7.svg": "46642231e789", "tiles/8.svg": "1a55e8cbcf53", "tiles/9.svg": "0932b98b753e"};
const PREFIX = `mahjong-web ${self.registration.scope} `;
const CACHE = PREFIX + VERSION;

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    // All or nothing: one missing or outdated file keeps the previous version in use. Unchanged files come from that one.
    const earlier = await Promise.all((await caches.keys()).filter((name) => name.startsWith(PREFIX) && name !== CACHE).map((name) => caches.open(name)));
    const stored = async (address) => { for (const cache of earlier) { const found = await cache.match(address); if (found) return found; } };
    const responses = await Promise.all(Object.entries(FILES).map(async ([file, hash]) => {
      const address = `${file}?v=${hash}`;
      return [address, await stored(address) ?? await download(file, address, hash)];
    }));
    const cache = await caches.open(CACHE);
    await Promise.all(responses.map(([address, response]) => cache.put(address, response)));
  })());
});

/** A cache between server and device may keep old copies for hours, so a changed file has a new address, and code and data are checked. */
async function download(file, address, hash) {
  const response = await fetch(address, { cache: "reload" });
  if (!response.ok) throw new Error(`${file}: ${response.status}`);
  if (/\.(js|css|json)$/.test(file)) {
    const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", await response.clone().arrayBuffer()));
    if (!Array.from(digest, (byte) => byte.toString(16).padStart(2, "0")).join("").startsWith(hash)) throw new Error(`${file} is not the expected version`);
  }
  return response;
}

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) if (name.startsWith(PREFIX) && name !== CACHE) await caches.delete(name);
    await self.clients.claim();
  })());
});

self.addEventListener("message", (event) => { if (event.data === "use-now") self.skipWaiting(); });

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== location.origin) return;
  event.respondWith((async () => {
    const wanted = event.request.mode === "navigate" ? "./" : event.request;
    return await (await caches.open(CACHE)).match(wanted, { ignoreSearch: true }) ?? fetch(event.request);
  })());
});
