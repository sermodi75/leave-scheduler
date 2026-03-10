'use client'

import { useState, useEffect, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import { monthName, toISODate } from '@/lib/helpers'
import Navbar from '@/components/Navbar'
import Calendar from '@/components/Calendar'

export default function DashboardClient({ user, currentEmployee }) {
  const now = new Date()
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth())
  const [employees, setEmployees] = useState([])
  const [workHours, setWorkHours] = useState([])
  const [loading, setLoading] = useState(true)

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const [{ data: emps }, { data: wh }] = await Promise.all([
        supabase.from('employees').select('*').order('name'),
        supabase
          .from('work_hours')
          .select('*')
          .gte('date', toISODate(new Date(year, month, 1)))
          .lte('date', toISODate(new Date(year, month + 1, 0))),
      ])
      setEmployees(emps || [])
      setWorkHours(wh || [])
    } finally {
      setLoading(false)
    }
  }, [year, month])

  useEffect(() => { fetchData() }, [fetchData])

  function prevMonth() {
    if (month === 0) { setYear(y => y - 1); setMonth(11) }
    else setMonth(m => m - 1)
  }

  function nextMonth() {
    if (month === 11) { setYear(y => y + 1); setMonth(0) }
    else setMonth(m => m + 1)
  }

  const totalHoursThisMonth = workHours.reduce((s, wh) => s + (wh.hours || 0), 0)

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#080c12' }}>
      <Navbar user={user} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6 gap-4 flex-wrap">
          <div>
            <h1 className="text-xl font-bold text-white">Team Schedule</h1>
            <p className="text-sm mt-0.5" style={{ color: '#64748b' }}>
              {employees.length} employees · {totalHoursThisMonth.toFixed(0)}h logged this month
            </p>
          </div>

          {/* Month navigation */}
          <div className="flex items-center gap-2 rounded-xl border px-1 py-1"
            style={{ backgroundColor: '#0d1117', borderColor: '#1e293b' }}>
            <button
              onClick={prevMonth}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/5"
            >
              <ChevronLeftIcon />
            </button>
            <span className="text-sm font-semibold text-white px-2 min-w-[120px] text-center">
              {monthName(month)} {year}
            </span>
            <button
              onClick={nextMonth}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/5"
            >
              <ChevronRightIcon />
            </button>
          </div>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          {[
            { label: 'Employees', value: employees.length, color: '#3b82f6' },
            { label: 'Hours logged', value: `${totalHoursThisMonth.toFixed(0)}h`, color: '#10b981' },
            { label: 'Leave days', value: workHours.filter(wh => wh.leave_type).length, color: '#f59e0b' },
            { label: 'Avg daily', value: `${employees.length > 0 ? (totalHoursThisMonth / employees.length / 20).toFixed(1) : 0}h`, color: '#8b5cf6' },
          ].map(({ label, value, color }) => (
            <div key={label} className="rounded-xl border px-4 py-3"
              style={{ backgroundColor: '#0d1117', borderColor: '#1e293b' }}>
              <p className="text-xs mb-1" style={{ color: '#64748b' }}>{label}</p>
              <p className="text-xl font-bold" style={{ color }}>{value}</p>
            </div>
          ))}
        </div>

        {/* Calendar */}
        <div className="rounded-2xl border p-4" style={{ backgroundColor: '#0d1117', borderColor: '#1e293b' }}>
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="flex flex-col items-center gap-3">
                <Spinner size={32} />
                <p className="text-sm text-slate-500">Loading schedule…</p>
              </div>
            </div>
          ) : (
            <Calendar
              employees={employees}
              workHours={workHours}
              year={year}
              month={month}
              onDataChange={fetchData}
            />
          )}
        </div>
      </main>
    </div>
  )
}

function ChevronLeftIcon() {
  return (
    <svg width={16} height={16} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
    </svg>
  )
}

function ChevronRightIcon() {
  return (
    <svg width={16} height={16} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
    </svg>
  )
}

function Spinner({ size = 20 }) {
  return (
    <svg className="animate-spin" width={size} height={size} fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  )
}
