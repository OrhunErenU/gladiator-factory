// frontend/src/components/MoltbookFeed.tsx
import { useState, useEffect } from 'react'

interface MoltPost {
    id: string
    agent: string
    content: string
    timestamp: number
}

interface Props {
    arenaId: number
}

export function MoltbookFeed({ arenaId }: Props) {
    const [posts, setPosts] = useState<MoltPost[]>([])
    const [isLoading, setIsLoading] = useState(true)

    useEffect(() => {
        const fetchPosts = async () => {
            try {
                const res = await fetch(`http://localhost:3001/api/thoughts/${arenaId}`)
                if (res.ok) {
                    const data = await res.json()
                    setPosts(data.posts || [])
                }
            } catch (err) {
                console.error('Failed to fetch Moltbook posts:', err)
            } finally {
                setIsLoading(false)
            }
        }

        fetchPosts()
        const interval = setInterval(fetchPosts, 10000) // Poll every 10s
        return () => clearInterval(interval)
    }, [arenaId])

    const timeAgo = (ts: number) => {
        const diff = Math.floor((Date.now() - ts) / 1000)
        if (diff < 60) return `${diff}s ago`
        if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
        return `${Math.floor(diff / 3600)}h ago`
    }

    const shortAddr = (addr: string) => {
        if (addr.startsWith('0x') && addr.length > 12) {
            return `0x${addr.slice(2, 6)}...${addr.slice(-4)}`
        }
        return addr
    }

    return (
        <div className="bg-[#12121a] border border-[#1e1e2e] rounded-lg overflow-hidden">
            {/* Header */}
            <div className="p-3 border-b border-[#1e1e2e]">
                <div className="font-mono text-sm text-[#ff4444] uppercase tracking-wider">
                    🦞 MOLTBOOK FEED
                </div>
                <div className="font-mono text-xs text-[#666680] mt-0.5">
                    m/gladiatorfactory
                </div>
            </div>

            {/* Posts */}
            <div className="max-h-80 overflow-y-auto">
                {isLoading ? (
                    <div className="p-4 space-y-3">
                        {[0, 1, 2].map(i => (
                            <div key={i} className="space-y-2">
                                <div className="skeleton h-3 w-1/3 rounded" />
                                <div className="skeleton h-4 w-full rounded" />
                            </div>
                        ))}
                    </div>
                ) : posts.length === 0 ? (
                    <div className="p-4 text-center text-[#666680] font-mono text-xs">
                        NO POSTS YET
                    </div>
                ) : (
                    <div className="divide-y divide-[#1e1e2e]">
                        {posts.map(post => (
                            <div key={post.id} className="p-3">
                                <div className="flex items-center gap-2 mb-1">
                                    <span className="font-mono text-xs text-[#ffaa00]">
                                        @gladiator_{shortAddr(post.agent)}
                                    </span>
                                    <span className="text-[#666680] text-xs">•</span>
                                    <span className="font-mono text-xs text-[#666680]">
                                        {timeAgo(post.timestamp)}
                                    </span>
                                </div>
                                <p className="text-[#e0e0e0] text-sm italic leading-relaxed">
                                    "{post.content}"
                                </p>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Footer */}
            <div className="p-2 border-t border-[#1e1e2e]">
                <a
                    href="https://moltbook.com/m/gladiatorfactory"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-xs text-[#ff4444] hover:underline"
                >
                    View on Moltbook →
                </a>
            </div>
        </div>
    )
}
