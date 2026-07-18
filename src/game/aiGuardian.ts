import { BOARD_SIZE, ENTRANCE, TRAP_COUNT, VAULT } from './constants'
import { Position } from './types'
import { samePosition } from './validation'

type PatrolStyle = { name: string; candidates: Position[] }
export type AiPatrol = { name: string; traps: Position[] }

const styles: PatrolStyle[] = [
  { name: 'Perimeter sweep', candidates: [{ row: 4, column: 1 }, { row: 3, column: 1 }, { row: 2, column: 1 }, { row: 1, column: 2 }, { row: 0, column: 4 }, { row: 4, column: 2 }, { row: 3, column: 2 }] },
  { name: 'Crossfire', candidates: [{ row: 4, column: 2 }, { row: 3, column: 3 }, { row: 2, column: 2 }, { row: 1, column: 3 }, { row: 0, column: 3 }, { row: 4, column: 3 }, { row: 2, column: 3 }] },
  { name: 'Vault watch', candidates: [{ row: 0, column: 4 }, { row: 1, column: 4 }, { row: 2, column: 4 }, { row: 2, column: 5 }, { row: 2, column: 3 }, { row: 1, column: 3 }, { row: 3, column: 4 }] },
  { name: 'Night watch', candidates: [{ row: 4, column: 0 }, { row: 4, column: 3 }, { row: 3, column: 2 }, { row: 2, column: 5 }, { row: 1, column: 4 }, { row: 3, column: 4 }, { row: 1, column: 2 }] },
  { name: 'Dead drop', candidates: [{ row: 5, column: 2 }, { row: 4, column: 4 }, { row: 3, column: 0 }, { row: 2, column: 3 }, { row: 1, column: 5 }, { row: 4, column: 1 }, { row: 3, column: 1 }] },
  { name: 'Street net', candidates: [{ row: 5, column: 4 }, { row: 4, column: 1 }, { row: 3, column: 4 }, { row: 2, column: 1 }, { row: 1, column: 2 }, { row: 4, column: 2 }, { row: 3, column: 2 }] },
]

const key = (position: Position) => `${position.row}:${position.column}`
const inBounds = (position: Position) => position.row >= 0 && position.row < BOARD_SIZE && position.column >= 0 && position.column < BOARD_SIZE
const neighbours = (position: Position) => [{ row: position.row - 1, column: position.column }, { row: position.row + 1, column: position.column }, { row: position.row, column: position.column - 1 }, { row: position.row, column: position.column + 1 }].filter(inBounds)
const shuffle = <T,>(items: T[]) => [...items].sort(() => Math.random() - 0.5)

export const findSafeRoute = (traps: Position[]): Position[] => {
  const blocked = new Set(traps.map(key))
  const queue = [ENTRANCE]
  const visited = new Set([key(ENTRANCE)])
  const previous = new Map<string, Position>()
  while (queue.length) {
    const current = queue.shift()!
    if (samePosition(current, VAULT)) {
      const route = [current]
      let cursor = current
      while (!samePosition(cursor, ENTRANCE)) { cursor = previous.get(key(cursor))!; route.unshift(cursor) }
      return route
    }
    for (const next of neighbours(current)) {
      if (!blocked.has(key(next)) && !visited.has(key(next))) { visited.add(key(next)); previous.set(key(next), current); queue.push(next) }
    }
  }
  return []
}

export const hasSafeRoute = (traps: Position[]) => findSafeRoute(traps).length > 0

const canAddTrap = (traps: Position[], candidate: Position) => !traps.some(trap => samePosition(trap, candidate)) && !samePosition(candidate, ENTRANCE) && !samePosition(candidate, VAULT) && hasSafeRoute([...traps, candidate])

/** Chooses a strategic layout without creating a forced-loss path to the vault. */
export const generateAiPatrol = (): AiPatrol => {
  for (const style of shuffle(styles)) {
    const traps: Position[] = []
    for (const candidate of shuffle(style.candidates)) if (traps.length < TRAP_COUNT && canAddTrap(traps, candidate)) traps.push(candidate)
    if (traps.length === TRAP_COUNT && hasSafeRoute(traps)) return { name: style.name, traps }
  }
  throw new Error('AI Guardian could not create a fair patrol map.')
}
