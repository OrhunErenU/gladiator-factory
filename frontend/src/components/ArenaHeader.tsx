// frontend/src/components/ArenaHeader.tsx
import { formatEther } from 'viem'
import { Countdown } from './Countdown'

interface Props {
    arenaId: number
    totalPool: bigint
    currentRound: number
    totalRounds: number
    phase: number
    phaseDeadline: number
    playerCount: number
    maxPlayers: number
}

const PHASE_LABELS = ['WAITING', 'COMMIT', 'REVEAL', 'SETTLED', 'FINISHED']

export function ArenaHeader({
    arenaId,
    totalPool,
    currentRound,
    totalRounds,
    phase,
    phaseDeadline,
    playerCount,
    maxPlayers
}: Props) {
    return (
        <div className="bg-[#12121a] border border-[#1e1e2e] rounded-lg p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="font-mono text-2xl text-[#e0e0e0]">
                        ARENA #{arenaId}
                    </h1>
                    <div className="font-mono text-sm text-[#666680] mt-1">
                        {playerCount}/{maxPlayers} PLAYERS • ROUND {currentRound}/{totalRounds}
                    </div>
                </div>

                <div className="flex items-center gap-6">
                    <div className="text-right">
                        <div className="font-mono text-xs text-[#666680]">POOL</div>
                        <div className="font-mono text-xl text-[#ffaa00] font-bold">
                            {parseFloat(formatEther(totalPool)).toFixed(2)} MON
                        </div>
                    </div>

                    {phase > 0 && phase < 4 && (
                        <Countdown deadline={phaseDeadline} />
                    )}

                    <div className={`
                        px-4 py-2 border rounded font-mono text-sm
                        ${phase === 1 ? 'border-[#ff4444] text-[#ff4444]' :
                            phase === 2 ? 'border-[#00ff88] text-[#00ff88]' :
                                'border-[#666680] text-[#666680]'}
                    `}>
                        {PHASE_LABELS[phase]}
                    </div>
                </div>
            </div>
        </div>
    )
}
