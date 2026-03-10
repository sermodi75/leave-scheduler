'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { formatDate, leaveTypeColor, statusColor } from '@/lib/helpers'
import ConflictBadge from './ConflictBadge'
import toast from 'react-hot-toast'

export default function RequestCard({ request, employees, onUpdate }) {
  const employee = employees.find(e => e.id === request.employee_id)
  const [analysis, setAnalysis] = useState(null)
  const [analysisLoading, setAnalysisLoading] = useState(false)
  const [actionLoading, setActionLoading] = useState(false)

  useEffect(() => {
    if (request.status === 'pending') analyzeConflict()
  }, [request.id])

  async function analyzeConflict() {
    setAnalysisLoading(true)
    try {
      const res = await fetch('/api/ai/analyze-leave', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requestId: request.id }),
      })
      const data = await res.json()
      if (data.analysis) setAnalysis(data.analysis)
    } catch {
      // silently fail — badge just won't show
    } finally {
      setAnalysisLoading(false)
    }
  }

  async function handleAction(newStatus) {
    setActionLoading(true)
    try {
      const { error } = await supabase
        .from('leave_requests')
        .update({ status: newStatus })
        .eq('id', request.id)
      if (error) throw error

      // If approving, write leave to work_hours
      if (newStatus === 'approved') {
        await writeLeaveToWorkHours()
      }

      toast.success(`Request ${newStatus}`)
      onUpdate?.()
    } catch (err) {
      toast.error(err.message || 'Action failed')
    } finally {
      setActionLoading(false)
    }
  }

  async function writeLeaveToWorkHours() {
    const start = new Date(request.start_date + 'T00:00:00')
    const end = new Date(request.end_date + 'T00:00:00')
    const rows = []
    const cur = new Date(start)
    while (cur <= end) {
      const dow = cur.getDay()
      if (dow !== 0 && dow !== 6) {
        const dateStr = cur.toISOString().split('T')[0]
        rows.push({
          employee_id: request.employee_id,
          date: dateStr,
          hours: 0,
          leave_type: request.type,
        })
      }
      cur.setDate(cur.getDate() + 1)
    }
    if (rows.length > 0) {
      await supabase.from('work_hours').upsert(rows, {
        onConflict: 'employee_id,date',
        ignoreDuplicates: false,
      })
    }
  }

  const isPending = request.status === 'pending'

  return (
    <div className="rounded-2xl border p-5" style={{ backgroundColor: '#0d1117', borderColor: '#1e293b' }}>
      {/* Header */}
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold text-white shrink-0"
            style={{ backgroundColor: employee?.color_hex || '#6366f1' }}>
            {employee?.avatar_initials || '??'}
          </div>
          <div>
            <p className="font-semibold text-white text-sm">{employee?.name || 'Unknown'}</p>
            <p className="text-xs" style={{ color: '#64748b' }}>{employee?.department}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap justify-end">
          <span className={`px-2 py-0.5 rounded-full text-xs font-medium border capitalize ${leaveTypeColor(request.type)}`}>
            {request.type}
          </span>
          <span className={`px-2 py-0.5 rounded-full text-xs font-medium capitalize ${statusColor(request.status)}`}>
            {request.status}
          </span>
        </div>
      </div>

      {/* Dates */}
      <div className="flex items-center gap-2 mb-3">
        <div className="flex-1 rounded-lg px-3 py-2 text-center"
          style={{ backgroundColor: '#111827', border: '1px solid #1e293b' }}>
          <p className="text-xs mb-0.5" style={{ color: '#64748b' }}>From</p>
          <p className="text-sm font-semibold text-white">{formatDate(request.start_date)}</p>
        </div>
        <svg width={16} height={16} className="shrink-0 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
        </svg>
        <div className="flex-1 rounded-lg px-3 py-2 text-center"
          style={{ backgroundColor: '#111827', border: '1px solid #1e293b' }}>
          <p className="text-xs mb-0.5" style={{ color: '#64748b' }}>To</p>
          <p className="text-sm font-semibold text-white">{formatDate(request.end_date)}</p>
        </div>
      </div>

      {/* Note */}
      {request.note && (
        <div className="rounded-lg px-3 py-2 mb-4" style={{ backgroundColor: '#111827', border: '1px solid #1e293b' }}>
          <p className="text-xs text-slate-400">"{request.note}"</p>
        </div>
      )}

      {/* AI Conflict Badge */}
      <div className="mb-4">
        <ConflictBadge analysis={analysis} loading={analysisLoading} />
      </div>

      {/* Actions */}
      {isPending && (
        <div className="flex gap-2">
          <button
            onClick={() => handleAction('rejected')}
            disabled={actionLoading}
            className="flex-1 py-2 rounded-xl text-sm font-medium border border-red-900/50 text-red-400 hover:bg-red-900/20 disabled:opacity-50"
            style={{ backgroundColor: 'transparent' }}
          >
            Reject
          </button>
          <button
            onClick={() => handleAction('approved')}
            disabled={actionLoading}
            className="flex-1 py-2 rounded-xl text-sm font-semibold text-white disabled:opacity-50"
            style={{ background: 'linear-gradient(135deg, #10b981, #059669)' }}
          >
            {actionLoading ? 'Saving…' : 'Approve'}
          </button>
        </div>
      )}
    </div>
  )
}
