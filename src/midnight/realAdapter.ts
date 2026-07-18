import { Position, PrivateBoard } from '../game/types'
import { CreateGameResult, FinalGameResult, MidnightGameAdapter } from './types'

/** Real mode is intentionally inert until generated Compact bindings and current providers are configured. */
export class RealMidnightAdapter implements MidnightGameAdapter {
  private unavailable(): never { throw new Error('Real Midnight mode is not configured. Add generated bindings, current DApp Connector providers, and a local devnet before using it.') }
  async createGame(_board: PrivateBoard): Promise<CreateGameResult> { return this.unavailable() }
  async joinGame(_gameId: string): Promise<void> { return this.unavailable() }
  async resolveMove(_position: Position) { return this.unavailable() }
  async scanArea(_position: Position) { return this.unavailable() }
  async finalizeGame(): Promise<FinalGameResult> { return this.unavailable() }
  async getPublicState() { return this.unavailable() }
}
