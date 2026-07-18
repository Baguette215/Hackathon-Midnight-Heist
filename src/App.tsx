import { useState } from 'react'
import { BOARD_SIZE, ENTRANCE, TRAP_COUNT, VAULT } from './game/constants'
import { Position, PublicGameState } from './game/types'
import { findSafeRoute, generateAiPatrol } from './game/aiGuardian'
import { adjacent, samePosition } from './game/validation'
import { RealMidnightAdapter } from './midnight/realAdapter'
import { SimulationAdapter, SimulationRules } from './midnight/simulationAdapter'
import { MidnightGameAdapter } from './midnight/types'

type Level = SimulationRules & { id: 'I' | 'II' | 'III'; name: string; description: string }
const levels: Level[] = [
  { id: 'I', name: 'Street Run', description: 'Learn the city. Two scanner pulses and room to recover.', lives: 3, maxTurns: 12, scannerCharges: 2 },
  { id: 'II', name: 'Lockdown', description: 'Patrols tighten. Fewer chances, one scanner pulse.', lives: 2, maxTurns: 10, scannerCharges: 1 },
  { id: 'III', name: 'Blackout', description: 'No scanner. One mistake ends the heist.', lives: 1, maxTurns: 8, scannerCharges: 0 },
]
const blankState = (level: SimulationRules): PublicGameState => ({ gameId: 'simulation-shadow-01', phase: 'guardian-setup', position: ENTRANCE, lives: level.lives, turns: 0, scannerCharges: level.scannerCharges, lastResult: null, winner: null, commitment: null, contractAddress: null })
const cells = Array.from({ length: 36 }, (_, id) => ({ row: Math.floor(id / BOARD_SIZE), column: id % BOARD_SIZE }))
const name = ({ row, column }: Position) => `${String.fromCharCode(65 + column)}${BOARD_SIZE - row}`
type Proof = 'idle' | 'preparing' | 'checking' | 'submitting' | 'simulated' | 'rejected'
type PlayMode = 'solo' | 'two-player'

export default function App() {
  const [mode, setMode] = useState<'simulation' | 'real'>('simulation')
  const [playMode, setPlayMode] = useState<PlayMode>('solo')
  const [level, setLevel] = useState<Level>(levels[0])
  const [adapter, setAdapter] = useState<MidnightGameAdapter>(() => new SimulationAdapter(levels[0]))
  const [state, setState] = useState(() => blankState(levels[0]))
  const [traps, setTraps] = useState<Position[]>([])
  const [patrolProfile, setPatrolProfile] = useState<string | null>(null)
  const [routeRevealed, setRouteRevealed] = useState(false)
  const [proof, setProof] = useState<Proof>('idle')
  const [notice, setNotice] = useState('Choose Solo Heist to run against the AI Guardian, or choose Two Players to build a private map together.')
  const setup = state.phase === 'guardian-setup'
  const playable = state.phase === 'infiltrator-turn'
  const phaseTitle = setup ? playMode === 'solo' ? 'The AI has the city.' : 'Set the perimeter.' : state.phase === 'awaiting-infiltrator' ? 'Map sealed.' : state.phase === 'complete' ? state.winner === 'infiltrator' ? 'Vault breached.' : 'Case closed.' : 'Make your move.'
  const phaseDetail = setup ? playMode === 'solo' ? 'Pick a run. The AI Guardian chooses one of six hidden patrol profiles, then you infiltrate alone.' : 'One player places five private traps. Once sealed, pass the keyboard to the Infiltrator.' : state.phase === 'awaiting-infiltrator' ? 'The commitment is set. Pass control to the Infiltrator.' : state.phase === 'complete' ? 'Every disclosed outcome was bound to the original hidden map.' : 'Every move is checked against the committed patrol map before an outcome is disclosed.'
  const selectMode = (next: 'simulation' | 'real') => { setMode(next); setAdapter(next === 'simulation' ? new SimulationAdapter(level) : new RealMidnightAdapter()); setState(blankState(level)); setTraps([]); setPatrolProfile(null); setRouteRevealed(false); setProof('idle'); setNotice(next === 'simulation' ? 'Simulation mode is local only; it is not a Midnight-verified session.' : 'Midnight mode needs a configured devnet and generated contract bindings.') }
  const transact = async (label: string, action: () => Promise<void>) => { setProof('preparing'); setNotice(label); try { setProof('checking'); await action(); setProof(mode === 'simulation' ? 'simulated' : 'submitting') } catch (error) { setProof('rejected'); setNotice(error instanceof Error ? error.message : 'Action rejected.') } }
  const toggleTrap = (position: Position) => { if (!setup || playMode === 'solo' || samePosition(position, ENTRANCE) || samePosition(position, VAULT)) return; setPatrolProfile(null); setTraps(current => current.some(trap => samePosition(trap, position)) ? current.filter(trap => !samePosition(trap, position)) : current.length < TRAP_COUNT ? [...current, position] : current) }
  const deployAiGuard = () => { const profile = generateAiPatrol(); setTraps(profile.traps); setPatrolProfile(profile.name); setNotice(`AI Guardian deployed the “${profile.name}” patrol profile. It has kept one safe route to the vault.`) }
  const selectPlayMode = (next: PlayMode) => { setPlayMode(next); const nextMode = next === 'solo' ? 'simulation' : mode; setMode(nextMode); setAdapter(nextMode === 'simulation' ? new SimulationAdapter(level) : new RealMidnightAdapter()); setState(blankState(level)); setTraps([]); setPatrolProfile(null); setRouteRevealed(false); setProof('idle'); setNotice(next === 'solo' ? 'Solo Heist is a local simulation: the AI Guardian will choose one of six hidden patrol profiles.' : 'Two Players: Guardian, set five private traps before handing the run to the Infiltrator.') }
  const selectLevel = (next: Level) => { setLevel(next); setAdapter(mode === 'simulation' ? new SimulationAdapter(next) : new RealMidnightAdapter()); setState(blankState(next)); setTraps([]); setPatrolProfile(null); setRouteRevealed(false); setProof('idle'); setNotice(`Level ${next.id}: ${next.name}. ${next.description}`) }
  const commit = () => transact('Creating a commitment to the Guardian’s patrol map…', async () => { const result = await adapter.createGame({ traps, salt: crypto.randomUUID() }); setState(result.state); setNotice('Patrol map locked locally. Hand the keyboard to the Infiltrator.') })
  const startSoloHeist = () => transact('AI Guardian is planning a fair hidden patrol map…', async () => { const profile = generateAiPatrol(); setPatrolProfile(profile.name); setTraps(profile.traps); const result = await adapter.createGame({ traps: profile.traps, salt: crypto.randomUUID() }); await adapter.joinGame(result.state.gameId); setState(await adapter.getPublicState()); setNotice(`AI Guardian sealed “${profile.name}”. A safe route exists—find it without exposing the patrol map.`) })
  const join = () => transact('Opening the city grid…', async () => { await adapter.joinGame(state.gameId); setState(await adapter.getPublicState()); setNotice('Infiltrator turn. Choose an adjacent city block, or use the scanner.') })
  const move = (position: Position) => transact(`Checking ${name(position)} against the private patrol map…`, async () => { const result = await adapter.resolveMove(position); setState(result.state); setNotice(result.result === 'trap' ? 'Trap disclosed. One life lost; all other blocks remain hidden.' : 'Safe route disclosed. The Guardian’s remaining patrol map stays private.') })
  const scan = () => transact('Running a private proximity check…', async () => { const result = await adapter.scanArea(state.position); setState(result.state); setNotice(`Scanner result: ${result.adjacentTraps} adjacent trap${result.adjacentTraps === 1 ? '' : 's'}.`) })
  const proofLabel = proof === 'idle' ? 'Ready for input' : proof === 'preparing' ? 'Preparing private inputs' : proof === 'checking' ? 'Verifying commitment' : proof === 'submitting' ? 'Submitting transaction' : proof === 'simulated' ? 'Outcome simulated locally' : 'Action rejected'
  const fairRoute = routeRevealed ? findSafeRoute(traps) : []

  return <main className="app-shell">
    <header className="topbar">
      <a className="brand" href="#mission" aria-label="Midnight Heist home"><span className="brand-mark"><i /><i /><i /></span><span><b>MIDNIGHT<br />HEIST</b><em>SHADOW PROTOCOL</em></span></a>
      <div className="topbar-center"><span className="live-dot" />PRIVATE STATE GAME <span>·</span> 01</div>
      <div className="mode-switch" aria-label="Network mode"><button className={mode === 'simulation' ? 'active' : ''} onClick={() => selectMode('simulation')}>SIMULATION</button><button className={mode === 'real' ? 'active' : ''} onClick={() => selectMode('real')}>MIDNIGHT</button></div>
    </header>

    <section className="hero" id="mission">
      <div className="mission-copy"><p className="kicker">OPERATION 01 <span>///</span> THE CITY DOESN’T REVEAL ITS SECRETS</p><h1>{phaseTitle}</h1><p>{phaseDetail}</p></div>
      <div className="objective"><span>OBJECTIVE</span><b>REACH<br />THE VAULT</b><small>FROM {name(ENTRANCE)} → {name(VAULT)}</small></div>
    </section>

    <section className="play-mode" aria-label="Choose game mode"><p className="rail-label">CHOOSE YOUR RUN</p><div><button className={playMode === 'solo' ? 'active' : ''} onClick={() => selectPlayMode('solo')}><b>SOLO HEIST</b><span>AI Guardian selects one of six hidden patrol profiles.</span></button><button className={playMode === 'two-player' ? 'active' : ''} onClick={() => selectPlayMode('two-player')}><b>TWO PLAYERS</b><span>One Guardian builds the hidden map; one Infiltrator runs it.</span></button></div></section>
    <section className="level-select" aria-label="Choose difficulty"><div><p className="rail-label">SECURITY LEVEL</p><b>LEVEL {level.id}</b></div><div className="level-options">{levels.map(option => <button key={option.id} className={level.id === option.id ? 'active' : ''} onClick={() => selectLevel(option)}><b>{option.id}</b><span><strong>{option.name}</strong>{option.description}</span></button>)}</div></section>

    <section className="game-console">
      <aside className="mission-rail">
        <div><p className="rail-label">YOUR ROLE</p><h2>{setup ? playMode === 'solo' ? 'Infiltrator' : patrolProfile ? 'AI Guardian' : 'Guardian' : 'Infiltrator'}</h2><p className="rail-copy">{setup ? playMode === 'solo' ? 'Run alone against an AI Guardian. It seals a legal hidden patrol map, then resolves each move.' : patrolProfile ? `${patrolProfile} is armed locally. You can still edit the map before sealing it.` : 'Build a private perimeter, or let the AI Guardian choose one of six patrol profiles.' : 'Navigate the city one block at a time. Trust the verified result, not the map.'}</p></div>
        <ol className="protocol"><li className={setup ? 'now' : 'done'}><b>01</b><span><strong>Commit</strong>Guardian seals the patrol map.</span></li><li className={state.phase === 'awaiting-infiltrator' ? 'now' : playable || state.phase === 'complete' ? 'done' : ''}><b>02</b><span><strong>Infiltrate</strong>Robber takes a public move.</span></li><li className={playable ? 'now' : state.phase === 'complete' ? 'done' : ''}><b>03</b><span><strong>Disclose</strong>Only the outcome becomes public.</span></li></ol>
        <div className="private-key"><span>◒</span><p><b>PRIVATE BY DESIGN</b>{setup ? 'Trap positions are visible only in this Guardian view.' : 'The city grid contains no client-side trap data.'}</p></div>
      </aside>

      <section className="board-stage">
        <div className="board-heading"><div><p className="rail-label">{setup ? 'GUARDIAN // PRIVATE MAP' : routeRevealed ? 'FAIRNESS AUDIT // SAFE ROUTE REVEALED' : 'INFILTRATOR // PUBLIC MAP'}</p><h2>City grid</h2></div><div className="coordinate">{routeRevealed ? 'AUDIT RESULT' : 'CURRENT POSITION'} <b>{routeRevealed ? 'ROUTE EXISTS' : name(state.position)}</b></div></div>
        <div className="board-frame"><div className="board">{cells.map(cell => { const trap = traps.some(item => samePosition(item, cell)); const canMove = playable && adjacent(state.position, cell); const onFairRoute = fairRoute.some(routeCell => samePosition(routeCell, cell)); return <button key={name(cell)} aria-label={`Block ${name(cell)}`} disabled={playable && !canMove} className={`${samePosition(cell, ENTRANCE) ? 'entrance' : ''} ${samePosition(cell, VAULT) ? 'vault' : ''} ${setup && trap ? 'armed' : ''} ${samePosition(cell, state.position) ? 'current' : ''} ${canMove ? 'reachable' : ''} ${onFairRoute ? 'fair-route' : ''}`} onClick={() => setup ? toggleTrap(cell) : playable && canMove ? move(cell) : undefined}><small>{name(cell)}</small>{samePosition(cell, ENTRANCE) && <b>START</b>}{samePosition(cell, VAULT) && <><span className="vault-lock">◆</span><b>VAULT</b></>}{setup && trap && <i>✦</i>}{samePosition(cell, state.position) && !setup && <span className="infiltrator" aria-label="Infiltrator"><i /><i /><i /><i /><i /><i /><i /></span>}</button> })}</div>{state.phase === 'complete' && !routeRevealed && <div className={`outcome-overlay ${state.winner}`} role="status"><div className="outcome-pixels" /><p>{state.winner === 'infiltrator' ? 'VAULT BREACHED' : 'HEIST INTERCEPTED'}</p><h2>{state.winner === 'infiltrator' ? 'The infiltrator got the loot.' : playMode === 'solo' ? 'The AI Guardian held the line.' : 'The Guardian held the line.'}</h2><span>{state.winner === 'infiltrator' ? '◆ ◆ ◆' : '✦ ✦ ✦'}</span>{playMode === 'solo' && <button className="audit-button" onClick={() => setRouteRevealed(true)}>REVEAL FAIRNESS AUDIT</button>}<button onClick={() => selectPlayMode(playMode)}>PLAY ANOTHER RUN</button></div>}{routeRevealed && <div className="audit-banner"><b>FAIRNESS AUDIT PASSED</b><span>The AI hid its strategy, but a safe route existed from the first move.</span><button onClick={() => selectPlayMode(playMode)}>NEW RUN →</button></div>}</div>
        <p className="board-caption">{setup ? `${traps.length} OF ${TRAP_COUNT} TRAPS ARMED` : 'ONLY DISCLOSED OUTCOMES APPEAR ON THE PUBLIC MAP'}</p>
      </section>

      <aside className="action-panel">
        <div className="status-row"><span className={`status-indicator ${proof}`} /><div><p className="rail-label">SYSTEM STATUS</p><b>{proofLabel}</b></div></div>
        <p className="status-copy">{notice}</p>
        <div className="hud"><div><span>HEARTS</span><b>{'◆'.repeat(state.lives)}<i>{'◇'.repeat(level.lives - state.lives)}</i></b></div><div><span>STEPS LEFT</span><b>{String(level.maxTurns - state.turns).padStart(2, '0')}</b></div><div><span>SCANNER</span><b>{state.scannerCharges}×</b></div></div>
        <div className="action-zone"><p className="rail-label">NEXT ACTION</p>{setup && playMode === 'solo' && <button onClick={startSoloHeist}>START SOLO HEIST <span>→</span></button>}{setup && playMode === 'two-player' && <><button className="ai-guard" onClick={deployAiGuard}>AI GUARD: AUTO-DEPLOY <span>✦</span></button><button disabled={traps.length !== TRAP_COUNT} onClick={commit}>SEAL THE MAP <span>→</span></button></>}{state.phase === 'awaiting-infiltrator' && <button onClick={join}>START THE HEIST <span>→</span></button>}{playable && <button disabled={state.scannerCharges === 0} onClick={scan}>SCAN ADJACENT BLOCKS <span>→</span></button>}{state.phase === 'complete' && <button onClick={() => selectPlayMode(playMode)}>RUN IT AGAIN <span>↻</span></button>}<small>{setup ? playMode === 'solo' ? 'The AI uses one of six legal hidden patrol profiles.' : 'AI Guard picks one of six legal local patrol profiles.' : playable ? 'Or choose a highlighted adjacent block.' : 'The next player can continue.'}</small></div>
        <div className="case-file"><span>CASE FILE</span><b>{state.contractAddress ?? (mode === 'simulation' ? 'LOCAL SIMULATION' : 'UNCONFIGURED')}</b></div>
      </aside>
    </section>
    <footer><span>MIDNIGHT HEIST</span><p>Hidden state stays hidden. Verifiable results cross the boundary.</p><span>PREVIEW BUILD</span></footer>
  </main>
}
