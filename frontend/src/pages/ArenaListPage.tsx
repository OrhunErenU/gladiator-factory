// frontend/src/pages/ArenaListPage.tsx
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { formatEther, parseEther, keccak256, toBytes } from 'viem'
import { useAccount } from 'wagmi'
import { Header } from '@/components/Header'
import { useArenas, useArenaInfo, useJoinArena } from '@/hooks/useGladiator'

const PHASE_LABELS = ['WAITING', 'COMMIT', 'REVEAL', 'SETTLED', 'FINISHED']
const PHASE_BORDERS: Record<number, string> = {
    0: 'border-[#ffaa00]',
    1: 'border-[#ff4444]',
    2: 'border-[#00ff88]',
    3: 'border-[#00ff88]',
    4: 'border-[#666680]',
}

function ArenaCard({ arenaId }: { arenaId: number }) {
    const { data } = useArenaInfo(arenaId)
    const { address, isConnected } = useAccount()
    const { joinArena, isPending: isJoining } = useJoinArena()
    const navigate = useNavigate()
    const [joinStatus, setJoinStatus] = useState<string | null>(null)

    if (!data) {
        return (
            <div className="bg-[#12121a] border border-[#1e1e2e] rounded-lg p-6">
                <div className="skeleton h-6 w-1/2 mb-4 rounded" />
                <div className="skeleton h-4 w-3/4 rounded" />
            </div>
        )
    }

    const arenaArr = data as unknown[]
    const arena = {
        entryFee: arenaArr[1] as bigint,
        totalPool: arenaArr[2] as bigint,
        maxPlayers: Number(arenaArr[3]),
        playerCount: Number(arenaArr[4]),
        currentRound: Number(arenaArr[5]),
        totalRounds: Number(arenaArr[6]),
        phase: Number(arenaArr[8]),
    }

    const canJoin = arena.phase === 0 && arena.playerCount < arena.maxPlayers

    const handleJoin = async (e: React.MouseEvent) => {
        e.preventDefault() // Don't navigate via Link
        e.stopPropagation()

        if (!isConnected) {
            setJoinStatus('CONNECT WALLET FIRST')
            return
        }

        try {
            setJoinStatus('CONFIRMING...')

            // Get strategy from localStorage or use default
            const savedStrategy = localStorage.getItem('gladiator_strategy') || 'function decideMove(context) { return "cooperate"; }'
            const strategyHash = keccak256(toBytes(savedStrategy))

            await joinArena(BigInt(arenaId), strategyHash, arena.entryFee)

            setJoinStatus('JOINED!')
            setTimeout(() => navigate(`/arena/${arenaId}`), 1000)
        } catch (err: any) {
            setJoinStatus(`ERROR: ${err.message?.slice(0, 50)}`)
            setTimeout(() => setJoinStatus(null), 3000)
        }
    }

    return (
        <Link
            to={`/arena/${arenaId}`}
            className="block bg-[#12121a] border border-[#1e1e2e] rounded-lg p-5 transition-all duration-200 hover:border-[#ff4444]"
        >
            <div className="flex justify-between items-start mb-4">
                <h3 className="font-mono text-lg text-[#e0e0e0]">
                    ARENA #{arenaId}
                </h3>
                <span className={`px-2 py-0.5 border rounded font-mono text-xs ${PHASE_BORDERS[arena.phase]} text-[#e0e0e0]`}>
                    {PHASE_LABELS[arena.phase]}
                </span>
            </div>

            <div className="space-y-2 font-mono text-sm">
                <div className="flex justify-between">
                    <span className="text-[#666680]">ENTRY</span>
                    <span className="text-[#e0e0e0]">{parseFloat(formatEther(arena.entryFee)).toFixed(2)} MON</span>
                </div>
                <div className="flex justify-between">
                    <span className="text-[#666680]">POOL</span>
                    <span className="text-[#ffaa00]">{parseFloat(formatEther(arena.totalPool)).toFixed(2)} MON</span>
                </div>
                <div className="flex justify-between">
                    <span className="text-[#666680]">PLAYERS</span>
                    <span className="text-[#e0e0e0]">{arena.playerCount}/{arena.maxPlayers}</span>
                </div>
                <div className="flex justify-between">
                    <span className="text-[#666680]">ROUND</span>
                    <span className="text-[#e0e0e0]">{arena.currentRound}/{arena.totalRounds}</span>
                </div>
            </div>

            {canJoin && (
                <button
                    onClick={handleJoin}
                    disabled={isJoining}
                    className="mt-4 w-full bg-[#00ff88] text-black text-center py-2 rounded font-mono font-bold text-sm hover:bg-[#00dd77] disabled:opacity-50 transition-colors"
                >
                    {isJoining ? 'CONFIRMING...' : `JOIN — ${parseFloat(formatEther(arena.entryFee)).toFixed(0)} MON`}
                </button>
            )}

            {!canJoin && arena.phase > 0 && (
                <div className="mt-4 text-center py-2 rounded font-mono text-sm text-[#666680] border border-[#1e1e2e]">
                    {arena.phase === 4 ? 'FINISHED' : 'IN PROGRESS — SPECTATE'}
                </div>
            )}

            {joinStatus && (
                <div className={`mt-2 text-center font-mono text-xs ${
                    joinStatus === 'JOINED!' ? 'text-[#00ff88]' :
                    joinStatus === 'CONFIRMING...' ? 'text-[#ffaa00]' :
                    'text-[#ff4444]'
                }`}>
                    {joinStatus}
                </div>
            )}
        </Link>
    )
}

export function ArenaListPage() {
    const { nextArenaId, isLoading } = useArenas()
    const arenaIds = Array.from({ length: nextArenaId }, (_, i) => i)

    return (
        <div className="min-h-screen bg-[#0a0a0f]">
            <Header />
            <main className="container mx-auto px-4 py-8">
                <div className="flex items-center justify-between mb-8">
                    <h1 className="font-mono text-2xl text-[#ff4444] uppercase tracking-wider">
                        ACTIVE ARENAS
                    </h1>
                    <Link
                        to="/"
                        className="bg-[#ff4444] text-white font-mono font-bold text-sm px-5 py-2 rounded hover:bg-[#ff5555]"
                    >
                        CREATE STRATEGY
                    </Link>
                </div>

                <div className="bg-[#12121a] border border-[#1e1e2e] rounded-lg p-3 mb-6 flex items-center justify-center gap-6 text-sm font-mono">
                    <span className="text-[#666680]">MONAD TESTNET</span>
                    <span className="text-[#1e1e2e]">|</span>
                    <span className="text-[#00ff88]">2s FINALITY</span>
                    <span className="text-[#1e1e2e]">|</span>
                    <span className="text-[#ffaa00]">PARALLEL EXECUTION</span>
                </div>

                {isLoading ? (
                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {[0, 1, 2].map(i => (
                            <div key={i} className="bg-[#12121a] border border-[#1e1e2e] rounded-lg p-6">
                                <div className="skeleton h-6 w-1/2 mb-4 rounded" />
                                <div className="skeleton h-4 w-3/4 mb-2 rounded" />
                                <div className="skeleton h-4 w-2/3 rounded" />
                            </div>
                        ))}
                    </div>
                ) : arenaIds.length === 0 ? (
                    <div className="text-center py-12 text-[#666680] font-mono">
                        <p className="text-lg">NO ARENAS YET</p>
                        <p className="text-sm mt-1">CREATE A STRATEGY AND DEPLOY</p>
                    </div>
                ) : (
                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {arenaIds.map(id => (
                            <ArenaCard key={id} arenaId={id} />
                        ))}
                    </div>
                )}
            </main>
        </div>
    )
}
