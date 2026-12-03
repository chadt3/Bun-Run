// Zip lines over the foam lava. Grab the handle (✋, or just jump into it), whizz along,
// and let go (✋ or ⬆) whenever you like. Holding on to the end always lands you safely.
import { TEXT } from '../art.js';
import { sfx } from '../audio.js';
import { speak } from '../speech.js';

const HANG = 75; // the hot dog hangs this far below the handle

export function setupZiplines(scene, defs) {
  const player = scene.player;
  scene.registry.set('showGrab', true);
  let hinted = false;

  const lines = defs.map((d) => {
    const len = Math.hypot(d.x2 - d.x1, d.y2 - d.y1);
    const g = scene.add.graphics().setDepth(19);
    // posts + rope
    g.fillStyle(0x4b4b6b, 1);
    g.fillRoundedRect(d.x1 - 8, d.y1 - 60, 16, (d.ground1 ?? d.y1 + 130) - d.y1 + 60, 6);
    g.fillRoundedRect(d.x2 - 8, d.y2 - 60, 16, (d.ground2 ?? d.y2 + 130) - d.y2 + 60, 6);
    g.lineStyle(5, 0x3b2a5a, 1);
    g.lineBetween(d.x1, d.y1 - 40, d.x2, d.y2 - 40);
    const handle = scene.add.container(d.x1, d.y1).setDepth(28);
    const hg = scene.add.graphics();
    hg.fillStyle(0x7b5cff, 1);
    hg.fillCircle(0, -40, 12);
    hg.lineStyle(5, 0x3b2a5a, 1);
    hg.lineBetween(0, -40, 0, -6);
    hg.fillStyle(0xffd23f, 1);
    hg.fillRoundedRect(-32, -10, 64, 16, 8);
    handle.add(hg);
    const hint = scene.add.text(0, -90, '✋', TEXT(52)).setOrigin(0.5);
    handle.add(hint);
    scene.tweens.add({ targets: hint, y: -105, duration: 400, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    return { ...d, len, dir: { x: (d.x2 - d.x1) / len, y: (d.y2 - d.y1) / len }, t: 0, handle, hint, busy: false };
  });

  const posAt = (l, t) => ({ x: l.x1 + (l.x2 - l.x1) * t, y: l.y1 + (l.y2 - l.y1) * t });

  function sendHandleBack(l) {
    l.busy = true;
    scene.time.delayedCall(900, () => {
      scene.tweens.addCounter({
        from: l.t,
        to: 0,
        duration: 1200,
        ease: 'Sine.inOut',
        onUpdate: (tw) => {
          l.t = tw.getValue();
          const p = posAt(l, l.t);
          l.handle.setPosition(p.x, p.y);
        },
        onComplete: () => {
          l.t = 0;
          l.busy = false;
          l.hint.setVisible(true);
        },
      });
    });
  }

  function ride(l) {
    player.hold();
    l.hint.setVisible(false);
    let v = 260;
    sfx.sproing(0.3);
    speak('Wheee!');
    scene.takeover = {
      update(dt, controls) {
        v = Phaser.Math.Clamp(v + 1260 * l.dir.y * dt + 60 * dt, 220, 900);
        l.t = Math.min(1, l.t + (v * dt) / l.len);
        const p = posAt(l, l.t);
        l.handle.setPosition(p.x, p.y);
        player.facing = Math.sign(l.dir.x) || 1;
        player.placeAt(p.x, p.y + HANG, l.dir.x * v, l.dir.y * v);
        const letGo = controls.jumpPressed || controls.grabPressed;
        if (letGo || l.t >= 1) {
          scene.takeover = null;
          player.release(l.dir.x * v * (l.t >= 1 ? 0.35 : 0.8), letGo ? -260 : 0);
          sfx.jump();
          sendHandleBack(l);
        }
      },
      cancel() {
        sendHandleBack(l);
      },
    };
  }

  return {
    update(dt, controls) {
      if (scene.takeover || scene.respawning) {
        scene.registry.set('grabReady', false);
        return;
      }
      let near = null;
      for (const l of lines) {
        if (l.busy) continue;
        const dx = Math.abs(player.x - l.handle.x);
        const dy = player.y - (l.handle.y + HANG);
        const grabbable = dx < 70 && Math.abs(dy) < 90;
        // jumping up into the handle grabs it too
        const jumpedIn = !player.onGround && dx < 45 && Math.abs(dy) < 40;
        if (grabbable) near = l;
        if (jumpedIn || (grabbable && controls.grabPressed)) {
          ride(l);
          return;
        }
      }
      scene.registry.set('grabReady', !!near);
      if (near && !hinted) {
        hinted = true;
        speak('Grab the zip line! Tap the hand!');
      }
    },
    destroy() {
      scene.registry.set('showGrab', false);
      scene.registry.set('grabReady', false);
    },
  };
}
