// frontend/src/components/EventLog.tsx
import { useState, useEffect } from 'react'

interface EventItem {
    type: string
    message: string
    timestamp: number
    blockNumber?: number
}

interface Props {
    arenaId: number
    events?: EventItem[]
}

function formatTime(ts: number): string {
    const d = new Date(ts)
    return d.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

export function EventLog({ arenaId, events: externalEvents }: Props) {
    const [events, setEvents] = useState<EventItem[]>(externalEvents || [])

    useEffect(() => {
        if (!externalEvents) {
            // Default events
            setEvents([
                { type: 'create', message: `Arena #${arenaId} created`, timestamp: Date.now() - 60000 },
            ])
        }
    }, [arenaId, externalEvents])

    return (
        <div className="bg-[#12121a] border border-[#1e1e2e] rounded-lg overflow-hidden">
            <div className="p-3 border-b border-[#1e1e2e] flex items-center justify-between">
                <h3 className="font-mono text-sm text-[#ff4444] uppercase tracking-wider">
                    EVENT LOG
                </h3>
                <span className="font-mono text-xs text-[#00ff88]">
                    ⚡ 2s FINALITY
                </span>
            </div>

            <div className="max-h-48 overflow-y-auto p-3 space-y-1">
                {events.length === 0 ? (
                    <div className="text-center text-[#666680] font-mono text-xs py-4">
                        WAITING FOR EVENTS...
                    </div>
                ) : (
                    events.slice().reverse().map((event, i) => (
                        <div
                            key={i}
                            className="flex items-start gap-2 py-1.5 font-mono text-xs"
                        >
                            <span className="text-[#666680] shrink-0">
                                [{formatTime(event.timestamp)}]
                            </span>
                            <span className="text-[#e0e0e0] flex-1">
                                {event.message}
                            </span>
                            {event.blockNumber && (
                                <span className="text-[#666680] shrink-0">
                                    #{event.blockNumber}
                                </span>
                            )}
                        </div>
                    ))
                )}
            </div>
        </div>
    )
}
