import React, { useState } from 'react'
import { MessageSquare, Send, Sparkles } from 'lucide-react'
import { api } from '../api/client'

const PROMPTS = [
  'When is the safest time to leave?',
  'Which stop is riskiest?',
  'Do I need a warm break or winter gear?',
  'Summarize my fog exposure reduction',
]

export default function AssistantPage() {
  const [question, setQuestion] = useState('')
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: 'Ask me about your active route plan, safest departure hour, or highest-risk stop.',
      evidence: [],
    },
  ])
  const [loading, setLoading] = useState(false)

  const ask = async (qText) => {
    const q = (qText || question).trim()
    if (!q) return
    setMessages((prev) => [...prev, { role: 'user', text: q }])
    setQuestion('')
    setLoading(true)
    try {
      const saved = localStorage.getItem('kohra_last_plan')
      const planContext = saved ? JSON.parse(saved) : null
      const res = await api.askAssistant({ question: q, planContext })
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: res.answer,
          evidence: res.evidence || [],
          source: res.source,
        },
      ])
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: `Error: ${err.message}`, evidence: [] },
      ])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <span className="text-xs uppercase tracking-widest text-[var(--muted)] font-semibold">
          Strands Plan Q&amp;A
        </span>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--text)]">
          Ask Kohra Assistant
        </h1>
      </div>

      <div className="flex flex-wrap gap-2">
        {PROMPTS.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => ask(p)}
            className="px-3 py-1.5 rounded-full bg-[var(--surface)] hover:bg-[var(--surface-2)] border border-[var(--border)] text-xs font-semibold text-[var(--text)] flex items-center gap-1.5"
          >
            <Sparkles className="w-3 h-3 text-[var(--accent)]" /> {p}
          </button>
        ))}
      </div>

      <div className="glass-card p-4 space-y-4 min-h-[360px] flex flex-col justify-between">
        <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`rounded-2xl p-3.5 text-sm space-y-2 border ${
                m.role === 'user'
                  ? 'bg-[var(--primary)] text-[var(--on-primary)] border-transparent ml-8'
                  : 'bg-[var(--surface-2)] border-[var(--border)] mr-8 text-[var(--text)]'
              }`}
            >
              <div className="flex items-center gap-2 text-xs font-semibold opacity-80">
                <MessageSquare className="w-3.5 h-3.5" />
                {m.role === 'user' ? 'You' : `Kohra (${m.source || 'assistant'})`}
              </div>
              <p className="leading-relaxed">{m.text}</p>
              {m.evidence?.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {m.evidence.map((ev, i) => (
                    <span
                      key={i}
                      className="px-2 py-0.5 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-[11px] text-[var(--muted)]"
                    >
                      {ev.label}: <strong className="text-[var(--text)]">{ev.value}</strong>
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            ask()
          }}
          className="flex gap-2 pt-2 border-t border-[var(--border)]"
        >
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask about visibility, safest time, or riskiest stop..."
            className="flex-1 kr-input rounded-xl px-3.5 py-2.5 text-sm"
          />
          <button
            type="submit"
            disabled={loading}
            className="aurora-btn px-4 py-2.5 rounded-xl font-bold text-sm flex items-center gap-1.5"
          >
            <Send className="w-4 h-4" /> Ask
          </button>
        </form>
      </div>
    </div>
  )
}
