import { BOARD_SIZE, ENTRANCE, TRAP_COUNT, VAULT } from './constants'
import { Position, PrivateBoard } from './types'
export const samePosition = (a: Position, b: Position) => a.row === b.row && a.column === b.column
export const inBounds = (position: Position) => position.row >= 0 && position.row < BOARD_SIZE && position.column >= 0 && position.column < BOARD_SIZE
export const adjacent = (a: Position, b: Position) => Math.abs(a.row - b.row) + Math.abs(a.column - b.column) === 1
export const validateBoard = (board: PrivateBoard) => board.traps.length === TRAP_COUNT && new Set(board.traps.map((trap) => `${trap.row}:${trap.column}`)).size === TRAP_COUNT && board.traps.every(inBounds) && !board.traps.some((trap) => samePosition(trap, ENTRANCE) || samePosition(trap, VAULT))
