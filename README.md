# Midnight Heist: Shadow Protocol

**The map stays hidden. Every move is proven.**

A two-player cyber-noir stealth game for the Midnight Gaming Track. The Guardian privately commits a 6×6 security map. The Infiltrator reaches the vault through a public route, receiving only the proof-required outcome for each entered tile.

## Why Midnight

Ordinary games need a trusted server to keep the Guardian’s traps secret and report outcomes honestly. Shadow Protocol uses a Compact commitment: the Guardian cannot move traps after committing, and the game discloses only safe/trap outcomes rather than the complete map.

| Private | Public |
| --- | --- |
| Guardian’s five trap positions | Board commitment |
| Guardian’s commitment salt | Current position |
| Unvisited trap locations | Lives, turns, scanner charges |
| | Last result and winner |

## Rules

- Guardian places exactly five traps; entrance and vault are always safe.
- Infiltrator starts at the lower-left entrance and moves orthogonally.
- Three lives, twelve turns, two scanner charges.
- Scanner reveals an adjacent-trap count, never locations.
- The vault wins for the Infiltrator; zero lives or twelve turns wins for the Guardian.

## Modes

**Simulation Mode** is a playable, clearly labelled local demo. It holds the Guardian board inside the simulation adapter and never calls a result “Midnight verified.”

**Real Midnight mode** is an intentional adapter seam. It does not invent wallet APIs. Generated Compact bindings, a configured local devnet, and current DApp Connector providers must be added to `src/midnight/realAdapter.ts` before it can transact.

## Architecture

```text
src/game/          Domain types, constants, validation
src/midnight/      Typed adapter interface, simulation and real-mode boundary
contract/          Compact source and compiler output
src/App.tsx        Role-aware Guardian/Infiltrator presentation
```

The Compact source is [`contract/vault-run.compact`](contract/vault-run.compact). It implements creation, joining, adjacent moves, a commitment-backed trap resolution, and terminal state. The scanner/lives/turn-limit UX are currently exercised in simulation; extending the circuit with a commitment-backed scanner count is the next real-network milestone.

## Install and run

```bash
npm install
npm run start
```

Use Simulation Mode for a two-role demo in one browser: place traps, commit, join as Infiltrator, move, and scan.

## Compact and local devnet

```bash
compact update 0.31.1
npm run compile:contract
```

The compiler generates proving/verifying keys and TypeScript/JavaScript bindings. For real local deployment, follow Midnight’s current Hello World local-devnet flow: start the proof environment, then deploy and exercise contract circuits with funded local wallets. [Official guide](https://docs.midnight.network/getting-started/hello-world)

## Functional Midnight contract path

The project includes a version-pinned Midnight JS integration for the generated Vault Run bindings. It uses a local Midnight node, indexer, and proof server to exercise the real contract flow: deploy a hidden trap map, join from a second wallet, advance, and prove a safe/trap resolution.

```bash
npm run midnight:up
npm run test:midnight:local
npm run midnight:down
```

`test:midnight:local` is intentionally separate from `npm test` because it starts wallets and needs Docker services. The Preview configuration is in `src/midnight/nodeConfig.ts`; a real Preview run still requires funded Guardian and Infiltrator wallet credentials plus a reachable proof server. No wallet secret is embedded in this repository.

## Tests

```bash
npm test
npm run build
npm run compile:contract
```

## Known limitations

- Real DApp Connector and indexer wiring is not configured; the UI will not fake it.
- The current Compact circuit does not yet enforce scanner counts, lives, or the twelve-turn limit. Simulation covers the playable UX while that circuit extension is implemented and tested.
- A production game needs timeout/forfeit logic if the Guardian refuses to resolve a pending move.

## Two-minute demo

1. Explain that a trusted game server normally owns the secret map.
2. In Simulation Mode, place five Guardian traps and commit the map.
3. Join as Infiltrator and make an adjacent move.
4. Show the proof-progress panel and safe/trap result.
5. Scan from the current tile: only a count is revealed.
6. Open the technical panel and contrast private map/salt with public commitment and outcomes.

## Attribution and AI transparency

See [ATTRIBUTION.md](ATTRIBUTION.md). AI-assisted development tools were used for implementation, code review, documentation, and design iteration; all game rules and privacy claims are documented in the repository and verified only where stated.
