# AGENTS.md

## Cursor Cloud specific instructions

### Project overview

Rocket Engine Design Simulator (REDS) — a Next.js 14 single-page app with a 3D engine viewer (Three.js / React Three Fiber), physics simulation API routes, and an AI optimizer. No database, no auth, no external services.

### Services

| Service | Command | Port | Notes |
|---------|---------|------|-------|
| Next.js dev server | `npm run dev` | 3000 | Main app — frontend + API routes |

The Python `ai-service/` directory contains a standalone CLI tool (not integrated into the running app). The `/api/optimize` route uses its own TypeScript heuristic optimizer.

### Common commands

See `package.json` scripts. Key ones:

- **Dev server:** `npm run dev`
- **Lint:** `npm run lint`
- **Tests:** `npx jest`
- **Build:** `npm run build` (currently fails due to pre-existing lint errors in strict mode)

### Caveats

- **ESLint setup:** The repo ships without an ESLint config. Running `npm run lint` for the first time triggers an interactive prompt. The update script installs `eslint@^8` and `eslint-config-next@^14` and creates `.eslintrc.json` (strict mode). ESLint 9 is incompatible with Next.js 14's lint integration.
- **Production build:** `npm run build` fails due to pre-existing lint errors (`no-unused-vars`, `no-explicit-any`). The dev server (`npm run dev`) works fine since it does not run lint on startup.
- **Simulation is real-time:** The app auto-simulates as parameters change — there is no separate "Run Simulation" button.
- **Path alias:** TypeScript uses `@/*` → `./src/*` (configured in `tsconfig.json` and mirrored in `jest.config.js`).
