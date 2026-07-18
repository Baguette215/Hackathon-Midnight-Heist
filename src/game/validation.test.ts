import { describe, expect, it } from 'vitest'
import { ENTRANCE, VAULT } from './constants'
import { adjacent, validateBoard } from './validation'
import { SimulationAdapter } from '../midnight/simulationAdapter'
import { findSafeRoute, generateAiPatrol, hasSafeRoute } from './aiGuardian'

const validBoard = { salt: 'test-salt', traps: [{ row: 0, column: 1 }, { row: 1, column: 1 }, { row: 2, column: 2 }, { row: 3, column: 3 }, { row: 4, column: 4 }] }
describe('Shadow Protocol rules', () => {
  it('requires exactly five traps', () => expect(validateBoard({ ...validBoard, traps: validBoard.traps.slice(0, 4) })).toBe(false))
  it('rejects entrance and vault traps', () => { expect(validateBoard({ ...validBoard, traps: [ENTRANCE, ...validBoard.traps.slice(1)] })).toBe(false); expect(validateBoard({ ...validBoard, traps: [VAULT, ...validBoard.traps.slice(1)] })).toBe(false) })
  it('limits movement to adjacent in-bounds tiles', () => { expect(adjacent({ row: 5, column: 0 }, { row: 4, column: 0 })).toBe(true); expect(adjacent({ row: 5, column: 0 }, { row: 3, column: 0 })).toBe(false) })
  it('keeps the private board out of public state and prevents guardian mutation', async () => { const adapter = new SimulationAdapter(); const input = structuredClone(validBoard); const created = await adapter.createGame(input); input.traps[0] = { row: 5, column: 5 }; expect(JSON.stringify(created.state)).not.toContain('traps'); await adapter.joinGame(created.state.gameId); await expect(adapter.resolveMove({ row: 4, column: 0 })).resolves.toBeTruthy() })
  it('enforces scanner charges', async () => { const adapter = new SimulationAdapter(); const created = await adapter.createGame(validBoard); await adapter.joinGame(created.state.gameId); await adapter.scanArea(ENTRANCE); await adapter.scanArea(ENTRANCE); await expect(adapter.scanArea(ENTRANCE)).rejects.toThrow('No scanner charges') })
  it('applies level rules to the simulated run', async () => { const adapter = new SimulationAdapter({ lives: 1, maxTurns: 8, scannerCharges: 0 }); const created = await adapter.createGame({ ...validBoard, traps: [{ row: 4, column: 0 }, ...validBoard.traps.slice(1)] }); await adapter.joinGame(created.state.gameId); const result = await adapter.resolveMove({ row: 4, column: 0 }); expect(result.state.lives).toBe(0); expect(result.state.winner).toBe('guardian'); await expect(adapter.scanArea({ row: 4, column: 0 })).rejects.toThrow('Scanning is unavailable') })
  it('makes AI patrols challenging without sealing the vault', () => { for (let run = 0; run < 30; run += 1) { const patrol = generateAiPatrol(); expect(patrol.traps).toHaveLength(5); expect(hasSafeRoute(patrol.traps)).toBe(true); expect(patrol.traps).not.toContainEqual(ENTRANCE); expect(patrol.traps).not.toContainEqual(VAULT) } })
  it('recovers a safe route for the post-game fairness audit', () => { const route = findSafeRoute(validBoard.traps); expect(route[0]).toEqual(ENTRANCE); expect(route.at(-1)).toEqual(VAULT); expect(route.every(cell => !validBoard.traps.some(trap => trap.row === cell.row && trap.column === cell.column))).toBe(true) })
})
