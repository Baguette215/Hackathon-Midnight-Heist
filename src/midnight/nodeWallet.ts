import { type CoinPublicKey, DustSecretKey, type EncPublicKey, type FinalizedTransaction, LedgerParameters, ZswapSecretKeys } from '@midnight-ntwrk/midnight-js-protocol/ledger'
import type { MidnightProvider, UnboundTransaction, WalletProvider } from '@midnight-ntwrk/midnight-js-types'
import { ttlOneHour } from '@midnight-ntwrk/midnight-js-utils'
import type { FacadeState, UnshieldedKeystore, WalletFacade } from '@midnight-ntwrk/wallet-sdk'
import { type DustWalletOptions, type EnvironmentConfiguration, FluentWalletBuilder } from '@midnight-ntwrk/testkit-js'
import * as Rx from 'rxjs'
import type { Logger } from 'pino'

export type WalletSecret = { kind: 'seed'; value: string }

export class NodeWalletProvider implements MidnightProvider, WalletProvider {
  private constructor(private readonly logger: Logger, readonly wallet: WalletFacade, private readonly zswapSecretKeys: ZswapSecretKeys, private readonly dustSecretKey: DustSecretKey, readonly unshieldedKeystore: UnshieldedKeystore) {}
  getCoinPublicKey(): CoinPublicKey { return this.zswapSecretKeys.coinPublicKey }
  getEncryptionPublicKey(): EncPublicKey { return this.zswapSecretKeys.encryptionPublicKey }
  async balanceTx(tx: UnboundTransaction, ttl: Date = ttlOneHour()): Promise<FinalizedTransaction> { return this.wallet.finalizeRecipe(await this.wallet.balanceUnboundTransaction(tx, { shieldedSecretKeys: this.zswapSecretKeys, dustSecretKey: this.dustSecretKey }, { ttl })) }
  submitTx(tx: FinalizedTransaction): Promise<string> { return this.wallet.submitTransaction(tx) }
  async start(): Promise<void> { this.logger.info('Starting Midnight wallet'); await this.wallet.start(this.zswapSecretKeys, this.dustSecretKey) }
  async stop(): Promise<void> { return this.wallet.stop() }
  static async build(logger: Logger, env: EnvironmentConfiguration, secret: WalletSecret): Promise<NodeWalletProvider> {
    const dustOptions: DustWalletOptions = { ledgerParams: LedgerParameters.initialParameters(), additionalFeeOverhead: 1_000n, feeBlocksMargin: 5 }
    const buildResult = await FluentWalletBuilder.forEnvironment(env).withDustOptions(dustOptions).withSeed(secret.value).buildWithoutStarting()
    const { wallet, seeds, keystore } = buildResult as { wallet: WalletFacade; seeds: { shielded: Uint8Array; dust: Uint8Array }; keystore: UnshieldedKeystore }
    return new NodeWalletProvider(logger, wallet, ZswapSecretKeys.fromSeed(seeds.shielded), DustSecretKey.fromSeed(seeds.dust), keystore)
  }
}

const complete = (progress: unknown) => typeof progress === 'object' && progress !== null && typeof (progress as { isStrictlyComplete?: unknown }).isStrictlyComplete === 'function' && (progress as { isStrictlyComplete: () => boolean }).isStrictlyComplete()
export const syncWallet = async (wallet: WalletFacade, timeout = 300_000): Promise<FacadeState> => Rx.firstValueFrom(wallet.state().pipe(Rx.filter(state => complete(state.shielded.state.progress) && complete(state.dust.state.progress) && complete(state.unshielded.progress)), Rx.timeout({ each: timeout })))
