import { NextResponse } from 'next/server'
import { anthropic, MODEL } from '@/lib/anthropic'
import { createServerSupabase } from '@/lib/supabase-server'
import { monthName } from '@/lib/helpers'

export async function POST(req) {
  try {
    const { target, year, month } = await req.json()
    if (!target) {
      return NextResponse.json({ error: 'target required' }, { status: 400 })
    }

    const y = year || new Date().getFullYear()
    const m = typeof month === 'number' ? month : new Date().getMonth()

    const supabase = await createServerSupabase()

    const startDate = new Date(y, m, 1).toISOString().split('T')[0]
    const endDate = new Date(y, m + 1, 0).toISOString().split('T')[0]

    const [{ data: employees }, { data: workHours }] = await Promise.all([
      supabase.from('employees').select('*').order('name'),
      supabase.from('work_hours').select('*').gte('date', startDate).lte('date', endDate),
    ])

    // Find existing leave days per employee
    const leaveByEmployee = {}
    workHours?.forEach(wh => {
      if (wh.leave_type) {
        if (!leaveByEmployee[wh.employee_id]) leaveByEmployee[wh.employee_id] = []
        leaveByEmployee[wh.employee_id].push(wh.date)
      }
    })

    const employeeList = (employees || []).map(e => {
      const leaveDays = leaveByEmployee[e.id] || []
      return `- ${e.name} (id: ${e.id})${leaveDays.length ? `, already on leave: ${leaveDays.join(', ')}` : ''}`
    }).join('\n')

    // Get weekdays in the current week or month depending on target
    const now = new Date()
    const weekStart = new Date(now)
    weekStart.setDate(now.getDate() - now.getDay() + 1) // Monday
    const weekEnd = new Date(weekStart)
    weekEnd.setDate(weekStart.getDate() + 4) // Friday

    const weekdays = []
    const cur = new Date(weekStart)
    while (cur <= weekEnd) {
      weekdays.push(cur.toISOString().split('T')[0])
      cur.setDate(cur.getDate() + 1)
    }

    const prompt = `You are a scheduling assistant. Distribute work hours across the team based on this target:

Target: "${target}"

Current week (Mon-Fri): ${weekdays.join(', ')}
Month: ${monthName(m)} ${y}

Employees:
${employeeList}

Rules:
1. Respect existing leave days (assign 0 hours on those days)
2. Weekdays only (Mon-Fri)
3. Max 10h per day per person
4. Min 0h (for leave days)
5. Distribute hours as evenly as possible across available days
6. If target says "this week", use the current week dates above

Respond ONLY with a JSON array (no markdown, no explanation):
[
  {
    "employee_id": "uuid",
    "employee_name": "Full Name",
    "days": [
      { "date": "YYYY-MM-DD", "hours": 8 }
    ]
  }
]
Include ALL employees. Include ONLY weekdays. Skip leave days (or set hours to 0 for them).`

    const response = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 2048,
      messages: [{ role: 'user', content: prompt }],
    })

    const text = response.content.find(b => b.type === 'text')?.text || '[]'
    let plan
    try {
      const cleaned = text.replace(/```json?\n?/g, '').replace(/```/g, '').trim()
      plan = JSON.parse(cleaned)
    } catch {
      plan = []
    }

    return NextResponse.json({ plan })
  } catch (err) {
    console.error('Schedule hours error:', err)
    return NextResponse.json({ error: err.message || 'Schedule generation failed' }, { status: 500 })
  }
}
