// frontend/src/hooks/useStrategy.ts
import { useState, useCallback } from 'react'
import { keccak256, toBytes } from 'viem'

const DEFAULT_STRATEGY = `function decideMove(context) {
  // Tit-for-Tat: Start cooperative, then mirror opponent
  if (context.round === 1) {
    return 'cooperate';
  }
  const lastOpponentMove = context.opponentHistory[context.opponentHistory.length - 1];
  return lastOpponentMove || 'cooperate';
}`

interface TestContext {
    myHistory: string[]
    opponentHistory: string[]
    myScore: number
    opponentScore: number
    round: number
}

export function useStrategy() {
    const [code, setCode] = useState(DEFAULT_STRATEGY)
    const [testResult, setTestResult] = useState<string | null>(null)
    const [testError, setTestError] = useState<string | null>(null)

    const testStrategy = useCallback(() => {
        const testContext: TestContext = {
            myHistory: ['cooperate', 'defect'],
            opponentHistory: ['cooperate', 'cooperate'],
            myScore: 5,
            opponentScore: 15,
            round: 3
        }

        try {
            // Create function from code
            const fn = new Function('context', `
                ${code}
                return decideMove(context);
            `)
            const result = fn(testContext)

            if (result !== 'cooperate' && result !== 'defect') {
                setTestError(`Invalid result: ${result}. Must return 'cooperate' or 'defect'`)
                setTestResult(null)
            } else {
                setTestResult(result)
                setTestError(null)
            }
            return result
        } catch (err) {
            const errorMsg = err instanceof Error ? err.message : 'Unknown error'
            setTestError(errorMsg)
            setTestResult(null)
            return null
        }
    }, [code])

    const computeHash = useCallback((): `0x${string}` => {
        return keccak256(toBytes(code))
    }, [code])

    const runStrategy = useCallback((context: TestContext): 'cooperate' | 'defect' => {
        try {
            const fn = new Function('context', `
                ${code}
                return decideMove(context);
            `)
            const result = fn(context)
            return result === 'defect' ? 'defect' : 'cooperate'
        } catch {
            return 'cooperate' // Default to cooperate on error
        }
    }, [code])

    return {
        code,
        setCode,
        testStrategy,
        testResult,
        testError,
        computeHash,
        runStrategy
    }
}
