'use client'

import { useState, useEffect } from 'react'

const HOUR_PRESETS = [0, 4, 6, 8, 10, 12]
const LEAVE_TYPES = ['vacation', 'sick', 'personal']

export default function EditModal({ cell, onClose, onSave }) {
  const [hours, setHours] = useState(8)
  const [leaveType, setLeaveType] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    // When the cell has leave, default hours to 8 so clearing leave gives a sensible starting value
    setHours(cell?.currentLeaveType ? 8 : (cell?.currentHours ?? 8))
    setLeaveType(cell?.currentLeaveType ?? '')
  }, [cell])

  if (!cell) return null

  function toggleLeave(type) {
    if (leaveType === type) {
      // Deselect: remove leave, restore to 8h
      setLeaveType('')
      setHours(8)
    } else {
      setLeaveType(type)
    }
  }

  async function handleSave() {
    setSaving(true)
    await onSave({ hours: leaveType ? 0 : hours, leaveType: leaveType || null })
    setSaving(false)
  }

  const dateLabel = new Date(cell.date + 'T00:00:00').toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric',
  })

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.7)' }}
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-sm rounded-2xl border p-6"
        style={{ backgroundColor: '#0d1117', borderColor: '#1e293b' }}>

        {/* Header */}
        <div className="flex items-start justify-between mb-5">
          <div>
            <div className="flex items-center gap-2 mb-0.5">
              <div className="w-5 h-5 rounded-full text-xs flex items-center justify-center font-bold text-white shrink-0"
                style={{ backgroundColor: cell.employee.color_hex }}>
                {cell.employee.avatar_initials?.[0]}
              </div>
              <span className="font-semibold text-white text-sm">{cell.employee.name}</span>
            </div>
            <p className="text-xs ml-7" style={{ color: '#64748b' }}>{dateLabel}</p>
          </div>
          <button onClick={onClose} className="text-slate-500 hover:text-white p-1 rounded-lg hover:bg-white/5">
            <XIcon />
          </button>
        </div>

        {/* Leave type section */}
        <div className="mb-5">
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs font-medium" style={{ color: '#94a3b8' }}>Mark as leave</p>
            {leaveType && (
              <button
                onClick={() => { setLeaveType(''); setHours(8) }}
                className="flex items-center gap-1 text-xs text-red-400 hover:text-red-300"
              >
                <XIcon size={11} /> Clear leave
              </button>
            )}
          </div>
          <div className="flex gap-2">
            {LEAVE_TYPES.map(type => (
              <button
                key={type}
                onClick={() => toggleLeave(type)}
                title={leaveType === type ? 'Click again to remove leave' : `Mark as ${type}`}
                className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border capitalize transition-colors
                  ${leaveType === type
                    ? 'bg-indigo-600 border-indigo-500 text-white'
                    : 'border-slate-700 text-slate-400 hover:border-slate-500 hover:text-white'
                  }`}
                style={{ backgroundColor: leaveType === type ? undefined : '#111827' }}
              >
                {type}
              </button>
            ))}
          </div>
          {leaveType && (
            <p className="text-xs mt-2" style={{ color: '#64748b' }}>
              Click the active type again — or "Clear leave" — to switch back to hours.
            </p>
          )}
        </div>

        {/* Hours section — only shown when no leave type is selected */}
        {!leaveType && (
          <div className="mb-5">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-medium" style={{ color: '#94a3b8' }}>Hours worked</p>
              <span className="text-sm font-bold text-white">{hours}h</span>
            </div>
            <input
              type="range" min={0} max={12} step={0.5}
              value={hours}
              onChange={e => setHours(parseFloat(e.target.value))}
              className="mb-3"
            />
            <div className="flex gap-1.5">
              {HOUR_PRESETS.map(h => (
                <button
                  key={h}
                  onClick={() => setHours(h)}
                  className={`flex-1 py-1 rounded-lg text-xs font-medium border transition-colors
                    ${hours === h
                      ? 'bg-blue-600 border-blue-500 text-white'
                      : 'border-slate-700 text-slate-400 hover:border-slate-500'
                    }`}
                  style={{ backgroundColor: hours === h ? undefined : '#111827' }}
                >
                  {h}h
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-2 pt-2">
          <button
            onClick={onClose}
            className="flex-1 py-2 rounded-lg text-sm font-medium text-slate-400 hover:text-white border border-slate-700 hover:border-slate-500"
            style={{ backgroundColor: '#111827' }}
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex-1 py-2 rounded-lg text-sm font-semibold text-white disabled:opacity-60"
            style={{ background: 'linear-gradient(135deg, #3b82f6, #6366f1)' }}
          >
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  )
}

function XIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
    </svg>
  )
}
