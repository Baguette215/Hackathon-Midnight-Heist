import { MoveResult, Position, PrivateBoard, PublicGameState, ScanResult } from '../game/types'
export type CreateGameResult = { state: PublicGameState; simulated: boolean }
export type FinalGameResult = { state: PublicGameState; simulated: boolean }
export interface MidnightGameAdapter { createGame(board: PrivateBoard): Promise<CreateGameResult>; joinGame(gameId: string): Promise<void>; resolveMove(position: Position): Promise<MoveResult>; scanArea(position: Position): Promise<ScanResult>; finalizeGame(): Promise<FinalGameResult>; getPublicState(): Promise<PublicGameState> }
