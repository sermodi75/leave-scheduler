'use client'

import { useState, useRef, useEffect } from 'react'

export default function AiChat() {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: "Hi! I'm your WorkCalendar AI assistant. Ask me anything about your team's schedule — who has leave, hours analysis, approval suggestions, and more.",
    },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function sendMessage(e) {
    e.preventDefault()
    const text = input.trim()
    if (!text || loading) return

    const newMessages = [...messages, { role: 'user', content: text }]
    setMessages(newMessages)
    setInput('')
    setLoading(true)

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: newMessages }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'AI request failed')
      setMessages(prev => [...prev, { role: 'assistant', content: data.reply }])
    } catch (err) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: `Sorry, I ran into an error: ${err.message}`,
      }])
    } finally {
      setLoading(false)
      inputRef.current?.focus()
    }
  }

  const suggestedQuestions = [
    'Who has the most leave this month?',
    'Are there any scheduling conflicts this week?',
    'Who worked overtime recently?',
    'Summarize team availability for next week',
  ]

  return (
    <div className="flex flex-col h-full">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {messages.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            {msg.role === 'assistant' && (
              <div className="w-7 h-7 rounded-full flex items-center justify-center mr-2 shrink-0 self-end mb-0.5"
                style={{ background: 'linear-gradient(135deg, #3b82f6, #6366f1)' }}>
                <SparklesIcon size={14} />
              </div>
            )}
            <div
              className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                msg.role === 'user'
                  ? 'rounded-br-sm text-white'
                  : 'rounded-bl-sm text-slate-200'
              }`}
              style={{
                backgroundColor: msg.role === 'user' ? '#3b82f6' : '#111827',
                border: msg.role === 'assistant' ? '1px solid #1e293b' : 'none',
                whiteSpace: 'pre-wrap',
              }}
            >
              {msg.content}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex justify-start">
            <div className="w-7 h-7 rounded-full flex items-center justify-center mr-2 shrink-0 self-end mb-0.5"
              style={{ background: 'linear-gradient(135deg, #3b82f6, #6366f1)' }}>
              <SparklesIcon size={14} />
            </div>
            <div className="rounded-2xl rounded-bl-sm px-4 py-3 flex items-center gap-1"
              style={{ backgroundColor: '#111827', border: '1px solid #1e293b' }}>
              <span className="w-2 h-2 rounded-full bg-slate-500 animate-bounce" style={{ animationDelay: '0ms' }} />
              <span className="w-2 h-2 rounded-full bg-slate-500 animate-bounce" style={{ animationDelay: '150ms' }} />
              <span className="w-2 h-2 rounded-full bg-slate-500 animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Suggestions (show only at start) */}
      {messages.length === 1 && (
        <div className="px-4 pb-3">
          <p className="text-xs mb-2" style={{ color: '#64748b' }}>Try asking:</p>
          <div className="flex flex-wrap gap-2">
            {suggestedQuestions.map(q => (
              <button
                key={q}
                onClick={() => setInput(q)}
                className="px-3 py-1.5 rounded-xl text-xs border text-slate-400 hover:text-white hover:border-slate-500 transition-colors"
                style={{ backgroundColor: '#111827', borderColor: '#1e293b' }}
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input */}
      <form onSubmit={sendMessage} className="px-4 pb-4">
        <div className="flex gap-2 items-end rounded-2xl border p-2"
          style={{ backgroundColor: '#0d1117', borderColor: '#1e293b' }}>
          <textarea
            ref={inputRef}
            rows={1}
            value={input}
            onChange={e => {
              setInput(e.target.value)
              e.target.style.height = 'auto'
              e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px'
            }}
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                sendMessage(e)
              }
            }}
            placeholder="Ask about your team schedule…"
            disabled={loading}
            className="flex-1 bg-transparent text-sm text-white placeholder-slate-600 outline-none resize-none px-2 py-1"
            style={{ minHeight: '36px', maxHeight: '120px' }}
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity"
            style={{ background: 'linear-gradient(135deg, #3b82f6, #6366f1)' }}
          >
            <SendIcon size={16} />
          </button>
        </div>
        <p className="text-xs text-center mt-2" style={{ color: '#334155' }}>
          Press Enter to send · Shift+Enter for new line
        </p>
      </form>
    </div>
  )
}

function SparklesIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
        d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
    </svg>
  )
}

function SendIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
        d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
    </svg>
  )
}
