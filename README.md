# TUMBLEWORKS — Physics Sandbox

![TUMBLEWORKS bounty](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)
![TUMBLEWORKS rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/bowxxx/physics-sandbox-game/rank.svg)
![TUMBLEWORKS reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/bowxxx/physics-sandbox-game/reward.svg)

An entry for the [Make the best physics sandbox game](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300) bounty on make.fun.

**Build it. Break it. Launch it.** TUMBLEWORKS is an original 2D physics
sandbox that runs entirely from static files — no build step, no network, no
libraries. Its physics engine is hand-written verlet: every block, plank,
wheel, rope, rocket and bomb is a set of points joined by distance
constraints, so structures bend, sag, topple and fly apart the way you would
expect them to.

## How to play

Serve `game/` with any static server (or `node serve.ts`) and open
`http://localhost:8080` in desktop Chrome.

- **Toolbar (top):** Grab, Block, Plank, Steel Beam, Ball, Wheel, Rope,
  Rocket, Bomb, Spring, Pin, Eraser — each with a keyboard shortcut.
- **Build:** click to place a part, drag to lay a plank or hang a rope,
  press `R` to rotate, drag with Grab to fling parts around.
- **Play:** hold `Space` to fire every rocket, click a bomb to detonate it,
  join two parts with a spring, pin a rope to the sky and swing from it.
- **Challenges (keys 0–3):** Free Play, **Topple the Tower** (knock the red
  tower flat), **Star Collector** (touch all 3 stars), and **Goal Rush**
  (push the golden crate into the glowing goal zone). Stars and wins score
  points; placing parts scores a little too.

## What is inside

| File | Job |
| --- | --- |
| `game/src/physics.js` | Verlet engine: points, constraints, collisions |
| `game/src/parts.js` | Part factory: blocks, planks, wheels, ropes, rockets, bombs |
| `game/src/tools.js` | Toolbar tools and placement rules |
| `game/src/levels.js` | The three challenges and their win tests |
| `game/src/render.js` | Canvas drawing: sky, ground, materials, parts |
| `game/src/particles.js` | Dust, sparks, smoke, explosions, star bursts |
| `game/src/audio.js` | Synthesized WebAudio sound effects (no audio files) |
| `game/src/input.js` | Mouse and keyboard input |
| `game/src/ui.js` | Toolbar, level bar, status bar, title and win screens |
| `game/src/demo.js` | Fixed demo scenes for the screenshots (`?shot=1..4`) |
| `game/src/main.js` | Bootstrap and the main game loop |
| `main.ts` | Hands the game in: copies `game/` + `screenshots/`, writes `dossier.json` |

Sounds are synthesized live with WebAudio (thuds, pops, booms, chimes) — the
game ships no audio files and makes no network request at all.

## Screenshots

Four real renders of the game's own code in a browser, in `screenshots/`:
a rocket car flying over a toppling tower (cover), a bridge collapsing, the
Goal Rush challenge mid-play, and sandbox chaos with a rope swing.

## License

MIT — see [LICENSE](LICENSE).
