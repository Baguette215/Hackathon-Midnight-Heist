export type PublicRunState = {
  status: 'awaiting-guard' | 'awaiting-robber' | 'robber-move' | 'guard-resolve' | 'complete';
  currentCell?: number;
  pendingCell?: number;
  latestResolution?: 'clear' | 'trap';
  winner?: 'guard' | 'robber';
};

/**
 * The UI has no mine/trap generator and no local resolution fallback. A network implementation
 * must derive this public projection from generated Compact bindings and the Midnight indexer.
 */
export interface VaultRunGateway {
  createRun(): Promise<void>;
  joinRun(): Promise<void>;
  advance(cell: number): Promise<void>;
  resolveStep(): Promise<void>;
}

export class PreviewVaultRunGateway implements VaultRunGateway {
  private unavailable(): never {
    throw new Error('Preview wallet binding is not configured. This UI will not simulate a contract outcome.');
  }
  async createRun() { return this.unavailable(); }
  async joinRun() { return this.unavailable(); }
  async advance(_cell: number) { return this.unavailable(); }
  async resolveStep() { return this.unavailable(); }
}

export const gateway = new PreviewVaultRunGateway();
