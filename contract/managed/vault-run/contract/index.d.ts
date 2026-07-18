import type * as __compactRuntime from '@midnight-ntwrk/compact-runtime';

export enum GuardState { ARMING = 0, ARMED = 1 }

export enum TurnState { ROBBER_MOVE = 0, GUARD_RESOLVE = 1, COMPLETE = 2 }

export enum Resolution { CLEAR = 0, TRAP = 1 }

export enum Result { IN_PROGRESS = 0, GUARD_WINS = 1, ROBBER_WINS = 2 }

export type Witnesses<PS> = {
  localSetTraps(context: __compactRuntime.WitnessContext<Ledger, PS>,
                _x1_0: bigint,
                _x2_0: bigint,
                _x3_0: bigint,
                _x4_0: bigint,
                _x5_0: bigint): [PS, GuardState];
  localCheckTrap(context: __compactRuntime.WitnessContext<Ledger, PS>,
                 cell_0: bigint): [PS, Resolution];
  localSk(context: __compactRuntime.WitnessContext<Ledger, PS>): [PS, Uint8Array];
}

export type ImpureCircuits<PS> = {
  beginRun(context: __compactRuntime.CircuitContext<PS>): __compactRuntime.CircuitResults<PS, []>;
  advance(context: __compactRuntime.CircuitContext<PS>, cell_0: bigint): __compactRuntime.CircuitResults<PS, []>;
  resolveStep(context: __compactRuntime.CircuitContext<PS>): __compactRuntime.CircuitResults<PS, []>;
}

export type ProvableCircuits<PS> = {
  beginRun(context: __compactRuntime.CircuitContext<PS>): __compactRuntime.CircuitResults<PS, []>;
  advance(context: __compactRuntime.CircuitContext<PS>, cell_0: bigint): __compactRuntime.CircuitResults<PS, []>;
  resolveStep(context: __compactRuntime.CircuitContext<PS>): __compactRuntime.CircuitResults<PS, []>;
}

export type PureCircuits = {
}

export type Circuits<PS> = {
  beginRun(context: __compactRuntime.CircuitContext<PS>): __compactRuntime.CircuitResults<PS, []>;
  advance(context: __compactRuntime.CircuitContext<PS>, cell_0: bigint): __compactRuntime.CircuitResults<PS, []>;
  resolveStep(context: __compactRuntime.CircuitContext<PS>): __compactRuntime.CircuitResults<PS, []>;
}

export type Ledger = {
  readonly guard: Uint8Array;
  readonly robber: Uint8Array;
  readonly guardState: GuardState;
  readonly turn: TurnState;
  traps: {
    isEmpty(): boolean;
    size(): bigint;
    member(elem_0: Uint8Array): boolean;
    [Symbol.iterator](): Iterator<Uint8Array>
  };
  visited: {
    isEmpty(): boolean;
    size(): bigint;
    member(elem_0: bigint): boolean;
    [Symbol.iterator](): Iterator<bigint>
  };
  readonly currentCell: bigint;
  readonly pendingCell: bigint;
  readonly latestResolution: Resolution;
  readonly result: Result;
}

export type ContractReferenceLocations = any;

export declare const contractReferenceLocations : ContractReferenceLocations;

export declare class Contract<PS = any, W extends Witnesses<PS> = Witnesses<PS>> {
  witnesses: W;
  circuits: Circuits<PS>;
  impureCircuits: ImpureCircuits<PS>;
  provableCircuits: ProvableCircuits<PS>;
  constructor(witnesses: W);
  initialState(context: __compactRuntime.ConstructorContext<PS>,
               _x1_0: bigint,
               _x2_0: bigint,
               _x3_0: bigint,
               _x4_0: bigint,
               _x5_0: bigint): __compactRuntime.ConstructorResult<PS>;
}

export declare function ledger(state: __compactRuntime.StateValue | __compactRuntime.ChargedState): Ledger;
export declare const pureCircuits: PureCircuits;
