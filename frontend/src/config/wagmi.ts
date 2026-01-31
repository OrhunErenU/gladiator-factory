// frontend/src/config/wagmi.ts
import { getDefaultConfig } from '@rainbow-me/rainbowkit'
import { http } from 'wagmi'
import { defineChain } from 'viem'

export const monadTestnet = defineChain({
    id: 10143,
    name: 'Monad Testnet',
    nativeCurrency: {
        name: 'MON',
        symbol: 'MON',
        decimals: 18,
    },
    rpcUrls: {
        default: {
            http: ['https://testnet-rpc.monad.xyz'],
        },
    },
    blockExplorers: {
        default: {
            name: 'Monad Explorer',
            url: 'https://testnet.monadexplorer.com',
        },
    },
})

export const wagmiConfig = getDefaultConfig({
    appName: 'Gladiator Factory',
    projectId: 'gladiator-factory-demo',
    chains: [monadTestnet],
    transports: {
        [monadTestnet.id]: http(),
    },
})
