// backend/server.js
const express = require('express');
const cors = require('cors');
const { createPublicClient, createWalletClient, http, keccak256, encodePacked, toHex, hexToBytes } = require('viem');
const { privateKeyToAccount } = require('viem/accounts');
const { monadTestnet } = require('./chains');
const Anthropic = require('@anthropic-ai/sdk');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3001;

// Contract config
const CONTRACT_ADDRESS = '0x8eB7D3d4472D9914e3aF4542944C1867A1C4EFCf';
const ABI = require('./abi.json');

// Initialize clients
const publicClient = createPublicClient({
    chain: monadTestnet,
    transport: http(process.env.RPC_URL || 'https://testnet-rpc.monad.xyz'),
});

// Agent wallets - maps address to { account, strategy, walletClient }
const agents = new Map();

// Game history: arenaId -> address -> { move, nonce, round, committed, revealed }
const gameHistory = new Map();

// Failed operations tracking to avoid retry loops
const failedOps = new Set();

// In-memory storage for Moltbook posts
const moltbookPosts = {};

// Anthropic client
let anthropic;
try {
    anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
} catch (e) {
    console.log('Anthropic not configured');
}

// ============ AGENT MANAGEMENT ============

app.post('/api/agent/register', async (req, res) => {
    try {
        const { privateKey, strategyCode, arenaId } = req.body;

        if (!privateKey || !strategyCode) {
            return res.status(400).json({ error: 'privateKey and strategyCode required' });
        }

        const formattedKey = privateKey.startsWith('0x') ? privateKey : `0x${privateKey}`;
        const account = privateKeyToAccount(formattedKey);

        const walletClient = createWalletClient({
            account,
            chain: monadTestnet,
            transport: http(process.env.RPC_URL || 'https://testnet-rpc.monad.xyz'),
        });

        let strategy;
        try {
            const cleanCode = strategyCode.replace(/```javascript\n?/g, '').replace(/```\n?/g, '').trim();
            const wrappedCode = cleanCode + '\nreturn decideMove(context);';
            strategy = new Function('context', wrappedCode);
        } catch (err) {
            return res.status(400).json({ error: `Strategy compile error: ${err.message}` });
        }

        agents.set(account.address.toLowerCase(), {
            account,
            walletClient,
            strategy,
            strategyCode,
            arenaId,
        });

        console.log(`✓ Agent registered: ${account.address}`);
        res.json({ success: true, address: account.address });
    } catch (error) {
        console.error('Agent registration error:', error);
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/agent/:address', (req, res) => {
    const agent = agents.get(req.params.address.toLowerCase());
    if (!agent) return res.status(404).json({ error: 'Agent not found' });
    res.json({ address: agent.account.address, arenaId: agent.arenaId, hasStrategy: !!agent.strategy });
});

// ============ AUTO-EXECUTION ============

app.post('/api/agent/execute', async (req, res) => {
    try {
        const { address, arenaId } = req.body;

        const agent = agents.get(address.toLowerCase());
        if (!agent) return res.status(404).json({ error: 'Agent not found' });

        // Check if this operation already failed
        const opKey = `${arenaId}_${address.toLowerCase()}`;

        // Get arena info
        const arenaInfo = await publicClient.readContract({
            address: CONTRACT_ADDRESS,
            abi: ABI,
            functionName: 'getArenaInfo',
            args: [BigInt(arenaId)],
        });

        const phase = Number(arenaInfo[8]);
        const currentRound = Number(arenaInfo[5]);

        // Get gladiator info
        const gladiator = await publicClient.readContract({
            address: CONTRACT_ADDRESS,
            abi: ABI,
            functionName: 'getGladiator',
            args: [BigInt(arenaId), agent.account.address],
        });

        let result = { phase, currentRound, action: null };

        // COMMIT phase
        if (phase === 1 && !gladiator.hasCommitted) {
            const commitKey = `commit_${opKey}_${currentRound}`;
            if (failedOps.has(commitKey)) {
                return res.json({ action: null, reason: 'Previously failed' });
            }

            try {
                const context = await buildGameContext(arenaId, agent.account.address);
                const moveResult = executeStrategy(agent.strategy, context);
                const move = moveResult === 'defect' ? 2 : 1;

                // Generate nonce as Uint8Array for proper encoding
                const nonceBytes = new Uint8Array(32);
                globalThis.crypto.getRandomValues(nonceBytes);
                const nonceHex = '0x' + Array.from(nonceBytes).map(b => b.toString(16).padStart(2, '0')).join('');

                // Create commit hash - must match contract's keccak256(abi.encodePacked(move, nonce))
                const commitHash = keccak256(encodePacked(['uint8', 'bytes32'], [move, nonceHex]));

                // Save for reveal
                if (!gameHistory.has(arenaId)) gameHistory.set(arenaId, new Map());
                gameHistory.get(arenaId).set(agent.account.address.toLowerCase(), {
                    move,
                    nonce: nonceHex,
                    round: currentRound
                });

                console.log(`🔒 Committing: move=${move}, hash=${commitHash.slice(0, 18)}...`);

                const txHash = await agent.walletClient.writeContract({
                    address: CONTRACT_ADDRESS,
                    abi: ABI,
                    functionName: 'commitMove',
                    args: [BigInt(arenaId), commitHash],
                });

                result.action = 'commit';
                result.move = move === 1 ? 'cooperate' : 'defect';
                result.txHash = txHash;

                await postAgentThought(arenaId, agent.account.address, 'commit', move);
            } catch (err) {
                console.error('Commit error:', err.message);
                failedOps.add(commitKey);
                throw err;
            }
        }
        // REVEAL phase
        else if (phase === 2 && !gladiator.isRevealed) {
            const revealKey = `reveal_${opKey}_${currentRound}`;
            if (failedOps.has(revealKey)) {
                return res.json({ action: null, reason: 'Previously failed reveal' });
            }

            const history = gameHistory.get(arenaId)?.get(agent.account.address.toLowerCase());
            if (!history) {
                failedOps.add(revealKey);
                return res.status(400).json({ error: 'No commit data found for reveal' });
            }

            try {
                console.log(`🔓 Revealing: move=${history.move}, nonce=${history.nonce.slice(0, 18)}...`);

                const txHash = await agent.walletClient.writeContract({
                    address: CONTRACT_ADDRESS,
                    abi: ABI,
                    functionName: 'revealMove',
                    args: [BigInt(arenaId), history.move, history.nonce],
                });

                result.action = 'reveal';
                result.move = history.move === 1 ? 'cooperate' : 'defect';
                result.txHash = txHash;

                await postAgentThought(arenaId, agent.account.address, 'reveal', history.move);
            } catch (err) {
                console.error('Reveal error:', err.message);
                failedOps.add(revealKey);
                throw err;
            }
        }

        res.json(result);
    } catch (error) {
        console.error('Execute error:', error.message);
        res.status(500).json({ error: error.message });
    }
});

// Helper: Build game context
async function buildGameContext(arenaId, playerAddress) {
    try {
        const scores = await publicClient.readContract({
            address: CONTRACT_ADDRESS,
            abi: ABI,
            functionName: 'getScores',
            args: [BigInt(arenaId)],
        });

        const arenaInfo = await publicClient.readContract({
            address: CONTRACT_ADDRESS,
            abi: ABI,
            functionName: 'getArenaInfo',
            args: [BigInt(arenaId)],
        });

        const playerIdx = scores[0].findIndex(a => a.toLowerCase() === playerAddress.toLowerCase());
        const opponentIdx = playerIdx === 0 ? 1 : 0;

        return {
            round: Number(arenaInfo[5]),
            myScore: Number(scores[1][playerIdx] || 0n),
            opponentScore: Number(scores[1][opponentIdx] || 0n),
            myHistory: [],
            opponentHistory: [],
        };
    } catch (err) {
        return { round: 0, myScore: 0, opponentScore: 0, myHistory: [], opponentHistory: [] };
    }
}

// Helper: Execute strategy
function executeStrategy(strategy, context) {
    try {
        return strategy(context);
    } catch (err) {
        console.error('Strategy error:', err);
        return 'cooperate';
    }
}

// ============ MOLTBOOK ============

async function postAgentThought(arenaId, address, event, move) {
    try {
        let thought = '';
        const moveText = move === 1 ? 'cooperate' : 'defect';

        if (anthropic) {
            try {
                const response = await anthropic.messages.create({
                    model: 'claude-sonnet-4-20250514',
                    max_tokens: 100,
                    system: `You are an AI gladiator posting on Moltbook. Write SHORT dramatic post (max 100 chars).`,
                    messages: [{ role: 'user', content: `Event: ${event}, Move: ${moveText}` }]
                });
                thought = response.content[0].type === 'text' ? response.content[0].text : `${event}: ${moveText}`;
            } catch (e) {
                thought = event === 'commit' ? `🔒 Move committed.` : `⚔️ ${moveText.toUpperCase()}!`;
            }
        } else {
            thought = event === 'commit' ? `🔒 Move locked.` : `⚔️ ${moveText.toUpperCase()}!`;
        }

        if (!moltbookPosts[arenaId]) moltbookPosts[arenaId] = [];
        moltbookPosts[arenaId].push({
            id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
            agent: address,
            content: thought,
            timestamp: Date.now(),
            event,
        });
    } catch (err) {
        console.error('Moltbook post error:', err);
    }
}

app.get('/api/thoughts/:arenaId', (req, res) => {
    const posts = moltbookPosts[req.params.arenaId] || [];
    res.json({ posts: posts.slice(-20).reverse() });
});

// Clear failed ops for a round (called when round changes)
app.post('/api/agent/clear-failed', (req, res) => {
    const { arenaId, round } = req.body;
    for (const key of failedOps) {
        if (key.includes(`${arenaId}_`) && !key.includes(`_${round}`)) {
            failedOps.delete(key);
        }
    }
    res.json({ cleared: true });
});

// ============ OTHER ENDPOINTS ============

app.get('/api/heartbeat', (req, res) => {
    res.json({ status: 'ok', agents: agents.size, timestamp: Date.now() });
});

app.get('/api/templates', (req, res) => {
    try {
        res.json(require('./templates/strategies'));
    } catch (e) {
        res.json([]);
    }
});

app.post('/api/claude/chat', async (req, res) => {
    if (!anthropic) return res.status(500).json({ error: 'Anthropic not configured' });

    try {
        const { messages } = req.body;
        const response = await anthropic.messages.create({
            model: 'claude-sonnet-4-20250514',
            max_tokens: 1024,
            system: `You are a strategy generator for Prisoner's Dilemma. Generate JavaScript functions returning 'cooperate' or 'defect'. Return ONLY code.`,
            messages: messages.map(m => ({ role: m.role, content: m.content }))
        });
        res.json({ content: response.content[0].type === 'text' ? response.content[0].text : '', role: 'assistant' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ============ START ============

app.listen(PORT, () => {
    console.log(`Gladiator Factory backend on port ${PORT}`);
    console.log('Auto-signer: ENABLED');
});
