import { CFG, chooseGameWidth } from './config.js';
import { store } from './state.js';
import { installKeyboard } from './controls.js';
import { installAudioUnlock } from './audio.js';
import { BootScene } from './scenes/Boot.js';
import { TitleScene } from './scenes/Title.js';
import { MapScene } from './scenes/Map.js';
import { RoomScene } from './scenes/Room.js';
import { UIScene } from './scenes/UI.js';
import { MathDoorScene } from './scenes/MathDoor.js';
import { RewardScene } from './scenes/Reward.js';
import { ToppingsScene } from './scenes/Toppings.js';

CFG.width = chooseGameWidth();

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#6a4bc4',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: CFG.width,
    height: CFG.height,
  },
  physics: {
    default: 'arcade',
    arcade: { gravity: { y: CFG.gravity }, debug: false },
  },
  input: { activePointers: 4 },
  disableContextMenu: true,
  // Scene order = drawing order: UI draws over the room, MathDoor over both.
  scene: [BootScene, TitleScene, MapScene, RoomScene, UIScene, MathDoorScene, RewardScene, ToppingsScene],
});

installKeyboard();
installAudioUnlock();

// Save when the app is closed or hidden.
const saveNow = () => store.save();
window.addEventListener('pagehide', saveNow);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) saveNow();
});

// Stop iOS double-tap zoom and long-press menus inside the game.
document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });
document.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });

// Offline support once installed (skipped on localhost so edits show up straight away;
// add ?sw=1 to the address to test it locally).
const isLocal = ['localhost', '127.0.0.1'].includes(location.hostname);
if ('serviceWorker' in navigator && (!isLocal || location.search.includes('sw=1'))) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

window.__game = game; // handy for debugging in the browser console
