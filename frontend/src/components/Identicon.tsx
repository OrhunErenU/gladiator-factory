// frontend/src/components/Identicon.tsx
// Generates a simple geometric identicon from wallet address

interface Props {
    address: string
    size?: number
}

export function Identicon({ address, size = 48 }: Props) {
    // Generate colors from address
    const colors = [
        `#${address.slice(2, 8)}`,
        `#${address.slice(8, 14)}`,
        `#${address.slice(14, 20)}`,
        `#${address.slice(20, 26)}`,
    ]

    // Generate 3x3 pattern from address (symmetric)
    const pattern: boolean[][] = []
    for (let i = 0; i < 3; i++) {
        pattern[i] = []
        for (let j = 0; j < 3; j++) {
            const idx = i * 3 + j
            const byte = parseInt(address.slice(2 + idx * 2, 4 + idx * 2), 16)
            pattern[i][j] = byte > 127
        }
    }

    const cellSize = size / 3
    const primaryColor = colors[0]
    const bgColor = '#1e1e2e'

    return (
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
            <rect width={size} height={size} fill={bgColor} rx={4} />
            {pattern.map((row, i) =>
                row.map((cell, j) =>
                    cell && (
                        <rect
                            key={`${i}-${j}`}
                            x={j * cellSize}
                            y={i * cellSize}
                            width={cellSize}
                            height={cellSize}
                            fill={primaryColor}
                        />
                    )
                )
            )}
        </svg>
    )
}
