'use client'

import { useState } from 'react'
import { supabase } from '@/lib/supabase'
import toast from 'react-hot-toast'

export default function ScheduleHoursPanel({ employees, year, month }) {
  const [target, setTarget] = useState('40 hours per person this week')
  const [plan, setPlan] = useState(null)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  async function generatePlan() {
    setLoading(true)
    setPlan(null)
    try {
      const res = await fetch('/api/ai/schedule-hours', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target, year, month }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to generate plan')
      setPlan(data.plan)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function confirmPlan() {
    if (!plan) return
    setSaving(true)
    try {
      const rows = []
      plan.forEach(empPlan => {
        const emp = employees.find(e => e.id === empPlan.employee_id || e.name === empPlan.employee_name)
        if (!emp) return
        empPlan.days.forEach(({ date, hours }) => {
          rows.push({ employee_id: emp.id, date, hours, leave_type: null })
        })
      })
      const { error } = await supabase.from('work_hours').upsert(rows, {
        onConflict: 'employee_id,date',
        ignoreDuplicates: false,
      })
      if (error) throw error
      toast.success('Schedule saved!')
      setPlan(null)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="rounded-2xl border p-5" style={{ backgroundColor: '#0d1117', borderColor: '#1e293b' }}>
      <div className="flex items-center gap-2 mb-4">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center"
          style={{ background: 'linear-gradient(135deg, #f59e0b, #ef4444)' }}>
          <ClockIcon size={16} />
        </div>
        <div>
          <h3 className="text-sm font-semibold text-white">Auto-Schedule Hours</h3>
          <p className="text-xs" style={{ color: '#64748b' }}>AI distributes hours across the team</p>
        </div>
      </div>

      <div className="flex gap-2 mb-4">
        <input
          type="text"
          value={target}
          onChange={e => setTarget(e.target.value)}
          placeholder="e.g. 40 hours per person this week"
          className="flex-1 px-3 py-2 rounded-lg text-sm text-white placeholder-slate-600 outline-none"
          style={{ backgroundColor: '#111827', border: '1px solid #1e293b' }}
        />
        <button
          onClick={generatePlan}
          disabled={loading || !target.trim()}
          className="px-4 py-2 rounded-lg text-sm font-semibold text-white disabled:opacity-50 shrink-0"
          style={{ background: 'linear-gradient(135deg, #f59e0b, #ef4444)' }}
        >
          {loading ? (
            <span className="flex items-center gap-1.5">
              <Spinner size={14} />
              Generating…
            </span>
          ) : 'Generate'}
        </button>
      </div>

      {plan && (
        <div>
          <div className="space-y-3 mb-4 max-h-64 overflow-y-auto">
            {plan.map((empPlan, i) => {
              const emp = employees.find(e => e.id === empPlan.employee_id || e.name === empPlan.employee_name)
              return (
                <div key={i} className="rounded-xl border p-3" style={{ backgroundColor: '#111827', borderColor: '#1e293b' }}>
                  <div className="flex items-center gap-2 mb-2">
                    {emp && (
                      <div className="w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold text-white"
                        style={{ backgroundColor: emp.color_hex }}>
                        {emp.avatar_initials}
                      </div>
                    )}
                    <span className="text-sm font-semibold text-white">{empPlan.employee_name}</span>
                    <span className="text-xs ml-auto" style={{ color: '#64748b' }}>
                      {empPlan.days.reduce((s, d) => s + d.hours, 0)}h total
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {empPlan.days.map(({ date, hours }) => (
                      <span key={date} className="px-2 py-0.5 rounded-md text-xs"
                        style={{ backgroundColor: '#1e293b', color: '#94a3b8' }}>
                        {date.split('-').slice(1).join('/')}: {hours}h
                      </span>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => setPlan(null)}
              className="flex-1 py-2 rounded-xl text-sm border text-slate-400 hover:text-white"
              style={{ backgroundColor: 'transparent', borderColor: '#1e293b' }}
            >
              Discard
            </button>
            <button
              onClick={confirmPlan}
              disabled={saving}
              className="flex-1 py-2 rounded-xl text-sm font-semibold text-white disabled:opacity-50"
              style={{ background: 'linear-gradient(135deg, #10b981, #059669)' }}
            >
              {saving ? 'Saving…' : 'Confirm & Save'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function ClockIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} fill="none" stroke="white" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  )
}

function Spinner({ size = 16 }) {
  return (
    <svg className="animate-spin" width={size} height={size} fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  )
}
