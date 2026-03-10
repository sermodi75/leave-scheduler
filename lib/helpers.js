// Date helpers
export function formatDate(dateStr) {
  if (!dateStr) return ''
  const d = new Date(dateStr + 'T00:00:00')
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

export function toISODate(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function getDaysInMonth(year, month) {
  return new Date(year, month + 1, 0).getDate()
}

export function getFirstDayOfMonth(year, month) {
  return new Date(year, month, 1).getDay()
}

export function isWeekend(year, month, day) {
  const dow = new Date(year, month, day).getDay()
  return dow === 0 || dow === 6
}

export function getWeekdaysInRange(start, end) {
  const days = []
  const cur = new Date(start + 'T00:00:00')
  const endDate = new Date(end + 'T00:00:00')
  while (cur <= endDate) {
    const dow = cur.getDay()
    if (dow !== 0 && dow !== 6) days.push(toISODate(cur))
    cur.setDate(cur.getDate() + 1)
  }
  return days
}

export function monthName(month) {
  return new Date(2000, month, 1).toLocaleString('en-US', { month: 'long' })
}

// Color helpers for hours
export function hoursColor(hours, isLeave) {
  if (isLeave) return { bg: 'bg-red-900/60', text: 'text-red-300', border: 'border-red-700/50' }
  if (!hours || hours === 0) return { bg: 'bg-transparent', text: 'text-slate-600', border: 'border-transparent' }
  if (hours >= 9) return { bg: 'bg-blue-900/60', text: 'text-blue-300', border: 'border-blue-700/50' }
  if (hours === 8) return { bg: 'bg-emerald-900/60', text: 'text-emerald-300', border: 'border-emerald-700/50' }
  return { bg: 'bg-yellow-900/60', text: 'text-yellow-300', border: 'border-yellow-700/50' }
}

export function leaveTypeLabel(type) {
  const labels = { vacation: 'VAC', sick: 'SICK', personal: 'PER' }
  return labels[type] || type?.toUpperCase() || ''
}

export function leaveTypeColor(type) {
  const colors = {
    vacation: 'bg-purple-900/60 text-purple-300 border-purple-700/50',
    sick: 'bg-red-900/60 text-red-300 border-red-700/50',
    personal: 'bg-orange-900/60 text-orange-300 border-orange-700/50',
  }
  return colors[type] || 'bg-slate-800 text-slate-300'
}

export function statusColor(status) {
  const colors = {
    pending: 'bg-yellow-900/40 text-yellow-300 border border-yellow-700/50',
    approved: 'bg-emerald-900/40 text-emerald-300 border border-emerald-700/50',
    rejected: 'bg-red-900/40 text-red-300 border border-red-700/50',
  }
  return colors[status] || ''
}

// Build schedule context string for AI prompts
export function buildScheduleContext(employees, workHours, leaveRequests, year, month) {
  const monthLabel = `${monthName(month)} ${year}`
  const lines = [`Schedule context for ${monthLabel}:\n`]

  lines.push('EMPLOYEES:')
  employees.forEach(e => {
    lines.push(`  - ${e.name} (${e.department}, ${e.role}) [id: ${e.id}]`)
  })

  lines.push('\nWORK HOURS THIS MONTH:')
  const hoursMap = {}
  workHours.forEach(wh => {
    if (!hoursMap[wh.employee_id]) hoursMap[wh.employee_id] = []
    hoursMap[wh.employee_id].push(wh)
  })

  employees.forEach(e => {
    const records = hoursMap[e.id] || []
    const total = records.reduce((s, r) => s + (r.hours || 0), 0)
    const leavedays = records.filter(r => r.leave_type).map(r => `${r.date}(${r.leave_type})`)
    lines.push(`  ${e.name}: ${total.toFixed(1)}h total${leavedays.length ? `, leave: ${leavedays.join(', ')}` : ''}`)
  })

  lines.push('\nLEAVE REQUESTS:')
  leaveRequests.forEach(lr => {
    const emp = employees.find(e => e.id === lr.employee_id)
    lines.push(`  - ${emp?.name || lr.employee_id}: ${lr.type} from ${lr.start_date} to ${lr.end_date} [${lr.status}]${lr.note ? ` — "${lr.note}"` : ''}`)
  })

  return lines.join('\n')
}
