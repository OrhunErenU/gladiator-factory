// frontend/src/components/PlayerGrid.tsx
import { useAccount } from 'wagmi'
import { Identicon } from './Identicon'

interface Player {
    address: string
    score: number
    lastMove: number // 0=none, 1=cooperate, 2=defect
    hasCommitted?: boolean
    isRevealed?: boolean
}

interface Props {
    players: Player[]
    phase: number
}

function shortAddr(addr: string): string {
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`
}

export function PlayerGrid({ players, phase }: Props) {
    const { address } = useAccount()

    const getMoveDisplay = (player: Player) => {
        if (player.isRevealed || player.lastMove > 0) {
            return player.lastMove === 1 ? '🤝' : player.lastMove === 2 ? '⚔️' : '-'
        }
        if (player.hasCommitted) {
            return '🔒'
        }
        return '-'
    }

    return (
        <div className="grid grid-cols-2 gap-4">
            {players.map(player => {
                const isMe = player.address.toLowerCase() === address?.toLowerCase()
                const moveGlow = player.lastMove === 1 ? 'glow-green border-[#00ff88]' :
                    player.lastMove === 2 ? 'glow-red border-[#ff4444]' : ''

                return (
                    <div
                        key={player.address}
                        className={`
                            bg-[#12121a] border rounded-lg p-5 transition-all
                            ${isMe ? 'border-[#ffaa00] glow-gold' : `border-[#1e1e2e] ${moveGlow}`}
                        `}
                    >
                        <div className="flex items-center gap-3 mb-4">
                            <Identicon address={player.address} size={48} />
                            <div>
                                <div className="font-mono text-xs text-[#666680]">
                                    {isMe ? 'YOU' : 'OPPONENT'}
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
                                <span className="text-[#666680]">MOVE</span>
                                <span className="text-2xl">{getMoveDisplay(player)}</span>
                            </div>
                        </div>

                        {phase === 1 && !player.hasCommitted && (
                            <div className="mt-3 text-center font-mono text-xs text-[#666680]">
                                WAITING...
                            </div>
                        )}
                        {phase === 1 && player.hasCommitted && !player.isRevealed && (
                            <div className="mt-3 text-center font-mono text-xs text-[#ffaa00]">
                                COMMITTED
                            </div>
                        )}
                    </div>
                )
            })}
        </div>
    )
}
