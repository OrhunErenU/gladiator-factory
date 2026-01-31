// frontend/src/utils/commit.ts
import { keccak256, encodePacked } from 'viem'

function randomNonce(): `0x${string}` {
    const bytes = crypto.getRandomValues(new Uint8Array(32))
    return `0x${Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('')}` as `0x${string}`
}

export function generateCommit(arenaId: number, move: 1 | 2): { commitHash: `0x${string}`, nonce: `0x${string}`, move: number } {
    const nonce = randomNonce()
    const commitHash = keccak256(encodePacked(['uint8', 'bytes32'], [move, nonce]))

    localStorage.setItem(`gladiator_${arenaId}_nonce`, nonce)
    localStorage.setItem(`gladiator_${arenaId}_move`, move.toString())

    return { commitHash, nonce, move }
}

export function getStoredCommit(arenaId: number): { nonce: `0x${string}`, move: number } | null {
    const nonce = localStorage.getItem(`gladiator_${arenaId}_nonce`)
    const move = localStorage.getItem(`gladiator_${arenaId}_move`)
    if (!nonce || !move) return null
    return { nonce: nonce as `0x${string}`, move: parseInt(move) }
}
