'use client'

import Navbar from '@/components/Navbar'
import AiChat from '@/components/AiChat'
import SuggestionsPanel from '@/components/SuggestionsPanel'
import ScheduleHoursPanel from '@/components/ScheduleHoursPanel'

export default function AiPageClient({ user, employees }) {
  const now = new Date()

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: '#080c12' }}>
      <Navbar user={user} />

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-6">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-8 h-8 rounded-xl flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, #3b82f6, #6366f1)' }}>
              <SparklesIcon />
            </div>
            <h1 className="text-xl font-bold text-white">AI Assistant</h1>
          </div>
          <p className="text-sm ml-10" style={{ color: '#64748b' }}>
            Powered by Claude — ask questions, get insights, plan schedules
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Chat */}
          <div className="lg:col-span-2 rounded-2xl border flex flex-col"
            style={{ backgroundColor: '#0d1117', borderColor: '#1e293b', minHeight: '600px' }}>
            <div className="px-5 py-4 border-b flex items-center gap-2" style={{ borderColor: '#1e293b' }}>
              <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-sm font-semibold text-white">Chat with AI</span>
              <span className="text-xs px-2 py-0.5 rounded-full ml-auto"
                style={{ backgroundColor: '#111827', color: '#64748b', border: '1px solid #1e293b' }}>
                claude-sonnet-4-6
              </span>
            </div>
            <AiChat />
          </div>

          {/* Side panels */}
          <div className="space-y-5">
            <SuggestionsPanel employees={employees} />
            <ScheduleHoursPanel
              employees={employees}
              year={now.getFullYear()}
              month={now.getMonth()}
            />
          </div>
        </div>
      </main>
    </div>
  )
}

function SparklesIcon() {
  return (
    <svg width={16} height={16} fill="none" stroke="white" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
        d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
    </svg>
  )
}
