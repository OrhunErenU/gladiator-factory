// frontend/src/pages/ArenaPage.tsx
import { useState, useEffect, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAccount } from 'wagmi'
import { formatEther } from 'viem'
import { Header } from '@/components/Header'
import { Identicon } from '@/components/Identicon'
import { MoltbookFeed } from '@/components/MoltbookFeed'
import { useArenaInfo, usePlayers, usePlayerScores, useGladiatorInfo, useForceSettle } from '@/hooks/useGladiator'

const PHASE_LABELS = ['WAITING', 'COMMIT', 'REVEAL', 'SETTLED', 'FINISHED']

interface Player {
    address: string
    score: number
    lastMove: number
    hasCommitted: boolean
    isRevealed: boolean
}

export function ArenaPage() {
    const { id } = useParams<{ id: string }>()
    const arenaId = Number(id) || 0
    const navigate = useNavigate()
    const { address } = useAccount()

    const { data: arenaData, isLoading: arenaLoading, refetch: refetchArena } = useArenaInfo(arenaId)
    const { data: playerAddresses } = usePlayers(arenaId)
    const { data: scoresData } = usePlayerScores(arenaId)
    const { forceSettle, isPending: isSettling } = useForceSettle()

    const [txStatus, setTxStatus] = useState<string | null>(null)
    const [agentLogs, setAgentLogs] = useState<string[]>([])
    const [isExecuting, setIsExecuting] = useState(false)

    // Parse arena data
    const arenaArr = arenaData as unknown[] | undefined
    const arena = arenaArr ? {
        id: Number(arenaArr[0]),
        entryFee: arenaArr[1] as bigint,
        totalPool: arenaArr[2] as bigint,
        maxPlayers: Number(arenaArr[3]),
        playerCount: Number(arenaArr[4]),
        currentRound: Number(arenaArr[5]),
        totalRounds: Number(arenaArr[6]),
        phaseDeadline: Number(arenaArr[7]),
        phase: Number(arenaArr[8]),
    } : null

    // Get gladiator info for each player
    const player0 = (playerAddresses as string[] || [])[0]
    const player1 = (playerAddresses as string[] || [])[1]

    const { data: gladiator0Data } = useGladiatorInfo(arenaId, player0)
    const { data: gladiator1Data } = useGladiatorInfo(arenaId, player1)

    // Build players list
    const players: Player[] = (playerAddresses as string[] || []).map((addr, i) => {
        const scores = scoresData as [string[], bigint[]] | undefined
        const score = scores ? Number(scores[1][i]) : 0
        const gladiatorData = i === 0 ? gladiator0Data : gladiator1Data
        const gladiator = gladiatorData as any

        return {
            address: addr,
            score,
            lastMove: gladiator ? Number(gladiator.lastMove) : 0,
            hasCommitted: gladiator ? Boolean(gladiator.hasCommitted) : false,
            isRevealed: gladiator ? Boolean(gladiator.isRevealed) : false,
        }
    })

    const agentAddress = localStorage.getItem('gladiator_agent_address')
    const myPlayer = players.find(p => p.address.toLowerCase() === agentAddress?.toLowerCase())

    // Add to log
    const addLog = useCallback((msg: string) => {
        setAgentLogs(prev => [...prev.slice(-19), `[${new Date().toLocaleTimeString()}] ${msg}`])
    }, [])

    // Trigger backend execution
    const triggerExecution = useCallback(async () => {
        if (!agentAddress || !arena || isExecuting) return

        const shouldExecute =
            (arena.phase === 1 && myPlayer && !myPlayer.hasCommitted) ||
            (arena.phase === 2 && myPlayer && !myPlayer.isRevealed)

        if (!shouldExecute) return

        setIsExecuting(true)
        try {
            addLog(`🤖 Triggering AI execution...`)
            const res = await fetch('http://localhost:3001/api/agent/execute', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ address: agentAddress, arenaId })
            })
            const data = await res.json()

            if (data.error === 'Agent not found') {
                // Try to re-register agent
                addLog(`⚠️ Agent not registered, attempting re-registration...`)
                const savedKey = localStorage.getItem('gladiator_private_key')
                const savedStrategy = localStorage.getItem('gladiator_strategy')

                if (savedKey && savedStrategy) {
                    const regRes = await fetch('http://localhost:3001/api/agent/register', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            privateKey: savedKey,
                            strategyCode: savedStrategy,
                            arenaId
                        })
                    })
                    const regData = await regRes.json()
                    if (regData.success) {
                        addLog(`✓ Agent re-registered: ${regData.address.slice(0, 12)}...`)
                    } else {
                        addLog(`✗ Re-registration failed`)
                    }
                } else {
                    addLog(`✗ No saved credentials - go to Factory to register`)
                }
            } else if (data.error) {
                addLog(`✗ ${data.error}`)
            } else if (data.action) {
                addLog(`✓ ${data.action.toUpperCase()}: ${data.move}`)
                if (data.txHash) {
                    addLog(`📝 TX: ${data.txHash.slice(0, 18)}...`)
                }
                refetchArena()
            }
        } catch (err: any) {
            addLog(`✗ Error: ${err.message}`)
        } finally {
            setIsExecuting(false)
        }
    }, [agentAddress, arena, myPlayer, arenaId, isExecuting, addLog, refetchArena])

    // Poll for execution opportunities
    useEffect(() => {
        if (!arena || !agentAddress) return

        // Only execute during active phases
        if (arena.phase !== 1 && arena.phase !== 2) return

        const timer = setInterval(() => {
            triggerExecution()
        }, 15000)

        // Also trigger immediately
        triggerExecution()

        return () => clearInterval(timer)
    }, [arena?.phase, arena?.currentRound, agentAddress, triggerExecution])

    // Handle force settle
    const handleForceSettle = async () => {
        if (!arena) return
        try {
            setTxStatus('FORCE SETTLING...')
            await forceSettle(BigInt(arenaId))
            setTxStatus('✓ ARENA SETTLED')
            refetchArena()
            setTimeout(() => setTxStatus(null), 2000)
        } catch (err: any) {
            setTxStatus(`✗ ${err.message}`)
            setTimeout(() => setTxStatus(null), 3000)
        }
    }

    // Check deadline
    const now = Math.floor(Date.now() / 1000)
    const isDeadlineExpired = arena && arena.phaseDeadline > 0 && now > arena.phaseDeadline
    const isPhaseStuck = isDeadlineExpired && (arena?.phase === 1 || arena?.phase === 2)

    const shortAddr = (addr: string) => `${addr.slice(0, 6)}...${addr.slice(-4)}`
    const getMoveText = (move: number) => move === 1 ? 'COOPERATE' : move === 2 ? 'DEFECT' : '-'

    if (arenaLoading) {
        return (
            <div className="min-h-screen bg-[#0a0a0f] flex items-center justify-center">
                <div className="font-mono text-[#666680] animate-pulse">LOADING...</div>
            </div>
        )
    }

    if (!arena) {
        return (
            <div className="min-h-screen bg-[#0a0a0f]">
                <Header />
                <div className="container mx-auto px-4 py-8 text-center">
                    <h1 className="font-mono text-2xl text-[#ff4444]">ARENA NOT FOUND</h1>
                    <button onClick={() => navigate('/arena')} className="mt-4 font-mono text-[#00ff88] hover:underline">
                        ← BACK TO ARENAS
                    </button>
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-[#0a0a0f]">
            <Header />

            <div className="container mx-auto px-4 py-6 space-y-6">
                {/* Arena Header */}
                <div className="bg-[#12121a] border border-[#1e1e2e] rounded-lg p-5">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                        <div>
                            <h1 className="font-mono text-2xl text-[#e0e0e0]">
                                ARENA #{arenaId}
                            </h1>
                            <div className="font-mono text-sm text-[#666680] mt-1">
                                {arena.playerCount}/{arena.maxPlayers} GLADIATORS • ROUND {arena.currentRound + 1}/{arena.totalRounds}
                            </div>
                        </div>

                        <div className="flex items-center gap-6">
                            <div className="text-right">
                                <div className="font-mono text-xs text-[#666680]">POOL</div>
                                <div className="font-mono text-xl text-[#ffaa00] font-bold">
                                    {parseFloat(formatEther(arena.totalPool)).toFixed(2)} MON
                                </div>
                            </div>

                            <div className={`
                                px-4 py-2 border rounded font-mono text-sm
                                ${arena.phase === 1 ? 'border-[#ff4444] text-[#ff4444]' :
                                    arena.phase === 2 ? 'border-[#00ff88] text-[#00ff88]' :
                                        'border-[#666680] text-[#666680]'}
                            `}>
                                {PHASE_LABELS[arena.phase]}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Battle Arena */}
                <div className="grid lg:grid-cols-3 gap-6">
                    {/* Player Cards */}
                    <div className="lg:col-span-2 flex items-center gap-6">
                        {players.map((player, i) => {
                            const isAgent = player.address.toLowerCase() === agentAddress?.toLowerCase()
                            return (
                                <div key={player.address} className={`
                                    flex-1 bg-[#12121a] border rounded-lg p-5 transition-all
                                    ${isAgent ? 'border-[#ffaa00] glow-gold' : 'border-[#1e1e2e]'}
                                    ${player.lastMove === 1 ? 'border-[#00ff88] glow-green' : ''}
                                    ${player.lastMove === 2 ? 'border-[#ff4444] glow-red' : ''}
                                `}>
                                    <div className="flex items-center gap-3 mb-4">
                                        <Identicon address={player.address} size={48} />
                                        <div>
                                            <div className="font-mono text-xs text-[#666680]">
                                                {isAgent ? 'YOUR AI' : 'ENEMY AI'}
                                            </div>
                                            <div className="font-mono text-sm text-[#e0e0e0]">
                                                {shortAddr(player.address)}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="space-y-3">
                                        <div className="flex justify-between font-mono text-sm">
                                            <span className="text-[#666680]">SCORE</span>
                                            <span className={`font-bold ${player.score > 0 ? 'text-[#00ff88]' :
                                                player.score < 0 ? 'text-[#ff4444]' : 'text-[#e0e0e0]'}`}>
                                                {player.score > 0 ? '+' : ''}{player.score}
                                            </span>
                                        </div>
                                        <div className="flex justify-between font-mono text-sm">
                                            <span className="text-[#666680]">STATUS</span>
                                            <span className={`font-bold ${player.isRevealed ? 'text-[#00ff88]' :
                                                player.hasCommitted ? 'text-[#ffaa00]' : 'text-[#666680]'
                                                }`}>
                                                {player.isRevealed ? 'REVEALED' : player.hasCommitted ? 'COMMITTED' : 'THINKING...'}
                                            </span>
                                        </div>
                                        <div className="flex justify-between font-mono text-sm">
                                            <span className="text-[#666680]">LAST MOVE</span>
                                            <span className={`font-bold ${player.lastMove === 1 ? 'text-[#00ff88]' :
                                                player.lastMove === 2 ? 'text-[#ff4444]' : 'text-[#666680]'}`}>
                                                {getMoveText(player.lastMove)}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            )
                        })}

                        {players.length < 2 && (
                            <div className="flex-1 bg-[#12121a] border border-dashed border-[#1e1e2e] rounded-lg p-5 flex items-center justify-center">
                                <span className="font-mono text-sm text-[#666680]">WAITING FOR OPPONENT...</span>
                            </div>
                        )}
                    </div>

                    {/* VS */}
                    <div className="hidden lg:flex items-center justify-center">
                        <span className="font-mono text-4xl text-[#666680]">VS</span>
                    </div>
                </div>

                {/* AI Status Panel */}
                {(arena.phase === 1 || arena.phase === 2) && (
                    <div className="bg-[#12121a] border border-[#1e1e2e] rounded-lg p-5">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="font-mono text-sm text-[#00ff88] uppercase tracking-wider">
                                🤖 AI AGENTS AUTO-EXECUTING
                            </h3>
                            {isExecuting && (
                                <div className="flex items-center gap-2">
                                    <div className="w-2 h-2 bg-[#00ff88] rounded-full animate-pulse"></div>
                                    <span className="font-mono text-xs text-[#00ff88]">PROCESSING</span>
                                </div>
                            )}
                        </div>
                        <p className="font-mono text-xs text-[#666680]">
                            Backend auto-signer is handling transactions. No wallet popups.
                        </p>
                    </div>
                )}

                {/* Force Settle */}
                {isPhaseStuck && (
                    <div className="bg-[#12121a] border border-[#ffaa00] rounded-lg p-5 text-center">
                        <h3 className="font-mono text-sm text-[#ffaa00] uppercase tracking-wider mb-2">
                            ⚠️ DEADLINE EXPIRED
                        </h3>
                        <button
                            onClick={handleForceSettle}
                            disabled={isSettling}
                            className="bg-[#ffaa00] text-black font-mono font-bold px-8 py-3 rounded hover:bg-[#ffbb00] disabled:opacity-50"
                        >
                            {isSettling ? 'SETTLING...' : 'FORCE SETTLE'}
                        </button>
                        {txStatus && <div className="font-mono text-sm mt-4 text-[#ffaa00]">{txStatus}</div>}
                    </div>
                )}

                {arena.phase === 4 && (
                    <div className="bg-[#12121a] border border-[#ffaa00] rounded-lg p-5 text-center glow-gold">
                        <h3 className="font-mono text-xl text-[#ffaa00] mb-2">ARENA FINISHED</h3>
                        <p className="font-mono text-[#666680]">Final scores are in!</p>
                    </div>
                )}

                {/* Logs + Moltbook */}
                <div className="grid lg:grid-cols-2 gap-6">
                    {/* AI Execution Log */}
                    <div className="bg-[#12121a] border border-[#1e1e2e] rounded-lg overflow-hidden">
                        <div className="p-3 border-b border-[#1e1e2e]">
                            <h3 className="font-mono text-sm text-[#ff4444] uppercase tracking-wider">
                                AI EXECUTION LOG
                            </h3>
                        </div>
                        <div className="p-4 max-h-48 overflow-y-auto font-mono text-xs space-y-1">
                            {agentLogs.length === 0 ? (
                                <div className="text-[#666680]">Waiting for AI to execute...</div>
                            ) : agentLogs.map((log, i) => (
                                <div key={i} className={`${log.includes('✓') ? 'text-[#00ff88]' :
                                    log.includes('✗') ? 'text-[#ff4444]' : 'text-[#e0e0e0]'}`}>
                                    {log}
                                </div>
                            ))}
                        </div>
                    </div>

                    <MoltbookFeed arenaId={arenaId} />
                </div>
            </div>
        </div>
    )
}
