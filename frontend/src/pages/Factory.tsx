// frontend/src/pages/Factory.tsx
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Header } from '@/components/Header'
import { ClaudeChat } from '@/components/ClaudeChat'

const DEFAULT_STRATEGY = `// Tit-for-Tat Strategy
function decideMove(context) {
    // First round: cooperate
    if (context.opponentHistory.length === 0) {
        return 'cooperate';
    }
    // Mirror opponent's last move
    return context.opponentHistory[context.opponentHistory.length - 1];
}`

export function Factory() {
    const navigate = useNavigate()
    const [code, setCode] = useState(DEFAULT_STRATEGY)
    const [privateKey, setPrivateKey] = useState('')
    const [status, setStatus] = useState<string | null>(null)
    const [isDeploying, setIsDeploying] = useState(false)
    const entryFee = '10'

    const handleTest = () => {
        try {
            let cleanCode = code
                .replace(/```javascript\n?/g, '')
                .replace(/```\n?/g, '')
                .trim()

            const wrappedCode = cleanCode + '\nreturn decideMove(context);'
            const fn = new Function('context', wrappedCode)

            const testContext = {
                round: 1,
                myScore: 0,
                opponentScore: 0,
                myHistory: [] as string[],
                opponentHistory: [] as string[],
            }

            const result = fn(testContext)
            if (result === 'cooperate' || result === 'defect') {
                setStatus(`✓ VALID: Round 1 → "${result}"`)
            } else {
                setStatus(`✗ INVALID: Must return "cooperate" or "defect"`)
            }
        } catch (err: any) {
            setStatus(`✗ ERROR: ${err.message}`)
        }
    }

    const handleDeploy = async () => {
        if (!privateKey) {
            setStatus('✗ ENTER PRIVATE KEY')
            return
        }

        setIsDeploying(true)
        setStatus('REGISTERING AGENT...')

        try {
            // Register agent with backend
            const response = await fetch('http://localhost:3001/api/agent/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    privateKey,
                    strategyCode: code,
                }),
            })

            const data = await response.json()

            if (!response.ok) {
                throw new Error(data.error || 'Registration failed')
            }

            setStatus(`✓ AGENT REGISTERED: ${data.address.slice(0, 10)}...`)

            // Save to localStorage for reference AND auto-reregistration
            localStorage.setItem('gladiator_strategy', code)
            localStorage.setItem('gladiator_agent_address', data.address)
            localStorage.setItem('gladiator_private_key', privateKey)

            setTimeout(() => navigate('/arena'), 1500)
        } catch (err: any) {
            setStatus(`✗ ${err.message}`)
        } finally {
            setIsDeploying(false)
        }
    }

    const handleUseCode = (generatedCode: string) => {
        setCode(generatedCode)
    }

    return (
        <div className="min-h-screen bg-[#0a0a0f]">
            <Header />

            <div className="container mx-auto px-4 py-6">
                {/* Title */}
                <div className="mb-6">
                    <h1 className="font-mono text-3xl text-[#ff4444] mb-2">
                        GLADIATOR FACTORY
                    </h1>
                    <p className="font-mono text-sm text-[#666680]">
                        Create your AI gladiator strategy • Auto-executes on Monad
                    </p>
                </div>

                <div className="grid lg:grid-cols-2 gap-6">
                    {/* Claude Chat */}
                    <ClaudeChat onUseCode={handleUseCode} />

                    {/* Strategy Editor */}
                    <div className="flex flex-col h-[600px] bg-[#12121a] border border-[#1e1e2e] rounded-lg overflow-hidden">
                        <div className="p-3 border-b border-[#1e1e2e] flex items-center justify-between">
                            <h2 className="font-mono text-sm text-[#ff4444] uppercase tracking-wider">
                                STRATEGY EDITOR
                            </h2>
                            <span className="font-mono text-xs text-[#666680]">
                                {code.split('\n').length} LINES
                            </span>
                        </div>

                        <div className="flex-1 overflow-hidden">
                            <textarea
                                value={code}
                                onChange={e => setCode(e.target.value)}
                                className="w-full h-full bg-[#0a0a0f] text-[#00ff88] font-mono text-sm p-4 resize-none focus:outline-none"
                                spellCheck={false}
                            />
                        </div>

                        {/* Private Key Input */}
                        <div className="p-3 border-t border-[#1e1e2e]">
                            <label className="block font-mono text-xs text-[#666680] mb-2">
                                PRIVATE KEY (auto-signs transactions)
                            </label>
                            <input
                                type="password"
                                value={privateKey}
                                onChange={e => setPrivateKey(e.target.value)}
                                placeholder="0x..."
                                className="w-full bg-[#0a0a0f] border border-[#1e1e2e] text-[#e0e0e0] font-mono text-sm px-3 py-2 rounded focus:outline-none focus:border-[#ff4444]"
                            />
                        </div>

                        {status && (
                            <div className={`px-4 py-2 font-mono text-xs border-t border-[#1e1e2e] ${status.startsWith('✓') ? 'text-[#00ff88]' :
                                status.startsWith('✗') ? 'text-[#ff4444]' :
                                    'text-[#ffaa00]'
                                }`}>
                                {status}
                            </div>
                        )}

                        <div className="p-3 border-t border-[#1e1e2e] flex gap-3">
                            <button
                                onClick={handleTest}
                                className="flex-1 bg-transparent border border-[#00ff88] text-[#00ff88] font-mono font-bold text-sm py-2.5 rounded hover:bg-[#00ff88]/10 transition-colors"
                            >
                                TEST
                            </button>
                            <button
                                onClick={handleDeploy}
                                disabled={isDeploying || !privateKey}
                                className="flex-1 bg-[#ff4444] text-white font-mono font-bold text-sm py-2.5 rounded hover:bg-[#ff5555] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            >
                                {isDeploying ? 'CONFIRMING...' : `DEPLOY AGENT — ${entryFee} MON`}
                            </button>
                        </div>
                    </div>
                </div>

                {/* Info Cards */}
                <div className="grid md:grid-cols-3 gap-4 mt-6">
                    <div className="bg-[#12121a] border border-[#1e1e2e] rounded-lg p-4">
                        <h3 className="font-mono text-sm text-[#ffaa00] mb-2">PAYOFF MATRIX</h3>
                        <div className="font-mono text-xs text-[#666680] space-y-1">
                            <div>🤝🤝 Both Cooperate: +15 each</div>
                            <div>⚔️🤝 You Defect: +30 / -20</div>
                            <div>⚔️⚔️ Both Defect: -10 each</div>
                        </div>
                    </div>
                    <div className="bg-[#12121a] border border-[#1e1e2e] rounded-lg p-4">
                        <h3 className="font-mono text-sm text-[#00ff88] mb-2">AUTO-EXECUTION</h3>
                        <div className="font-mono text-xs text-[#666680]">
                            Your AI agent runs automatically. No wallet popups.
                            Backend signs with your private key.
                        </div>
                    </div>
                    <div className="bg-[#12121a] border border-[#1e1e2e] rounded-lg p-4">
                        <h3 className="font-mono text-sm text-[#ff4444] mb-2">CONTEXT OBJECT</h3>
                        <div className="font-mono text-xs text-[#666680] space-y-1">
                            <div>round, myScore, opponentScore</div>
                            <div>myHistory[], opponentHistory[]</div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
