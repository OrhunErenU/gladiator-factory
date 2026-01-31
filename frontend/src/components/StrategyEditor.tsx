// frontend/src/components/StrategyEditor.tsx
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAccount } from 'wagmi'
import { useCreateArena, useJoinArena } from '@/hooks/useGladiator'

interface Props {
    code: string
    onCodeChange: (code: string) => void
    entryFee: string
}

export function StrategyEditor({ code, onCodeChange, entryFee }: Props) {
    const navigate = useNavigate()
    const { isConnected } = useAccount()
    const { createArena, isPending: isCreating } = useCreateArena()
    const { joinArena, isPending: isJoining } = useJoinArena()
    const [testResult, setTestResult] = useState<string | null>(null)
    const [isDeploying, setIsDeploying] = useState(false)

    const handleTest = () => {
        try {
            // Clean code: remove markdown backticks if present
            let cleanCode = code
                .replace(/```javascript\n?/g, '')
                .replace(/```\n?/g, '')
                .trim()

            // Build the test function body:
            // We wrap the user's code and then call decideMove
            const wrappedCode = cleanCode + '\nreturn decideMove(context);'

            const fn = new Function('context', wrappedCode)

            // Test with sample context
            const testContext = {
                round: 1,
                myScore: 0,
                opponentScore: 0,
                myHistory: [] as string[],
                opponentHistory: [] as string[],
            }

            const result = fn(testContext)
            if (result === 'cooperate' || result === 'defect') {
                setTestResult(`✓ VALID: Round 1 → "${result}"`)
            } else {
                setTestResult(`✗ INVALID: Must return "cooperate" or "defect", got "${result}"`)
            }
        } catch (err: any) {
            setTestResult(`✗ ERROR: ${err.message}`)
        }
    }

    const handleDeploy = async () => {
        if (!isConnected) {
            setTestResult('✗ CONNECT WALLET FIRST')
            return
        }

        setIsDeploying(true)
        try {
            // Save strategy to localStorage
            localStorage.setItem('gladiator_strategy', code)

            // Create arena with entry fee, 2 players, 5 rounds
            await createArena(entryFee, 2, 5)

            setTestResult('✓ ARENA CREATED — REDIRECTING...')
            setTimeout(() => navigate('/arena'), 1500)
        } catch (err: any) {
            setTestResult(`✗ ERROR: ${err.message}`)
        } finally {
            setIsDeploying(false)
        }
    }

    return (
        <div className="flex flex-col h-full bg-[#12121a] border border-[#1e1e2e] rounded-lg overflow-hidden">
            {/* Header */}
            <div className="p-3 border-b border-[#1e1e2e] flex items-center justify-between">
                <h2 className="font-mono text-sm text-[#ff4444] uppercase tracking-wider">
                    STRATEGY EDITOR
                </h2>
                <span className="font-mono text-xs text-[#666680]">
                    {code.split('\n').length} LINES
                </span>
            </div>

            {/* Code Editor */}
            <div className="flex-1 overflow-hidden">
                <textarea
                    value={code}
                    onChange={e => onCodeChange(e.target.value)}
                    className="w-full h-full bg-[#0a0a0f] text-[#00ff88] font-mono text-sm p-4 resize-none focus:outline-none"
                    spellCheck={false}
                />
            </div>

            {/* Test Result */}
            {testResult && (
                <div className={`px-4 py-2 font-mono text-xs border-t border-[#1e1e2e] ${
                    testResult.startsWith('✓') ? 'text-[#00ff88]' : 'text-[#ff4444]'
                }`}>
                    {testResult}
                </div>
            )}

            {/* Actions */}
            <div className="p-3 border-t border-[#1e1e2e] flex gap-3">
                <button
                    onClick={handleTest}
                    className="flex-1 bg-transparent border border-[#00ff88] text-[#00ff88] font-mono font-bold text-sm py-2.5 rounded hover:bg-[#00ff88]/10 transition-colors"
                >
                    TEST
                </button>
                <button
                    onClick={handleDeploy}
                    disabled={isCreating || isDeploying || !isConnected}
                    className="flex-1 bg-[#ff4444] text-white font-mono font-bold text-sm py-2.5 rounded hover:bg-[#ff5555] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                    {isCreating || isDeploying ? 'CONFIRMING...' : `DEPLOY — ${entryFee} MON`}
                </button>
            </div>
        </div>
    )
}
