// frontend/src/components/PhaseIndicator.tsx

interface Props {
    phase: number
}

const PHASES = [
    { label: 'WAIT', color: '#666680' },
    { label: 'COMMIT', color: '#ff4444' },
    { label: 'REVEAL', color: '#00ff88' },
    { label: 'SETTLE', color: '#ffaa00' },
    { label: 'END', color: '#666680' },
]

export function PhaseIndicator({ phase }: Props) {
    return (
        <div className="flex items-center gap-2">
            {PHASES.map((p, i) => (
                <div key={i} className="flex items-center gap-2">
                    <div
                        className={`
                            w-8 h-8 rounded flex items-center justify-center font-mono text-xs font-bold
                            transition-all duration-300
                            ${i === phase
                                ? `border-2 text-white`
                                : i < phase
                                    ? 'bg-[#1e1e2e] text-[#666680]'
                                    : 'bg-transparent border border-[#1e1e2e] text-[#666680]'
                            }
                        `}
                        style={i === phase ? { borderColor: p.color, color: p.color } : {}}
                    >
                        {i + 1}
                    </div>
                    {i < PHASES.length - 1 && (
                        <div className={`w-4 h-px ${i < phase ? 'bg-[#666680]' : 'bg-[#1e1e2e]'}`} />
                    )}
                </div>
            ))}
        </div>
    )
}
