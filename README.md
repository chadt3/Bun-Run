# Hot Dog Bounce Escape 🌭

A silly, wobbly escape game for the browser. A floppy hot dog bounces through a trampoline park, room by room. You build up **Bounce Power** by walking and bouncing, and open **math doors** to get to each exit.

It's built for an **iPhone held sideways** and has big on-screen buttons. It also works on a computer with a keyboard.

## Version 1 includes

- **Two players:**
  - **Little:** counting, adding within 10, biggest and smallest.
  - **Big:** times tables 1–10.
- **Saving:** each player's progress is saved on the device.
- **Math doors:** each one has 3 big answer buttons and a 🔊 read-aloud button.
  - A wrong answer just fades out. There's no penalty.
  - Questions get a little harder after 3 first-try answers in a row, and a little easier after 2 missed questions in a row.
- **Bounce Power ⚡:** walking adds a little and every trampoline bounce adds more. It never goes down.
  - Each room's exit gate needs a minimum amount, shown on the gate and as a green mark on the meter.
- **5 rooms:**
  1. The Lobby
  2. Dinosaur Block Maze (push the block)
  3. The Ball Pit (tap jump to swim, and look for a secret star)
  4. Giant Trampoline (bounces in a row go higher)
  5. Dodgeball Room (✋ grab and throw at 3 targets)
- **Rewards:** a trophy for every room, and a bonus ⭐ for a room with no wrong answers. Finishing the Lobby unlocks the **ketchup** topping, which you can switch on or off with the bottle on the player card.

## Play it on the iPhone

1. Open the GitHub Pages link in Safari.
2. Tap **Share → Add to Home Screen**.
3. Open it from the Home Screen icon. It runs full screen and works without internet.

Saved progress is safest in the Home Screen app: Safari can clear website data that hasn't been used for a few days, but it doesn't do that to Home Screen apps.

Sound effects follow the ring/silent switch. The read-aloud voice still talks when the switch is on silent.

## Controls

| | iPhone | Computer |
|---|---|---|
| Move | ◀ ▶ (hold, or slide your finger between them) | Arrow keys / A D |
| Jump / swim | big ⬆ | Space / W / ↑ |
| Grab / throw (dodgeball room) | ✋ | E |
| Answer a math door | tap a button | 1 / 2 / 3 |
| Leave a math door | small ✖ | Esc |

**Grown-ups:** to reset a player's progress, press and hold the ⚙ on the start screen for 3 seconds.

## Run it on a computer

There's no build step. Serve the folder with any static web server:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. On the local server the offline cache is switched off, so code changes show up straight away. To test it anyway, open http://localhost:8000/?sw=1.

To try it on a phone on the same Wi-Fi, open `http://<computer's-ip>:8000`. Offline mode only works over https (GitHub Pages).

## Tests

```bash
npm test
```

The tests use Node's built-in test runner, so there's nothing to install. They check:
- The math questions are correct.
- The answer buttons are 3 different numbers and include the right one.
- The difficulty moves up and down correctly.
- Saves load safely, even when they are broken or half-filled.
- Every room is set up properly.
- The offline file list includes every game file.

## Deploy to GitHub Pages

In the repo, go to **Settings → Pages → Build and deployment**, choose **Deploy from a branch**, pick `main` and `/ (root)`, then save. The `.nojekyll` file makes Pages serve the files as they are.

After changing the game, the Home Screen app picks up the new version the *second* time it's opened. If you add a new file under `src/`, also add it to the `FILES` list in `sw.js`; `npm test` will remind you.

## Changing things

- **Tuning:** `src/config.js` holds all the tuning numbers:
  - How much Bounce Power walking and trampolines give.
  - Each room's gate minimum (`CFG.gates`).
  - Run and jump speeds.
  - How quickly the math gets harder or easier.
- **Player names:** they're in `PROFILES` in `src/config.js`.
- **Room layouts:** they're plain data files in `src/rooms/`. Each one lists:
  - Platforms (`blocks`)
  - Trampolines
  - Math doors
  - The Bounce Power gate
  - The exit
- **Math questions:** they live in `src/math/`. Those files don't use Phaser, so they can be tested in Node.

## How it's built

- [Phaser 3](https://phaser.io) (3.90, the Arcade Physics build), copied into `vendor/` so the game doesn't need the internet. Its licence is in `vendor/PHASER-LICENSE.md`.
- All the art is drawn in code from simple rounded shapes, so there are no image files apart from the app icons. To redraw the icons, run `tools/make-icons.mjs`.
- The sounds are made with Web Audio and the read-aloud uses the phone's built-in voice, so there are no sound files.
- Physics moves one invisible box. The hot dog you see follows it with springy squash, stretch, lean and googly eyes. That's a faked wobble, not a ragdoll.
- Saving uses `localStorage` under the key `hotdog-bounce-escape`, in a versioned format. Broken saves are repaired instead of crashing the game.
