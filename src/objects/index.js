// Sets up each room's special toys from its data file. Each toy returns an object with
// update(dt, controls) and optionally env(env) (e.g. env.swimming), afterFinish(dt), destroy().
import { setupPushBlocks, setupBallPit, setupDodgeball, setupSecretStar } from './specials.js';
import { setupSoftPits, setupStars } from './common.js';
import { setupTower } from './tower.js';
import { setupZiplines } from './zipline.js';
import { setupCannon } from './cannon.js';
import { setupWipeout } from './wipeout.js';
import { setupBalloons } from './balloons.js';
import { setupSlide } from './slide.js';
import { setupCastle } from './castle.js';
import { setupFinale } from './finale.js';

export function setupSpecials(scene, R) {
  const out = [];
  const { player, solids } = scene;
  if (R.pushBlocks) out.push(setupPushBlocks(scene, R.pushBlocks, player, solids));
  if (R.ballPit) {
    const pit = setupBallPit(scene, R.ballPit, player, solids);
    out.push({ ...pit, env: (e) => (e.swimming = pit.isSwimming()) });
  }
  if (R.secretStar) out.push(setupSecretStar(scene, R.secretStar, player));
  if (R.dodgeball) out.push(setupDodgeball(scene, R.dodgeball, player, solids, scene.doors.map((d) => d.zone)));
  if (R.softPits) out.push(setupSoftPits(scene, R.softPits));
  if (R.stars) out.push(setupStars(scene, R.stars));
  if (R.tower) out.push(setupTower(scene, R.tower));
  if (R.ziplines) out.push(setupZiplines(scene, R.ziplines));
  if (R.cannon) out.push(setupCannon(scene, R.cannon));
  if (R.wipeout) out.push(setupWipeout(scene, R.wipeout));
  if (R.balloons) out.push(setupBalloons(scene, R.balloons));
  if (R.slide) out.push(setupSlide(scene, R.slide));
  if (R.castle) out.push(setupCastle(scene, R.castle));
  if (R.finale) out.push(setupFinale(scene, R.finale));
  return out;
}
