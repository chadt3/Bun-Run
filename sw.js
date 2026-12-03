// Offline support: after the first visit the whole game is stored on the phone.
// Strategy: answer from the cache straight away, and refresh the cache in the background,
// so a new version shows up the next time the game is opened.
// If you add a file to the game, add it to FILES below (a test checks src/ files are listed).
const CACHE = 'hotdog-bounce-v2';

const FILES = [
  './',
  'index.html',
  'manifest.webmanifest',
  'vendor/phaser-arcade-physics.min.js',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/apple-touch-icon.png',
  'src/art.js',
  'src/audio.js',
  'src/config.js',
  'src/controls.js',
  'src/main.js',
  'src/math/adaptive.js',
  'src/math/big.js',
  'src/math/choices.js',
  'src/math/little.js',
  'src/objects/Gates.js',
  'src/objects/HotDog.js',
  'src/objects/Trampoline.js',
  'src/objects/balloons.js',
  'src/objects/cannon.js',
  'src/objects/castle.js',
  'src/objects/common.js',
  'src/objects/finale.js',
  'src/objects/index.js',
  'src/objects/slide.js',
  'src/objects/specials.js',
  'src/objects/tower.js',
  'src/objects/wipeout.js',
  'src/objects/zipline.js',
  'src/rooms/balloons.js',
  'src/rooms/ballpit.js',
  'src/rooms/bigtramp.js',
  'src/rooms/cannon.js',
  'src/rooms/castle.js',
  'src/rooms/dino.js',
  'src/rooms/dodgeball.js',
  'src/rooms/finale.js',
  'src/rooms/index.js',
  'src/rooms/lobby.js',
  'src/rooms/slide.js',
  'src/rooms/tower.js',
  'src/rooms/wipeout.js',
  'src/rooms/zipline.js',
  'src/save.js',
  'src/scenes/Boot.js',
  'src/scenes/Map.js',
  'src/scenes/MathDoor.js',
  'src/scenes/Reward.js',
  'src/scenes/Room.js',
  'src/scenes/Title.js',
  'src/scenes/Toppings.js',
  'src/scenes/UI.js',
  'src/speech.js',
  'src/state.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const cached = await cache.match(req, { ignoreSearch: true });
      const fresh = fetch(req)
        .then((res) => {
          if (res && res.ok) cache.put(req, res.clone());
          return res;
        })
        .catch(() => null);
      if (cached) {
        event.waitUntil(fresh);
        return cached;
      }
      return (await fresh) || new Response('Offline', { status: 503 });
    }),
  );
});
