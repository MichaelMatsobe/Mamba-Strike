<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Mamba Strike (IZINYOKA)

A 3D snake game that runs in the browser. You steer a snake around a 20×20 grid, dodge the AI companion, collect food and power-ups, and try not to wrap yourself around your own tail.

Single player works out of the box. Multiplayer needs a small Socket.IO server that ships in this repo (`server.js`) — start it, and players can lobby up, chat, and race for the top score.

## Stack

- React 19 + TypeScript + Vite
- Three.js through @react-three/fiber for the 3D scene
- Tailwind CSS 4
- Zustand for game state
- Socket.IO (Express) for the multiplayer backend
- Vitest for tests

## Getting started

You need Node.js 18+ and npm.

```bash
npm install
npm run dev
```

The dev server comes up on http://localhost:3000. No API keys, no environment setup, no external services — the AI companion is a local heuristic, and the 3D scene doesn't fetch any assets from a CDN.

### Controls

| Action | How |
|---|---|
| Steer | `W` `A` `S` `D` or arrow keys |
| Touch / mobile | Swipe anywhere, or use the on-screen D-pad |
| Pause | `Space` or `Esc` |
| Camera (desktop) | Drag to orbit, scroll to zoom |
| Camera (touch) | Pinch to zoom |

### Multiplayer

The browser client connects to the game server at `http://localhost:3001` by default. Start it in a second terminal:

```bash
npm run start        # node server.js
```

Then from the menu: **Lobby → enter a call sign → Join Arena**. The match starts automatically when a second player joins (2–4 players per room). The lobby shows who's in, has a chat box, and the match view has a live scoreboard.

If your server lives somewhere else, point the client at it:

```bash
VITE_SERVER_URL=https://arena.example.com npm run dev
```

One honest caveat: the server is a relay, not an authoritative game engine. Each client simulates its own run and reports position and score; the server handles matchmaking, the lobby, chat, and scorekeeping. It won't stop a cheater, but it's plenty for a friendly game night.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Vite dev server on port 3000 |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the built `dist/` locally |
| `npm run start` / `start:prod` | Run the multiplayer server (`server.js`) |
| `npm test` | Run the Vitest suite |
| `npm run lint` / `typecheck` | TypeScript type-check (`tsc --noEmit`) |
| `npm run clean` | Delete `dist/` |

## Project layout

```
src/
  App.tsx                # Menu, settings, multiplayer entry flow
  Game.tsx               # Core game loop: input, movement, collisions, effects
  companionBrain.ts      # Heuristic AI companion (no external API)
  MultiplayerGame.tsx    # Lobby, chat, and the in-match multiplayer UI
  multiplayerClient.ts   # Socket.IO client and server URL resolution
  store.ts               # Zustand game store
  components/Scene3D.tsx # Three.js scene (lighting, grid, snakes, food)
  __tests__/             # Unit tests
server.js                # Express + Socket.IO multiplayer server
electron.js              # Optional Electron desktop shell
capacitor.config.ts      # Optional Capacitor mobile wrapper config
```

## Environment variables

| Variable | Used by | Default |
|---|---|---|
| `VITE_SERVER_URL` | Browser client | `http://localhost:3001` |
| `CORS_ORIGINS` | Server CORS allow-list (comma-separated) | `http://localhost:3000,http://localhost:3002` |
| `PORT` | Server listen port | `3001` |

## Notes

- The heavy three.js bundle is lazy-loaded: the menu stays light, and the 3D chunk only downloads once a run starts.
- Desktop (Electron) and mobile (Capacitor) configs are included, but the web build is the primary target.
- `npm audit` currently reports some vulnerabilities in the dependency tree (a couple of them critical). Worth a look before shipping something public.
