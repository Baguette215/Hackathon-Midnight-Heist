export type Position = { row: number; column: number }
export type PrivateBoard = { traps: Position[]; salt: string }
export type Phase = 'guardian-setup' | 'awaiting-infiltrator' | 'infiltrator-turn' | 'complete'
export type LastResult = 'safe' | 'trap' | 'scan' | null
export type Winner = 'guardian' | 'infiltrator' | null
export type PublicGameState = { gameId: string; phase: Phase; position: Position; lives: number; turns: number; scannerCharges: number; lastResult: LastResult; winner: Winner; commitment: string | null; contractAddress: string | null }
export type MoveResult = { state: PublicGameState; result: 'safe' | 'trap'; simulated: boolean }
export type ScanResult = { state: PublicGameState; adjacentTraps: number; simulated: boolean }
