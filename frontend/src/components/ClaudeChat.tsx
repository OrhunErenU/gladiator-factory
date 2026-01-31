// frontend/src/components/ClaudeChat.tsx
import { useState, useRef, useEffect } from 'react'
import { useClaudeChat, useTemplates } from '@/hooks/useClaude'

interface Props {
    onCodeGenerated: (code: string) => void
}

const PRESET_BUTTONS = [
    { name: 'Always Defect', emoji: '⚔️', prompt: 'Create a strategy that always defects no matter what' },
    { name: 'Tit-for-Tat', emoji: '🔄', prompt: 'Create a tit-for-tat strategy: cooperate first, then copy opponent' },
    { name: 'Always Cooperate', emoji: '🤝', prompt: 'Create a strategy that always cooperates' },
    { name: 'Grudger', emoji: '💀', prompt: 'Create a grudger strategy: cooperate until opponent defects once, then always defect' },
    { name: 'Random', emoji: '🎲', prompt: 'Create a random strategy that picks cooperate or defect with 50% chance each' },
]

export function ClaudeChat({ onCodeGenerated }: Props) {
    const { messages, sendMessage, isLoading, addSystemMessage } = useClaudeChat()
    const { templates, fetchTemplates } = useTemplates()
    const [input, setInput] = useState('')
    const messagesEndRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        fetchTemplates()
    }, [fetchTemplates])

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }, [messages])

    const handleSend = async () => {
        if (!input.trim() || isLoading) return
        const prompt = input.trim()
        setInput('')
        await sendMessage(prompt)
    }

    const handlePreset = async (preset: typeof PRESET_BUTTONS[0]) => {
        const template = templates.find(t =>
            t.name.toLowerCase().includes(preset.name.toLowerCase().split(' ')[1] || preset.name.toLowerCase())
        )
        if (template) {
            addSystemMessage(`[LOADED] ${preset.name}`)
            onCodeGenerated(template.code)
        } else {
            const code = await sendMessage(preset.prompt)
            if (code) onCodeGenerated(code)
        }
    }

    const handleUseCode = (code: string) => {
        if (!code.startsWith('Error:')) {
            onCodeGenerated(code)
        }
    }

    return (
        <div className="flex flex-col h-full bg-[#12121a] border border-[#1e1e2e] rounded-lg overflow-hidden">
            {/* Header */}
            <div className="p-3 border-b border-[#1e1e2e]">
                <h2 className="font-mono text-sm text-[#ff4444] uppercase tracking-wider">
                    AI STRATEGY GENERATOR
                </h2>
            </div>

            {/* Preset Buttons */}
            <div className="p-3 border-b border-[#1e1e2e] flex flex-wrap gap-2">
                {PRESET_BUTTONS.map(preset => (
                    <button
                        key={preset.name}
                        onClick={() => handlePreset(preset)}
                        disabled={isLoading}
                        className="px-3 py-1.5 bg-[#0a0a0f] border border-[#1e1e2e] hover:border-[#666680] rounded font-mono text-xs text-[#666680] hover:text-[#e0e0e0] transition-colors disabled:opacity-50"
                    >
                        <span className="mr-1">{preset.emoji}</span>
                        {preset.name}
                    </button>
                ))}
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {messages.length === 0 && (
                    <div className="text-center text-[#666680] py-8 font-mono text-sm">
                        <p>DESCRIBE YOUR STRATEGY</p>
                        <p className="text-xs mt-1">OR SELECT A PRESET ABOVE</p>
                    </div>
                )}
                {messages.map((msg, i) => (
                    <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[90%] rounded px-3 py-2 ${msg.role === 'user'
                                ? 'bg-[#0a0a0f] border border-[#1e1e2e] text-[#e0e0e0]'
                                : 'bg-[#0a0a0f] border-l-2 border-[#00ff88] text-[#00ff88]'
                            }`}>
                            {msg.role === 'assistant' && msg.content.includes('function') ? (
                                <div>
                                    <pre className="font-mono text-xs overflow-x-auto whitespace-pre-wrap text-[#00ff88]">
                                        {msg.content}
                                    </pre>
                                    <button
                                        onClick={() => handleUseCode(msg.content)}
                                        className="mt-2 text-xs bg-[#00ff88] text-black font-mono font-bold px-3 py-1 rounded hover:bg-[#00dd77]"
                                    >
                                        USE THIS STRATEGY →
                                    </button>
                                </div>
                            ) : (
                                <p className="font-mono text-sm whitespace-pre-wrap">{msg.content}</p>
                            )}
                        </div>
                    </div>
                ))}
                {isLoading && (
                    <div className="flex justify-start">
                        <div className="bg-[#0a0a0f] border-l-2 border-[#ffaa00] rounded px-3 py-2">
                            <span className="font-mono text-xs text-[#ffaa00] animate-pulse">
                                GENERATING...
                            </span>
                        </div>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="p-3 border-t border-[#1e1e2e]">
                <div className="flex gap-2">
                    <input
                        type="text"
                        value={input}
                        onChange={e => setInput(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && handleSend()}
                        placeholder="Describe your strategy..."
                        className="flex-1 bg-[#0a0a0f] border border-[#1e1e2e] rounded px-3 py-2 font-mono text-sm text-[#e0e0e0] placeholder-[#666680] focus:outline-none focus:border-[#ff4444]"
                        disabled={isLoading}
                    />
                    <button
                        onClick={handleSend}
                        disabled={isLoading || !input.trim()}
                        className="bg-[#ff4444] text-white font-mono font-bold text-sm px-4 py-2 rounded hover:bg-[#ff5555] disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        SEND
                    </button>
                </div>
            </div>
        </div>
    )
}
