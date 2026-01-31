// frontend/src/hooks/useClaude.ts
import { useState, useCallback } from 'react'

const API_URL = 'http://localhost:3001'

interface Message {
    role: 'user' | 'assistant'
    content: string
}

export function useClaudeChat() {
    const [messages, setMessages] = useState<Message[]>([])
    const [isLoading, setIsLoading] = useState(false)

    const sendMessage = useCallback(async (prompt: string) => {
        setMessages(prev => [...prev, { role: 'user', content: prompt }])
        setIsLoading(true)

        try {
            const res = await fetch(`${API_URL}/api/claude`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ prompt })
            })
            const data = await res.json()

            if (data.error) {
                setMessages(prev => [...prev, { role: 'assistant', content: `Error: ${data.error}` }])
            } else {
                setMessages(prev => [...prev, { role: 'assistant', content: data.code }])
            }
            return data.code
        } catch (err) {
            const errorMsg = err instanceof Error ? err.message : 'Unknown error'
            setMessages(prev => [...prev, { role: 'assistant', content: `Error: ${errorMsg}` }])
            return null
        } finally {
            setIsLoading(false)
        }
    }, [])

    const addSystemMessage = useCallback((content: string) => {
        setMessages(prev => [...prev, { role: 'assistant', content }])
    }, [])

    return { messages, sendMessage, isLoading, addSystemMessage }
}

interface Template {
    name: string
    emoji: string
    code: string
    description: string
}

export function useTemplates() {
    const [templates, setTemplates] = useState<Template[]>([])
    const [isLoading, setIsLoading] = useState(true)

    const fetchTemplates = useCallback(async () => {
        try {
            const res = await fetch(`${API_URL}/api/templates`)
            const data = await res.json()
            setTemplates(data)
        } catch (err) {
            console.error('Failed to fetch templates:', err)
        } finally {
            setIsLoading(false)
        }
    }, [])

    return { templates, isLoading, fetchTemplates }
}
