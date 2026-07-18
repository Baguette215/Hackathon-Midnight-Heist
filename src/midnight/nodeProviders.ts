import type { MidnightProviders } from '@midnight-ntwrk/midnight-js-types'
import { indexerPublicDataProvider } from '@midnight-ntwrk/midnight-js-indexer-public-data-provider'
import { httpClientProofProvider } from '@midnight-ntwrk/midnight-js-http-client-proof-provider'
import { NodeZkConfigProvider } from '@midnight-ntwrk/midnight-js-node-zk-config-provider'
import { levelPrivateStateProvider } from '@midnight-ntwrk/midnight-js-level-private-state-provider'
import { NodeWalletProvider } from './nodeWallet.js'
import type { NetworkConfig } from './nodeConfig.js'

export type VaultRunProviders = MidnightProviders<any>
export const buildVaultRunProviders = (wallet: NodeWalletProvider, zkConfigPath: string, config: NetworkConfig): VaultRunProviders => {
  const zkConfigProvider = new NodeZkConfigProvider<'beginRun' | 'advance' | 'resolveStep'>(zkConfigPath)
  return {
    privateStateProvider: levelPrivateStateProvider({ privateStateStoreName: `vault-run-${Date.now()}-${Math.random()}`, privateStoragePasswordProvider: () => 'Vault-Run-Local-Password', accountId: wallet.getCoinPublicKey() }),
    publicDataProvider: indexerPublicDataProvider(config.indexer, config.indexerWS),
    zkConfigProvider,
    proofProvider: httpClientProofProvider(config.proofServer, zkConfigProvider),
    walletProvider: wallet,
    midnightProvider: wallet,
  }
}
