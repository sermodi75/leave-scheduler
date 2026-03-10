'use client'

import { useState } from 'react'
import { formatDate } from '@/lib/helpers'

export default function SuggestionsPanel({ employees }) {
  const [selectedEmployee, setSelectedEmployee] = useState('')
  const [duration, setDuration] = useState(5)
  const [suggestions, setSuggestions] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function fetchSuggestions() {
    if (!selectedEmployee) return
    setLoading(true)
    setError('')
    setSuggestions([])
    try {
      const res = await fetch('/api/ai/suggest-dates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ employeeId: selectedEmployee, duration }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to get suggestions')
      setSuggestions(data.suggestions || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="rounded-2xl border p-5" style={{ backgroundColor: '#0d1117', borderColor: '#1e293b' }}>
      <div className="flex items-center gap-2 mb-4">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center"
          style={{ background: 'linear-gradient(135deg, #8b5cf6, #6366f1)' }}>
          <LightbulbIcon size={16} />
        </div>
        <div>
          <h3 className="text-sm font-semibold text-white">Smart Leave Suggestions</h3>
          <p className="text-xs" style={{ color: '#64748b' }}>AI picks optimal dates</p>
        </div>
      </div>

      <div className="flex gap-3 mb-4 flex-wrap">
        <select
          value={selectedEmployee}
          onChange={e => setSelectedEmployee(e.target.value)}
          className="flex-1 min-w-32 px-3 py-2 rounded-lg text-sm text-white outline-none"
          style={{ backgroundColor: '#111827', border: '1px solid #1e293b', color: selectedEmployee ? '#fff' : '#64748b' }}
        >
          <option value="" disabled>Select employee…</option>
          {employees.map(e => (
            <option key={e.id} value={e.id}>{e.name}</option>
          ))}
        </select>

        <div className="flex items-center gap-2 rounded-lg px-3 py-2"
          style={{ backgroundColor: '#111827', border: '1px solid #1e293b' }}>
          <span className="text-xs" style={{ color: '#64748b' }}>Days:</span>
          <input
            type="number"
            min={1} max={20}
            value={duration}
            onChange={e => setDuration(parseInt(e.target.value) || 1)}
            className="w-12 bg-transparent text-sm text-white text-center outline-none"
          />
        </div>

        <button
          onClick={fetchSuggestions}
          disabled={!selectedEmployee || loading}
          className="px-4 py-2 rounded-lg text-sm font-semibold text-white disabled:opacity-50"
          style={{ background: 'linear-gradient(135deg, #8b5cf6, #6366f1)' }}
        >
          {loading ? (
            <span className="flex items-center gap-1.5">
              <Spinner size={14} />
              Finding…
            </span>
          ) : 'Suggest dates'}
        </button>
      </div>

      {error && (
        <p className="text-xs text-red-400 mb-3">{error}</p>
      )}

      {suggestions.length > 0 && (
        <div className="space-y-2">
          {suggestions.map((s, i) => (
            <div key={i} className="rounded-xl border p-3"
              style={{ backgroundColor: '#111827', borderColor: '#1e293b' }}>
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold text-white"
                    style={{ background: 'linear-gradient(135deg, #8b5cf6, #6366f1)' }}>{i + 1}</span>
                  <span className="text-sm font-medium text-white">
                    {formatDate(s.start_date)} → {formatDate(s.end_date)}
                  </span>
                </div>
                <span className="text-xs px-2 py-0.5 rounded-full bg-purple-900/40 text-purple-300 border border-purple-700/40">
                  {duration} days
                </span>
              </div>
              <p className="text-xs text-slate-400 ml-7 leading-relaxed">{s.reason}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function LightbulbIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} fill="none" stroke="white" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
        d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
    </svg>
  )
}

function Spinner({ size = 16 }) {
  return (
    <svg className="animate-spin" width={size} height={size} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  )
}
