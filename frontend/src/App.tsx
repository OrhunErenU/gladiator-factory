// frontend/src/App.tsx
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { WagmiProvider } from 'wagmi'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { RainbowKitProvider, darkTheme } from '@rainbow-me/rainbowkit'
import { wagmiConfig } from '@/config/wagmi'
import { Factory } from '@/pages/Factory'
import { ArenaListPage } from '@/pages/ArenaListPage'
import { ArenaPage } from '@/pages/ArenaPage'
import { SpectatePage } from '@/pages/SpectatePage'
import '@rainbow-me/rainbowkit/styles.css'

const queryClient = new QueryClient()

function App() {
    return (
        <WagmiProvider config={wagmiConfig}>
            <QueryClientProvider client={queryClient}>
                <RainbowKitProvider theme={darkTheme({
                    accentColor: '#ff4444',
                    accentColorForeground: 'white',
                    borderRadius: 'small',
                    fontStack: 'system',
                    overlayBlur: 'small'
                })}>
                    <BrowserRouter>
                        <Routes>
                            <Route path="/" element={<Factory />} />
                            <Route path="/arena" element={<ArenaListPage />} />
                            <Route path="/arena/:id" element={<ArenaPage />} />
                            <Route path="/spectate" element={<SpectatePage />} />
                            <Route path="/spectate/:id" element={<SpectatePage />} />
                        </Routes>
                    </BrowserRouter>
                </RainbowKitProvider>
            </QueryClientProvider>
        </WagmiProvider>
    )
}

export default App
