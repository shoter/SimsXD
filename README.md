# SimsXD

A small life simulation in the browser, built with three.js. Modry is 40, wears blue, and never leaves his flat. Keep him fed, clean, rested and entertained.

## Playing

- Click furniture, or Modry himself, to choose something to do. Click the floor to walk there.
- Actions queue up. Click one in the queue to cancel it.
- With **Free will** on, Modry looks after himself when he has nothing to do.
- Food runs out. Order groceries, and work at the computer to pay for them.
- Drag to rotate, scroll to zoom, right-drag or WASD to move the camera.
- Space pauses, 1/2/3 set the speed, V changes the walls, F follows Modry.

The game saves itself in the browser.

## Development

```
npm install
npm run dev
npm test
npm run build
```

| File | Contents |
| --- | --- |
| `src/layout.js` | Floor plan and furniture positions, in metres |
| `src/actions.js` | Everything Modry can do and what it changes |
| `src/sim.js` | Game rules, no rendering |
| `src/nav.js` | Path-finding |
| `src/flat.js`, `src/modry.js` | 3D models and animation |
| `src/main.js`, `src/hud.js` | Scene, input and interface |

## Deployment

`.github/workflows/deploy.yml` tests, builds and publishes every push to `main` to GitHub Pages. Pages has to be switched on once: Settings > Pages > Source: **GitHub Actions**.
