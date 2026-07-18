import { ENTRANCE, MAX_LIVES, MAX_TURNS, SCANNER_CHARGES, VAULT } from '../game/constants'
import { MoveResult, Position, PrivateBoard, PublicGameState, ScanResult } from '../game/types'
import { adjacent, samePosition, validateBoard } from '../game/validation'
import { CreateGameResult, FinalGameResult, MidnightGameAdapter } from './types'

export type SimulationRules = { lives: number; maxTurns: number; scannerCharges: number }
const defaultRules: SimulationRules = { lives: MAX_LIVES, maxTurns: MAX_TURNS, scannerCharges: SCANNER_CHARGES }
const initial = (rules: SimulationRules): PublicGameState => ({ gameId: 'simulation-shadow-01', phase: 'guardian-setup', position: ENTRANCE, lives: rules.lives, turns: 0, scannerCharges: rules.scannerCharges, lastResult: null, winner: null, commitment: null, contractAddress: null })
export class SimulationAdapter implements MidnightGameAdapter {
  private board: PrivateBoard | null = null
  private state: PublicGameState
  constructor(private readonly rules: SimulationRules = defaultRules) { this.state = initial(rules) }
  async createGame(board: PrivateBoard): Promise<CreateGameResult> { if (!validateBoard(board)) throw new Error('A security map needs exactly five unique traps, excluding entrance and vault.'); this.board = structuredClone(board); this.state = { ...this.state, phase: 'awaiting-infiltrator', commitment: `sim:${btoa(JSON.stringify(board.traps)).slice(0, 14)}` }; return { state: this.state, simulated: true } }
  async joinGame(gameId: string) { if (gameId !== this.state.gameId || !this.board) throw new Error('Simulation game is unavailable.'); this.state = { ...this.state, phase: 'infiltrator-turn' } }
  async resolveMove(position: Position): Promise<MoveResult> { if (!this.board || this.state.phase !== 'infiltrator-turn') throw new Error('The Infiltrator cannot move yet.'); if (!adjacent(this.state.position, position)) throw new Error('Moves must enter one adjacent tile.'); const turns = this.state.turns + 1; const hit = this.board.traps.some((trap) => samePosition(trap, position)); const lives = this.state.lives - (hit ? 1 : 0); let winner: PublicGameState['winner'] = null; if (samePosition(position, VAULT) && lives > 0) winner = 'infiltrator'; if (lives <= 0 || turns >= this.rules.maxTurns) winner = 'guardian'; this.state = { ...this.state, position, lives: Math.max(0, lives), turns, lastResult: hit ? 'trap' : 'safe', winner, phase: winner ? 'complete' : 'infiltrator-turn' }; return { state: this.state, result: hit ? 'trap' : 'safe', simulated: true } }
  async scanArea(position: Position): Promise<ScanResult> { if (!this.board || this.state.phase !== 'infiltrator-turn') throw new Error('Scanning is unavailable.'); if (this.state.scannerCharges <= 0) throw new Error('No scanner charges remain.'); if (!samePosition(position, this.state.position)) throw new Error('The scanner only operates from the Infiltrator’s current tile.'); const adjacentTraps = this.board.traps.filter((trap) => Math.abs(trap.row - position.row) <= 1 && Math.abs(trap.column - position.column) <= 1).length; this.state = { ...this.state, scannerCharges: this.state.scannerCharges - 1, lastResult: 'scan' }; return { state: this.state, adjacentTraps, simulated: true } }
  async finalizeGame(): Promise<FinalGameResult> { return { state: this.state, simulated: true } }
  async getPublicState() { return this.state }
}
