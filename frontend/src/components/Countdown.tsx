// frontend/src/components/Countdown.tsx
import { useState, useEffect } from 'react'

interface Props {
    deadline: number // Unix timestamp in seconds
    onExpire?: () => void
}

export function Countdown({ deadline, onExpire }: Props) {
    const [timeLeft, setTimeLeft] = useState(0)

    useEffect(() => {
        const update = () => {
            const now = Math.floor(Date.now() / 1000)
            const remaining = Math.max(0, deadline - now)
            setTimeLeft(remaining)

            if (remaining === 0 && onExpire) {
                onExpire()
            }
        }

        update()
        const interval = setInterval(update, 1000)
        return () => clearInterval(interval)
    }, [deadline, onExpire])

    const isUrgent = timeLeft <= 5 && timeLeft > 0
    const isExpired = timeLeft === 0

    return (
        <div className={`
            font-mono text-lg font-bold px-4 py-2 border rounded
            ${isExpired ? 'border-[#666680] text-[#666680]' :
                isUrgent ? 'border-[#ff4444] text-[#ff4444] animate-pulse' :
                    'border-[#1e1e2e] text-[#e0e0e0]'}
        `}>
            {isExpired ? 'EXPIRED' : `${timeLeft}s`}
        </div>
    )
}
