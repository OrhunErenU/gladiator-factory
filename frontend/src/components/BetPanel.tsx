// frontend/src/components/BetPanel.tsx
import { useState } from 'react'

interface Player {
    address: string
    score: number
}

interface Props {
    players: Player[]
    arenaId: number
    phase: number
}

function shortAddr(addr: string): string {
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`
}

export function BetPanel({ players, arenaId, phase }: Props) {
    const [selectedPlayer, setSelectedPlayer] = useState('')
    const [betAmount, setBetAmount] = useState('1')

    const canBet = phase > 0 && phase < 4

    return (
        <div className="bg-[#12121a] border border-[#1e1e2e] rounded-lg overflow-hidden">
            <div className="p-3 border-b border-[#1e1e2e]">
                <h3 className="font-mono text-sm text-[#ffaa00] uppercase tracking-wider">
                    PLACE BET
                </h3>
            </div>

            <div className="p-4">
                {!canBet ? (
                    <div className="text-center text-[#666680] font-mono text-sm py-4">
                        {phase === 0 ? 'BETTING OPENS WHEN ARENA STARTS' : 'ARENA FINISHED'}
                    </div>
                ) : (
                    <div className="space-y-4">
                        <div>
                            <label className="block font-mono text-xs text-[#666680] mb-2">
                                SELECT GLADIATOR
                            </label>
                            <select
                                value={selectedPlayer}
                                onChange={e => setSelectedPlayer(e.target.value)}
                                className="w-full bg-[#0a0a0f] border border-[#1e1e2e] rounded px-3 py-2 font-mono text-sm text-[#e0e0e0] focus:outline-none focus:border-[#ffaa00]"
                            >
                                <option value="">Select...</option>
                                {players.map(p => (
                                    <option key={p.address} value={p.address}>
                                        {shortAddr(p.address)} (Score: {p.score > 0 ? '+' : ''}{p.score})
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="block font-mono text-xs text-[#666680] mb-2">
                                BET AMOUNT (MON)
                            </label>
                            <input
                                type="number"
                                min="1"
                                step="0.5"
                                value={betAmount}
                                onChange={e => setBetAmount(e.target.value)}
                                className="w-full bg-[#0a0a0f] border border-[#1e1e2e] rounded px-3 py-2 font-mono text-sm text-[#e0e0e0] focus:outline-none focus:border-[#ffaa00]"
                                placeholder="1"
                            />
                        </div>

                        <button
                            disabled
                            className="w-full bg-[#ffaa00] text-black font-mono font-bold text-sm py-3 rounded opacity-50 cursor-not-allowed"
                        >
                            BETTING COMING SOON
                        </button>

                        <div className="font-mono text-xs text-[#666680] text-center">
                            Bet on the winner to share the bet pool
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}
