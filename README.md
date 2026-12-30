<p align="center">
  <a href="https://turbotide.duckdns.org/"><img src="docs/turbo-tide.jpg" alt="Turbo Tide — Road Combat. Made with Blood. Play in your browser." width="100%"></a>
</p>

<p align="center">
  <strong><a href="https://turbotide.duckdns.org/">▶ Play Turbo Tide</a></strong> &nbsp; · &nbsp;
  <a href="#controls">Controls</a> &nbsp; · &nbsp;
  <a href="docs/rider-guide.md">Rider guide</a> &nbsp; · &nbsp;
  <a href="#inside-the-blood-engine">Blood engine</a> &nbsp; · &nbsp;
  <a href="#build-and-test">Build and test</a>
</p>

**Turbo Tide** is a motorcycle combat racer made with **[Blood](https://blood-lang.org/)**. Race seven rivals through traffic or share the screen with up to three friends. Slipstream behind a bike, pull alongside, then decide whether to kick or save your opening for the next bend.

<p align="center">
  <a href="docs/sunset-bay.jpg"><img src="docs/sunset-bay-card.jpg" width="32%" alt="Sunset Bay, easy. A side kick at the starting line."></a>
  <a href="docs/coral-coast.jpg"><img src="docs/coral-coast-card.jpg" width="32%" alt="Coral Coast, medium. A gold baton pickup on the approach to a left turn."></a>
  <a href="docs/neon-nights.jpg"><img src="docs/neon-nights-card.jpg" width="32%" alt="Neon Nights, hard. A baton strike on the waterfront."></a>
</p>

<p align="center">
  <strong>8 riders &nbsp; · &nbsp; 3 laps &nbsp; · &nbsp; 2.4 km per lap &nbsp; · &nbsp; 252 km/h under boost</strong>
</p>

> ⭐ **Enjoyed the race?** Please star [Turbo Tide on GitHub](https://github.com/yosef2222/turbo-tide) to help more players and Blood developers find it.

## Your first race

[Open the game](https://turbotide.duckdns.org/) in a desktop browser and pick **Single Player → Sunset Bay**. For a practice run, **Tutorial** walks you through ten moves, ending with a side kick.

- **Get ahead.** Hold drift as you steer into a bend. Release when the meter turns blue to boost out of the corner.
- **Fight for space.** Watch for the attack prompt to point left or right. Kick the rider alongside you, or ride through a gold baton marker for three longer-range strikes. The first is just left of centre, 52 metres past the line.
- **Choose your rivals.** Aces chase boosts and aggressive riders try to knock you off your line. Calm riders give you space until you hit them. Then they fight back for the rest of the race.
- **Watch the traffic.** Four civilian vehicles share the road. They can cost you speed, but they never enter the standings.

## Controls

In **Multiplayer**, press <kbd>Enter</kbd> and <kbd>Space</kbd> to claim the two keyboard seats. Press <kbd>✕</kbd> on each gamepad to join. Pick a circuit with left or right, then select **Start Race**.

| Action | PlayStation layout | Arrow keys | WASD |
| :--- | :--- | :---: | :---: |
| Accelerate | R2 or ✕ | ↑ | W |
| Brake | L2 or ○ | ↓ | S |
| Steer | Left stick or D-pad | ← / → | A / D |
| Drift | R1 | Shift | Space |
| Kick or swing baton | R3 or D-pad down | J | C |
| Shield | L1 | K | Q |
| Drop bomb | □ | L | E |
| Look back | Hold △ | Hold I | Hold R |
| Join or confirm | ✕ | Enter | Space |
| Pause | Options | Esc | Esc |

Use <kbd>F</kbd> for fullscreen and <kbd>M</kbd> to mute. The [rider guide](docs/rider-guide.md) covers controller reconnection, shields, slipstreams and collision recovery.

## Inside the Blood engine

The [Blood package](engine/) runs the race **120 times per second**. Each tick reads rider inputs, updates tyre grip and lean, resolves contact and attacks, then recalculates the standings. If two bikes finish in the same tick, the engine uses how far each crossed the line to work out who got there first.

Blood compiles to **WebAssembly**. The [JavaScript host](web/game.js) feeds it controller and keyboard input, then [draws the road and riders](web/race.js) on Canvas and plays sound effects. All split-screen views read the same race state.

| Follow a mechanic | Blood source |
| :--- | :--- |
| Race clock, laps and photo finishes | [race.blood](engine/race.blood) |
| Lean, tyre slip, weight transfer and bumps | [handling.blood](engine/handling.blood) · [contact.blood](engine/contact.blood) |
| Rival tactics and retaliation | [drivers.blood](engine/drivers.blood) |
| Kicks, batons, traffic, bombs and shields | [road.blood](engine/road.blood) · [equipment.blood](engine/equipment.blood) |
| Road geometry, boost pads and hazards | [course.blood](engine/course.blood) |
| Browser interface and regression tests | [api.blood](engine/api.blood) · [tests.blood](engine/tests.blood) |

## Build and test

**To play offline**, open [TurboTide.html](TurboTide.html) on GitHub, choose **Download raw file**, then open the saved file in your browser. The file includes the engine, graphics and sound code.

**To build from source**, use Bash on Linux or WSL with [Blood](https://blood-lang.org/) 0.0.26, LLVM `wasm-ld` and Python 3. Install Node.js to include the browser integration tests.

```bash
git clone https://github.com/yosef2222/turbo-tide.git
cd turbo-tide
./build.sh
```

The [build script](build.sh) checks and tests the Blood package, compiles [game.wasm](game.wasm), and bundles the game into one HTML file. Set `BLOOD_WASM_LD` to select a specific linker. For browser-only changes, reuse the compiled engine.

```bash
python3 bundle.py
node tests/game.mjs
```

The [integration tests](tests/game.mjs) simulate keyboards and gamepads against the bundled game. They cover menu navigation, split-screen play, combat, traffic and race results. For the original game artwork and generation prompts, see [the art notes](web/art/ART.md).
