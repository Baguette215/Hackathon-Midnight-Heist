import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { randomBytes } from 'node:crypto'
import pino from 'pino'
import { deployContract, submitCallTx } from '@midnight-ntwrk/midnight-js-contracts'
import { setNetworkId } from '@midnight-ntwrk/midnight-js-network-id'
import type { ContractAddress } from '@midnight-ntwrk/midnight-js-protocol/compact-runtime'
import type { EnvironmentConfiguration } from '@midnight-ntwrk/testkit-js'
import { CompiledVaultRunContract, ledger, zkConfigPath, type Contract } from '../../contract/index.js'
import { createVaultRunPrivateState } from '../../contract/witnesses.js'
import { GuardState, Resolution, TurnState } from '../../contract/managed/vault-run/contract/index.js'
import { localConfig } from './nodeConfig.js'
import { buildVaultRunProviders, type VaultRunProviders } from './nodeProviders.js'
import { NodeWalletProvider, syncWallet } from './nodeWallet.js'

const logger = pino({ level: process.env.LOG_LEVEL ?? 'warn' })
const guardianSeed = '0000000000000000000000000000000000000000000000000000000000000001'
const robberSeed = '0000000000000000000000000000000000000000000000000000000000000002'

describe('Vault Run Compact contract on local Midnight', () => {
  let guardianWallet: NodeWalletProvider
  let robberWallet: NodeWalletProvider
  let guardianProviders: VaultRunProviders
  let robberProviders: VaultRunProviders
  let address: ContractAddress
  const guardianStateId = 'guardian-vault-run'
  const robberStateId = 'robber-vault-run'

  beforeAll(async () => {
    setNetworkId(localConfig.networkId)
    const environment: EnvironmentConfiguration = { walletNetworkId: localConfig.networkId, networkId: localConfig.networkId, indexer: localConfig.indexer, indexerWS: localConfig.indexerWS, node: localConfig.node, nodeWS: localConfig.nodeWS, proofServer: localConfig.proofServer, faucet: localConfig.faucet }
    guardianWallet = await NodeWalletProvider.build(logger, environment, { kind: 'seed', value: guardianSeed })
    robberWallet = await NodeWalletProvider.build(logger, environment, { kind: 'seed', value: robberSeed })
    await guardianWallet.start(); await robberWallet.start()
    await syncWallet(guardianWallet.wallet); await syncWallet(robberWallet.wallet)
    guardianProviders = buildVaultRunProviders(guardianWallet, zkConfigPath, localConfig)
    robberProviders = buildVaultRunProviders(robberWallet, zkConfigPath, localConfig)
  }, 360_000)

  afterAll(async () => { await guardianWallet?.stop(); await robberWallet?.stop() })

  it('deploys, joins, advances, and proves a safe step without revealing the map', async () => {
    const guardianState = createVaultRunPrivateState([2n, 3n, 4n, 5n, 6n], randomBytes(32))
    const deploymentTraps = [2n, 3n, 4n, 5n, 6n] as [bigint, bigint, bigint, bigint, bigint]
    const deployed = await deployContract<Contract>(guardianProviders, { compiledContract: CompiledVaultRunContract, privateStateId: guardianStateId, initialPrivateState: guardianState, args: deploymentTraps })
    address = deployed.deployTxData.public.contractAddress
    guardianProviders.privateStateProvider.setContractAddress(address)
    await guardianProviders.privateStateProvider.set(guardianStateId, guardianState)

    const robberState = createVaultRunPrivateState([], randomBytes(32))
    robberProviders.privateStateProvider.setContractAddress(address)
    await robberProviders.privateStateProvider.set(robberStateId, robberState)
    await submitCallTx<Contract, 'beginRun'>(robberProviders, { compiledContract: CompiledVaultRunContract, contractAddress: address, privateStateId: robberStateId, circuitId: 'beginRun' })
    await submitCallTx<Contract, 'advance'>(robberProviders, { compiledContract: CompiledVaultRunContract, contractAddress: address, privateStateId: robberStateId, circuitId: 'advance', args: [7n] })
    await submitCallTx<Contract, 'resolveStep'>(guardianProviders, { compiledContract: CompiledVaultRunContract, contractAddress: address, privateStateId: guardianStateId, circuitId: 'resolveStep' })

    const publicState = await guardianProviders.publicDataProvider.queryContractState(address)
    const run = ledger(publicState!.data)
    expect(run.guardState).toBe(GuardState.ARMED)
    expect(run.currentCell).toBe(7n)
    expect(run.latestResolution).toBe(Resolution.CLEAR)
    expect(run.turn).toBe(TurnState.ROBBER_MOVE)
    expect(JSON.stringify(run)).not.toContain('2,3,4,5,6')
  }, 360_000)
})
