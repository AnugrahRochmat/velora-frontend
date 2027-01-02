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

`npm run format:check`, `npm run lint`, `npm run typecheck`, `npm run contract:check`, `npm test`, `npm run build`. GitHub Actions runs them on every pull request. `npm run format` fixes formatting.

## API contract

`src/api/openapi.json` is a copy of the backend's file, and `src/api/schema.d.ts` holds the types generated from it. After the backend's contract changes, run `npm run contract` here (it reads `../backend/openapi.json`) and commit both. `contract:check` fails when the types do not match the copy; it cannot tell that the copy is older than the backend's.

## Folders

| Path                            | Holds                                                         |
| ------------------------------- | ------------------------------------------------------------- |
| `src/pages.ts`, `src/router.ts` | The list of pages that the menu, addresses and tab titles use |
| `src/components/`, `src/pages/` | Screens and components                                        |
| `src/state/`                    | State: theme, running check, import, page loading, ride list  |
| `src/logic/`                    | Rules as plain functions                                      |
| `src/contract.ts`               | Types of the contract that more than one layer needs          |
| `src/api/`                      | Backend calls, the contract copy and its types                |
| `src/styles/`, `src/config.ts`  | Design tokens (a copy) and base styles; fixed numbers         |

A page that loads content puts it inside `PageContent`, which shows the loading and load-failed states, and gives it a source from `createPageContent`. The lint tool forbids imports across these layers.
