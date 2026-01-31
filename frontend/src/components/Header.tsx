// frontend/src/components/Header.tsx
import { Link, useLocation } from 'react-router-dom'
import { ConnectButton } from '@rainbow-me/rainbowkit'
import { useAccount, useBalance } from 'wagmi'

const NAV_LINKS = [
    { path: '/', label: 'FACTORY' },
    { path: '/arena', label: 'ARENAS' },
    { path: '/spectate', label: 'SPECTATE' },
]

export function Header() {
    const location = useLocation()
    const { address, isConnected } = useAccount()
    const { data: balance } = useBalance({ address })

    return (
        <header className="bg-[#0a0a0f] border-b border-[#1e1e2e] sticky top-0 z-50">
            <div className="container mx-auto px-4 h-14 flex items-center justify-between">
                {/* Logo */}
                <Link to="/" className="flex items-center gap-2">
                    <span className="text-[#ff4444] font-mono font-bold text-lg tracking-wider">
                        ⚔ GLADIATOR FACTORY
                    </span>
                </Link>

                {/* Navigation */}
                <nav className="flex items-center gap-6">
                    {NAV_LINKS.map(link => {
                        const isActive = location.pathname === link.path ||
                            (link.path !== '/' && location.pathname.startsWith(link.path))
                        return (
                            <Link
                                key={link.path}
                                to={link.path}
                                className={`
                                    font-mono text-sm uppercase tracking-wide py-4
                                    transition-colors duration-200
                                    ${isActive
                                        ? 'text-[#ff4444] border-b-2 border-[#ff4444]'
                                        : 'text-[#666680] hover:text-[#e0e0e0]'
                                    }
                                `}
                            >
                                {link.label}
                            </Link>
                        )
                    })}
                </nav>

                {/* Wallet */}
                <div className="flex items-center gap-3">
                    {isConnected && balance && (
                        <div className="bg-[#12121a] border border-[#1e1e2e] rounded-lg px-3 py-1.5 flex items-center gap-2">
                            <span className="text-[#ffaa00] font-mono text-sm font-medium">
                                {parseFloat(balance.formatted).toFixed(2)} MON
                            </span>
                            <span className="text-[#1e1e2e]">|</span>
                            <span className="text-[#666680] font-mono text-xs">
                                {address?.slice(0, 6)}...{address?.slice(-4)}
                            </span>
                        </div>
                    )}
                    <ConnectButton.Custom>
                        {({ account, chain, openConnectModal, openAccountModal, mounted }) => {
                            const connected = mounted && account && chain
                            return (
                                <button
                                    onClick={connected ? openAccountModal : openConnectModal}
                                    className={`
                                        font-mono text-sm px-4 py-2 rounded-lg transition-all
                                        ${connected
                                            ? 'bg-[#12121a] border border-[#1e1e2e] text-[#666680] hover:border-[#ff4444]'
                                            : 'bg-[#ff4444] text-white hover:bg-[#ff5555]'
                                        }
                                    `}
                                >
                                    {connected ? 'CONNECTED' : 'CONNECT WALLET'}
                                </button>
                            )
                        }}
                    </ConnectButton.Custom>
                </div>
            </div>
        </header>
    )
}
