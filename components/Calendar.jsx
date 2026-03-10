'use client'

import { useState } from 'react'
import { getDaysInMonth, isWeekend, toISODate, hoursColor, leaveTypeLabel } from '@/lib/helpers'
import EditModal from './EditModal'
import { supabase } from '@/lib/supabase'
import toast from 'react-hot-toast'

export default function Calendar({ employees, workHours, year, month, onDataChange }) {
  const [editCell, setEditCell] = useState(null)
  const [selectedEmployee, setSelectedEmployee] = useState('all')

  const daysInMonth = getDaysInMonth(year, month)
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1)

  // Build map: employee_id -> day-of-month -> record
  const hoursMap = {}
  workHours.forEach(wh => {
    if (!hoursMap[wh.employee_id]) hoursMap[wh.employee_id] = {}
    const day = parseInt(wh.date.split('-')[2], 10)
    hoursMap[wh.employee_id][day] = wh
  })

  const visibleEmployees = selectedEmployee === 'all'
    ? employees
    : employees.filter(e => e.id === selectedEmployee)

  // Monthly total per employee (for top bar and footer)
  const monthlyTotals = {}
  employees.forEach(e => {
    monthlyTotals[e.id] = workHours
      .filter(wh => wh.employee_id === e.id)
      .reduce((s, r) => s + (r.hours || 0), 0)
  })

  // Per-day total across visible employees
  const dailyTotals = {}
  days.forEach(d => {
    dailyTotals[d] = visibleEmployees.reduce((s, e) => s + (hoursMap[e.id]?.[d]?.hours || 0), 0)
  })

  // Grand total for the month
  const grandTotal = Object.values(dailyTotals).reduce((s, v) => s + v, 0)

  function openCell(employee, day) {
    const dateStr = toISODate(new Date(year, month, day))
    const record = hoursMap[employee.id]?.[day]
    setEditCell({
      employee,
      date: dateStr,
      currentHours: record?.hours ?? 8,
      currentLeaveType: record?.leave_type ?? '',
      recordId: record?.id ?? null,
    })
  }

  async function handleSave({ hours, leaveType }) {
    if (!editCell) return
    const { employee, date, recordId } = editCell
    try {
      if (recordId) {
        const { error } = await supabase
          .from('work_hours')
          .update({ hours, leave_type: leaveType, date })
          .eq('id', recordId)
        if (error) throw error
      } else {
        const { error } = await supabase
          .from('work_hours')
          .insert({ employee_id: employee.id, date, hours, leave_type: leaveType })
        if (error) throw error
      }
      toast.success('Saved')
      setEditCell(null)
      onDataChange?.()
    } catch (err) {
      toast.error(err.message || 'Save failed')
    }
  }

  const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  // columns: day-label | one per employee | daily-total
  const gridCols = `80px repeat(${visibleEmployees.length}, 1fr) 52px`

  return (
    <div>
      {/* Employee filter */}
      <div className="flex items-center gap-2 mb-4 flex-wrap">
        <button
          onClick={() => setSelectedEmployee('all')}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors
            ${selectedEmployee === 'all' ? 'bg-blue-600/20 border-blue-500/50 text-blue-300' : 'border-slate-700 text-slate-400 hover:text-white'}`}
          style={{ backgroundColor: selectedEmployee === 'all' ? undefined : '#111827' }}
        >
          All employees
        </button>
        {employees.map(e => (
          <button
            key={e.id}
            onClick={() => setSelectedEmployee(e.id)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors
              ${selectedEmployee === e.id ? 'text-white' : 'border-slate-700 text-slate-400 hover:text-white'}`}
            style={{
              backgroundColor: selectedEmployee === e.id ? e.color_hex + '22' : '#111827',
              borderColor: selectedEmployee === e.id ? e.color_hex + '80' : undefined,
            }}
          >
            <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: e.color_hex }} />
            {e.name.split(' ')[0]}
          </button>
        ))}
      </div>

      {/* Monthly totals bar */}
      <div className="grid gap-2 mb-4"
        style={{ gridTemplateColumns: `160px repeat(${visibleEmployees.length}, 1fr) 52px` }}>
        <div className="text-xs font-medium px-2 self-center" style={{ color: '#64748b' }}>Monthly total</div>
        {visibleEmployees.map(e => (
          <div key={e.id} className="rounded-lg px-2 py-1.5 text-center"
            style={{ backgroundColor: e.color_hex + '15', border: `1px solid ${e.color_hex}30` }}>
            <p className="text-xs font-bold" style={{ color: e.color_hex }}>
              {monthlyTotals[e.id]?.toFixed(0) || 0}h
            </p>
            <p className="text-xs truncate" style={{ color: '#64748b' }}>{e.name.split(' ')[0]}</p>
          </div>
        ))}
        {/* Grand total tile */}
        <div className="rounded-lg px-2 py-1.5 text-center"
          style={{ backgroundColor: '#1e293b', border: '1px solid #334155' }}>
          <p className="text-xs font-bold text-white">{grandTotal.toFixed(0)}h</p>
          <p className="text-xs" style={{ color: '#64748b' }}>all</p>
        </div>
      </div>

      {/* Calendar grid */}
      <div className="rounded-xl border overflow-x-auto" style={{ borderColor: '#1e293b' }}>

        {/* Header row */}
        <div className="grid border-b"
          style={{ gridTemplateColumns: gridCols, borderColor: '#1e293b', backgroundColor: '#0d1117' }}>
          <div className="px-3 py-2 text-xs font-medium" style={{ color: '#64748b' }}>Day</div>
          {visibleEmployees.map(e => (
            <div key={e.id} className="px-2 py-2 text-center">
              <div className="flex items-center justify-center gap-1.5">
                <div className="w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
                  style={{ backgroundColor: e.color_hex }}>
                  {e.avatar_initials}
                </div>
                <span className="text-xs font-medium text-white truncate hidden sm:block">{e.name.split(' ')[0]}</span>
              </div>
            </div>
          ))}
          {/* Sigma header for daily total column */}
          <div className="px-1 py-2 text-center text-xs font-semibold" style={{ color: '#475569' }}>Σ</div>
        </div>

        {/* Day rows */}
        {days.map(day => {
          const weekend = isWeekend(year, month, day)
          const dow = new Date(year, month, day).getDay()
          const dayTotal = dailyTotals[day] || 0

          return (
            <div key={day} className="grid border-b last:border-b-0"
              style={{
                gridTemplateColumns: gridCols,
                borderColor: '#1e293b',
                backgroundColor: weekend ? 'rgba(255,255,255,0.015)' : 'transparent',
              }}
            >
              {/* Day label */}
              <div className="px-3 py-1.5 flex items-center gap-2">
                <span className={`text-sm font-semibold ${weekend ? 'text-slate-600' : 'text-slate-300'}`}>{day}</span>
                <span className="text-xs hidden sm:block" style={{ color: '#334155' }}>{dayLabels[dow]}</span>
              </div>

              {/* Employee cells */}
              {visibleEmployees.map(e => {
                const rec = hoursMap[e.id]?.[day]
                const isLeave = !!rec?.leave_type
                const h = rec?.hours ?? 0
                const colors = hoursColor(h, isLeave)

                return (
                  <div key={e.id} className="px-1 py-1 flex items-center justify-center">
                    {weekend ? (
                      <div className="w-full h-7 rounded-md flex items-center justify-center">
                        <span className="text-xs" style={{ color: '#1e293b' }}>—</span>
                      </div>
                    ) : (
                      <button
                        onClick={() => openCell(e, day)}
                        className={`w-full h-7 rounded-md text-xs font-semibold border transition-all hover:scale-105 hover:z-10 ${colors.bg} ${colors.text} ${colors.border}`}
                        title={`${e.name} — ${isLeave ? rec.leave_type : `${h}h`}`}
                      >
                        {isLeave ? leaveTypeLabel(rec.leave_type) : (h > 0 ? `${h}h` : '—')}
                      </button>
                    )}
                  </div>
                )
              })}

              {/* Daily sum column */}
              <div className="px-1 py-1 flex items-center justify-center">
                {weekend ? (
                  <span className="text-xs" style={{ color: '#1e293b' }}>—</span>
                ) : (
                  <span className="text-xs font-bold tabular-nums"
                    style={{ color: dayTotal > 0 ? '#94a3b8' : '#1e293b' }}>
                    {dayTotal > 0 ? `${dayTotal}h` : '—'}
                  </span>
                )}
              </div>
            </div>
          )
        })}

        {/* Footer: monthly total per employee + grand total */}
        <div className="grid border-t"
          style={{ gridTemplateColumns: gridCols, borderColor: '#1e293b', backgroundColor: '#0d1117' }}>
          <div className="px-3 py-2 text-xs font-medium" style={{ color: '#64748b' }}>Month total</div>
          {visibleEmployees.map(e => (
            <div key={e.id} className="px-2 py-2 text-center text-xs font-bold" style={{ color: '#94a3b8' }}>
              {monthlyTotals[e.id]?.toFixed(0) || 0}h
            </div>
          ))}
          <div className="px-1 py-2 text-center text-xs font-bold text-white">
            {grandTotal.toFixed(0)}h
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4 mt-3 flex-wrap">
        {[
          { color: 'bg-emerald-900/60 text-emerald-300', label: '8h (standard)' },
          { color: 'bg-yellow-900/60 text-yellow-300', label: 'Part day' },
          { color: 'bg-blue-900/60 text-blue-300', label: 'Overtime (9h+)' },
          { color: 'bg-red-900/60 text-red-300', label: 'Leave' },
        ].map(({ color, label }) => (
          <div key={label} className="flex items-center gap-1.5">
            <div className={`w-5 h-4 rounded ${color}`} />
            <span className="text-xs" style={{ color: '#64748b' }}>{label}</span>
          </div>
        ))}
      </div>

      <EditModal cell={editCell} onClose={() => setEditCell(null)} onSave={handleSave} />
    </div>
  )
}
