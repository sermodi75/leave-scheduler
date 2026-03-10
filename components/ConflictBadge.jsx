'use client'

export default function ConflictBadge({ analysis, loading }) {
  if (loading) {
    return (
      <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg border"
        style={{ backgroundColor: '#111827', borderColor: '#1e293b' }}>
        <div className="w-2 h-2 rounded-full bg-slate-600 animate-pulse" />
        <span className="text-xs text-slate-500">Analyzing…</span>
      </div>
    )
  }

  if (!analysis) return null

  const config = {
    safe: { bg: 'bg-emerald-900/40', border: 'border-emerald-700/50', dot: 'bg-emerald-400', text: 'text-emerald-300' },
    risky: { bg: 'bg-yellow-900/40', border: 'border-yellow-700/50', dot: 'bg-yellow-400', text: 'text-yellow-300' },
    blocked: { bg: 'bg-red-900/40', border: 'border-red-700/50', dot: 'bg-red-400', text: 'text-red-300' },
  }

  const c = config[analysis.status] || config.risky

  return (
    <div className={`rounded-xl border p-3 ${c.bg} ${c.border}`}>
      <div className="flex items-center gap-2 mb-1">
        <div className={`w-2 h-2 rounded-full ${c.dot}`} />
        <span className={`text-xs font-semibold capitalize ${c.text}`}>{analysis.status}</span>
      </div>
      <p className="text-xs text-slate-300 leading-relaxed">{analysis.reason}</p>
      {analysis.recommendation && (
        <p className="text-xs mt-1.5 text-slate-400 italic">{analysis.recommendation}</p>
      )}
    </div>
  )
}
