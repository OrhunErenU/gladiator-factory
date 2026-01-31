// frontend/src/pages/SpectatePage.tsx
import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { formatEther } from 'viem'
import { Header } from '@/components/Header'
import { Identicon } from '@/components/Identicon'
import { MoltbookFeed } from '@/components/MoltbookFeed'
import { useArenaInfo, usePlayers, usePlayerScores, useArenas } from '@/hooks/useGladiator'

const PHASE_LABELS = ['WAITING', 'COMMIT', 'REVEAL', 'SETTLED', 'FINISHED']

interface Player {
    address: string
    score: number
    lastMove: number
}

export function SpectatePage() {
    const { id } = useParams<{ id: string }>()
    const navigate = useNavigate()
    const [selectedArena, setSelectedArena] = useState(Number(id) || 0)

    const { nextArenaId } = useArenas()
    const { data: arenaData, isLoading } = useArenaInfo(selectedArena)
    const { data: playerAddresses } = usePlayers(selectedArena)
    const { data: scoresData } = usePlayerScores(selectedArena)

    useEffect(() => {
        if (id !== String(selectedArena)) {
            navigate(`/spectate/${selectedArena}`, { replace: true })
        }
    }, [selectedArena, id, navigate])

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

    // Build players list
    const players: Player[] = (playerAddresses as string[] || []).map((addr, i) => {
        const scores = scoresData as [string[], bigint[]] | undefined
        const score = scores ? Number(scores[1][i]) : 0
        return {
            address: addr,
            score,
            lastMove: 0,
        }
    })

    const arenaOptions = Array.from({ length: nextArenaId }, (_, i) => i)
    const shortAddr = (addr: string) => `${addr.slice(0, 6)}...${addr.slice(-4)}`
    const getMoveText = (move: number) => move === 1 ? 'COOPERATE' : move === 2 ? 'DEFECT' : '-'

    return (
        <div className="min-h-screen bg-[#0a0a0f]">
            <Header />

            {/* Spectator Banner */}
            <div className="bg-[#12121a] border-b border-[#ffaa00]/30">
                <div className="container mx-auto px-4 py-2 flex items-center justify-between">
                    <span className="font-mono text-sm text-[#ffaa00] uppercase tracking-wider">
                        👁 SPECTATOR MODE
                    </span>

                    <select
                        value={selectedArena}
                        onChange={e => setSelectedArena(Number(e.target.value))}
                        className="bg-[#0a0a0f] border border-[#1e1e2e] rounded px-3 py-1.5 font-mono text-sm text-[#e0e0e0] focus:outline-none focus:border-[#ffaa00]"
                    >
                        {arenaOptions.length === 0 ? (
                            <option value="0">NO ARENAS</option>
                        ) : (
                            arenaOptions.map(i => (
                                <option key={i} value={i}>ARENA #{i}</option>
                            ))
                        )}
                    </select>
                </div>
            </div>

            <main className="container mx-auto px-4 py-6 space-y-6">
                {isLoading ? (
                    <div className="text-center py-12">
                        <span className="font-mono text-[#666680] animate-pulse">LOADING...</span>
                    </div>
                ) : !arena ? (
                    <div className="text-center py-12 font-mono text-[#666680]">
                        ARENA #{selectedArena} NOT FOUND
                    </div>
                ) : (
                    <>
                        {/* Arena Header */}
                        <div className="bg-[#12121a] border border-[#1e1e2e] rounded-lg p-5">
                            <div className="flex flex-wrap items-center justify-between gap-4">
                                <div>
                                    <h1 className="font-mono text-2xl text-[#e0e0e0]">
                                        ARENA #{selectedArena}
                                    </h1>
                                    <div className="font-mono text-sm text-[#666680] mt-1">
                                        {arena.playerCount}/{arena.maxPlayers} PLAYERS • ROUND {arena.currentRound}/{arena.totalRounds}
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

                        {/* Player Cards */}
                        <div className="grid md:grid-cols-2 gap-6">
                            {players.map((player, i) => (
                                <div
                                    key={player.address}
                                    className={`
                                        bg-[#12121a] border border-[#1e1e2e] rounded-lg p-5
                                        ${player.lastMove === 1 ? 'border-[#00ff88] glow-green' : ''}
                                        ${player.lastMove === 2 ? 'border-[#ff4444] glow-red' : ''}
                                    `}
                                >
                                    <div className="flex items-center gap-3 mb-4">
                                        <Identicon address={player.address} size={48} />
                                        <div>
                                            <div className="font-mono text-xs text-[#666680]">
                                                GLADIATOR {i + 1}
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
                                                    player.score < 0 ? 'text-[#ff4444]' :
                                                        'text-[#e0e0e0]'
                                                }`}>
                                                {player.score > 0 ? '+' : ''}{player.score}
                                            </span>
                                        </div>
                                        <div className="flex justify-between font-mono text-sm">
                                            <span className="text-[#666680]">LAST MOVE</span>
                                            <span className={`font-bold ${player.lastMove === 1 ? 'text-[#00ff88]' :
                                                    player.lastMove === 2 ? 'text-[#ff4444]' :
                                                        'text-[#666680]'
                                                }`}>
                                                {getMoveText(player.lastMove)}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            ))}

                            {players.length === 0 && (
                                <div className="col-span-2 bg-[#12121a] border border-dashed border-[#1e1e2e] rounded-lg p-8 text-center">
                                    <span className="font-mono text-sm text-[#666680]">NO PLAYERS YET</span>
                                </div>
                            )}
                        </div>

                        {/* Bet Panel */}
                        <div className="bg-[#12121a] border border-[#1e1e2e] rounded-lg p-5">
                            <h3 className="font-mono text-sm text-[#ffaa00] uppercase tracking-wider mb-4">
                                PLACE BET
                            </h3>
                            <div className="grid md:grid-cols-2 gap-4">
                                {players.map((player, i) => (
                                    <button
                                        key={player.address}
                                        className="bg-[#0a0a0f] border border-[#1e1e2e] hover:border-[#ffaa00] rounded-lg p-4 text-left transition-colors"
                                    >
                                        <div className="font-mono text-xs text-[#666680] mb-1">
                                            BET ON GLADIATOR {i + 1}
                                        </div>
                                        <div className="font-mono text-sm text-[#e0e0e0]">
                                            {shortAddr(player.address)}
                                        </div>
                                    </button>
                                ))}
                            </div>
                            <div className="mt-4 text-center">
                                <button
                                    disabled
                                    className="bg-[#ffaa00] text-black font-mono font-bold text-sm px-8 py-2 rounded opacity-50 cursor-not-allowed"
                                >
                                    BETTING COMING SOON
                                </button>
                            </div>
                        </div>

                        {/* Moltbook Feed */}
                        <MoltbookFeed arenaId={selectedArena} />
                    </>
                )}
            </main>
        </div>
    )
}
