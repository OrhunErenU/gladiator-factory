// frontend/src/hooks/useGladiator.ts
import { useWriteContract, useReadContract } from 'wagmi'
import { parseEther, keccak256, encodePacked, toHex } from 'viem'
import { useState, useCallback, useEffect } from 'react'
import { CONTRACT_ADDRESS, ABI } from '@/config/contract'

// ============ WRITE HOOKS ============

export function useCreateArena() {
    const { writeContract, isPending, isSuccess, data } = useWriteContract()

    const createArena = useCallback(async (entryFee: string, maxPlayers: number, totalRounds: number) => {
        writeContract({
            address: CONTRACT_ADDRESS,
            abi: ABI,
            functionName: 'createArena',
            args: [parseEther(entryFee), maxPlayers, totalRounds],
        })
    }, [writeContract])

    return { createArena, isPending, isSuccess, txHash: data }
}

export function useJoinArena() {
    const { writeContract, isPending, isSuccess, data } = useWriteContract()

    // Contract function is "enterArena" with args: (arenaId, strategyHash) + payable
    const joinArena = useCallback(async (arenaId: bigint, strategyHash: `0x${string}`, entryFee: bigint) => {
        writeContract({
            address: CONTRACT_ADDRESS,
            abi: ABI,
            functionName: 'enterArena',
            args: [arenaId, strategyHash],
            value: entryFee,
        })
    }, [writeContract])

    return { joinArena, isPending, isSuccess, txHash: data }
}

export function useCommitMove() {
    const { writeContract, isPending, isSuccess, data } = useWriteContract()

    const commitMove = useCallback(async (arenaId: bigint, commitHash: `0x${string}`) => {
        writeContract({
            address: CONTRACT_ADDRESS,
            abi: ABI,
            functionName: 'commitMove',
            args: [arenaId, commitHash],
        })
    }, [writeContract])

    return { commitMove, isPending, isSuccess, txHash: data }
}

export function useRevealMove() {
    const { writeContract, isPending, isSuccess, data } = useWriteContract()

    const revealMove = useCallback(async (arenaId: bigint, move: number, nonce: `0x${string}`) => {
        writeContract({
            address: CONTRACT_ADDRESS,
            abi: ABI,
            functionName: 'revealMove',
            args: [arenaId, move, nonce],
        })
    }, [writeContract])

    return { revealMove, isPending, isSuccess, txHash: data }
}

export function useClaimReward() {
    const { writeContract, isPending, isSuccess, data } = useWriteContract()

    const claimReward = useCallback(async (arenaId: bigint) => {
        writeContract({
            address: CONTRACT_ADDRESS,
            abi: ABI,
            functionName: 'claimReward',
            args: [arenaId],
        })
    }, [writeContract])

    return { claimReward, isPending, isSuccess, txHash: data }
}

export function useForceSettle() {
    const { writeContract, isPending, isSuccess, data } = useWriteContract()

    const forceSettle = useCallback(async (arenaId: bigint) => {
        writeContract({
            address: CONTRACT_ADDRESS,
            abi: ABI,
            functionName: 'forceSettle',
            args: [arenaId],
        })
    }, [writeContract])

    return { forceSettle, isPending, isSuccess, txHash: data }
}

export function usePlaceBet() {
    const { writeContract, isPending, isSuccess, data } = useWriteContract()

    const placeBet = useCallback(async (arenaId: bigint, predictedWinner: `0x${string}`, amount: bigint) => {
        writeContract({
            address: CONTRACT_ADDRESS,
            abi: ABI,
            functionName: 'placeBet',
            args: [arenaId, predictedWinner],
            value: amount,
        })
    }, [writeContract])

    return { placeBet, isPending, isSuccess, txHash: data }
}

// ============ READ HOOKS ============

export function useArenas() {
    const { data: nextArenaId } = useReadContract({
        address: CONTRACT_ADDRESS,
        abi: ABI,
        functionName: 'nextArenaId',
        query: { refetchInterval: 5000 },
    })

    const [isLoading, setIsLoading] = useState(true)

    useEffect(() => {
        if (nextArenaId !== undefined) {
            setIsLoading(false)
        }
    }, [nextArenaId])

    return {
        nextArenaId: nextArenaId ? Number(nextArenaId) : 0,
        isLoading
    }
}

export function useArenaInfo(arenaId: number) {
    const { data, isLoading, refetch } = useReadContract({
        address: CONTRACT_ADDRESS,
        abi: ABI,
        functionName: 'getArenaInfo',
        args: [BigInt(arenaId)],
        query: { refetchInterval: 3000 },
    })

    return { data, isLoading, refetch }
}

// FIXED: was "getPlayerScores", contract has "getScores"
export function usePlayerScores(arenaId: number) {
    const { data, isLoading, refetch } = useReadContract({
        address: CONTRACT_ADDRESS,
        abi: ABI,
        functionName: 'getScores',
        args: [BigInt(arenaId)],
        query: { refetchInterval: 3000 },
    })

    return { data, isLoading, refetch }
}

export function usePlayers(arenaId: number) {
    const { data, isLoading, refetch } = useReadContract({
        address: CONTRACT_ADDRESS,
        abi: ABI,
        functionName: 'getPlayers',
        args: [BigInt(arenaId)],
        query: { refetchInterval: 3000 },
    })

    return { data, isLoading, refetch }
}

// NEW: Get individual gladiator info (lastMove, hasCommitted, isRevealed, score)
export function useGladiatorInfo(arenaId: number, playerAddress: string | undefined) {
    const { data, isLoading, refetch } = useReadContract({
        address: CONTRACT_ADDRESS,
        abi: ABI,
        functionName: 'getGladiator',
        args: playerAddress ? [BigInt(arenaId), playerAddress as `0x${string}`] : undefined,
        query: {
            enabled: !!playerAddress,
            refetchInterval: 3000
        },
    })

    return { data, isLoading, refetch }
}

// ============ HELPERS ============

export function createCommitHash(move: 1 | 2): { hash: `0x${string}`, nonce: `0x${string}` } {
    const nonceBytes = crypto.getRandomValues(new Uint8Array(32))
    const nonce = `0x${Array.from(nonceBytes).map(b => b.toString(16).padStart(2, '0')).join('')}` as `0x${string}`
    const hash = keccak256(encodePacked(['uint8', 'bytes32'], [move, nonce]))
    return { hash, nonce }
}
