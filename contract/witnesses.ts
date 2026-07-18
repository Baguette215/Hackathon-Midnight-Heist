import { type WitnessContext } from '@midnight-ntwrk/midnight-js-protocol/compact-runtime'
import { GuardState, Resolution, type Ledger } from './managed/vault-run/contract/index.js'

export type VaultRunPrivateState = {
  traps: bigint[]
  guardState: GuardState
  sk: Uint8Array
}

export const createVaultRunPrivateState = (traps: bigint[], sk: Uint8Array): VaultRunPrivateState => ({
  traps,
  guardState: GuardState.ARMING,
  sk,
})

export const witnesses = {
  localSetTraps: ({ privateState }: WitnessContext<Ledger, VaultRunPrivateState>, x1: bigint, x2: bigint, x3: bigint, x4: bigint, x5: bigint): [VaultRunPrivateState, GuardState] => {
    privateState.traps = [x1, x2, x3, x4, x5]
    privateState.guardState = GuardState.ARMED
    return [privateState, privateState.guardState]
  },
  localCheckTrap: ({ privateState }: WitnessContext<Ledger, VaultRunPrivateState>, cell: bigint): [VaultRunPrivateState, Resolution] => [privateState, privateState.traps.includes(cell) ? Resolution.TRAP : Resolution.CLEAR],
  localSk: ({ privateState }: WitnessContext<Ledger, VaultRunPrivateState>): [VaultRunPrivateState, Uint8Array] => [privateState, privateState.sk],
}
