# Velora Frontend

Web dashboard for Velora, a cycling tracker and planner. Vue 3 + Vite + TypeScript. Talks to velora-backend through its OpenAPI contract.

## Branches

- `main`: released code.
- `develop`: integration branch. Pull requests target this branch.
- `feature/<task-id>-<slug>` and `fix/<task-id>-<slug>`: created from `develop`.

## Local setup

Needs Node 26. The frontend has no settings, so no `.env` file is needed.

```
npm ci
```

## Run

| What             | Command                                                                        |
| ---------------- | ------------------------------------------------------------------------------ |
| Development      | `npm run dev`. Requests to `/api` go to the backend on `http://127.0.0.1:4681` |
| Production build | `npm run build`. The backend serves the result, `dist/`                        |

## Checks

`npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`. GitHub Actions runs them on every pull request. `npm run format` fixes formatting.

## Folders

| Path                            | Holds                                                              |
| ------------------------------- | ------------------------------------------------------------------ |
| `src/pages.ts`, `src/router.ts` | The list of pages that the menu, addresses and tab titles use      |
| `src/components/`, `src/pages/` | Screens and components                                             |
| `src/state/`                    | State, such as the theme choice                                    |
| `src/styles/`                   | Design tokens (a copy of the design system's file) and base styles |

`src/logic/` and `src/api/` hold rules and backend calls once there are any. The lint tool forbids imports across these layers.
