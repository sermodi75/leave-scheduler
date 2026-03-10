'use client'

import { useState, useEffect, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import Navbar from '@/components/Navbar'
import RequestCard from '@/components/RequestCard'

const STATUS_FILTERS = ['all', 'pending', 'approved', 'rejected']

export default function RequestsClient({ user }) {
  const [requests, setRequests] = useState([])
  const [employees, setEmployees] = useState([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('all')

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const [{ data: reqs }, { data: emps }] = await Promise.all([
        supabase.from('leave_requests').select('*').order('created_at', { ascending: false }),
        supabase.from('employees').select('*'),
      ])
      setRequests(reqs || [])
      setEmployees(emps || [])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchData() }, [fetchData])

  const filtered = statusFilter === 'all'
    ? requests
    : requests.filter(r => r.status === statusFilter)

  const counts = {
    all: requests.length,
    pending: requests.filter(r => r.status === 'pending').length,
    approved: requests.filter(r => r.status === 'approved').length,
    rejected: requests.filter(r => r.status === 'rejected').length,
  }

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#080c12' }}>
      <Navbar user={user} />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-6">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-xl font-bold text-white">Leave Requests</h1>
          <p className="text-sm mt-0.5" style={{ color: '#64748b' }}>
            Review and action employee leave requests
          </p>
        </div>

        {/* Filter tabs */}
        <div className="flex items-center gap-1 p-1 rounded-xl mb-6 w-fit"
          style={{ backgroundColor: '#0d1117', border: '1px solid #1e293b' }}>
          {STATUS_FILTERS.map(f => (
            <button
              key={f}
              onClick={() => setStatusFilter(f)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors
                ${statusFilter === f ? 'bg-white/10 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              {f}
              <span className={`px-1.5 py-0.5 rounded-full text-xs ${statusFilter === f ? 'bg-white/20' : 'bg-white/5'}`}>
                {counts[f]}
              </span>
            </button>
          ))}
        </div>

        {/* Content */}
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="flex flex-col items-center gap-3">
              <Spinner size={32} />
              <p className="text-sm text-slate-500">Loading requests…</p>
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 rounded-2xl border"
            style={{ backgroundColor: '#0d1117', borderColor: '#1e293b' }}>
            <div className="w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3"
              style={{ backgroundColor: '#111827' }}>
              <InboxIcon />
            </div>
            <p className="text-white font-semibold">No {statusFilter === 'all' ? '' : statusFilter} requests</p>
            <p className="text-sm mt-1" style={{ color: '#64748b' }}>
              {statusFilter === 'pending' ? 'All caught up!' : 'Nothing to show here.'}
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {filtered.map(req => (
              <RequestCard
                key={req.id}
                request={req}
                employees={employees}
                onUpdate={fetchData}
              />
            ))}
          </div>
        )}
      </main>
    </div>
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

function InboxIcon() {
  return (
    <svg width={24} height={24} fill="none" stroke="#334155" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
        d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
    </svg>
  )
}
