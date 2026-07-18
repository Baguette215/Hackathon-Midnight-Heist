# Vault Run: verifiable hidden traps

Vault Run uses Midnight to guarantee fair play without exposing the Guard’s strategy.

- The Guard privately selects five trap cells and commits them with a secret salt.
- The Robber’s adjacent movement is public game state.
- On each entered cell, the Guard proves `CLEAR` or `TRAP` from the original commitment.
- The contract reveals the outcome and keeps every unvisited trap private.

The web client does **not** generate traps, track hidden trap state, or resolve outcomes. It only
renders public contract state and submits wallet-authorized actions. See
[`vault-run.compact`](vault-run.compact).

The protocol intentionally does not solve liveness: a Guard could refuse to resolve a pending
move. Preview production work needs a timeout and forfeit policy.
