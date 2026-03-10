import { NextResponse } from 'next/server'
import { anthropic, MODEL } from '@/lib/anthropic'
import { createServerSupabase } from '@/lib/supabase-server'

export async function POST(req) {
  try {
    const { employeeId, duration } = await req.json()
    if (!employeeId || !duration) {
      return NextResponse.json({ error: 'employeeId and duration required' }, { status: 400 })
    }

    const supabase = await createServerSupabase()

    // Fetch employee
    const { data: employee } = await supabase
      .from('employees')
      .select('*')
      .eq('id', employeeId)
      .single()

    // Fetch all employees
    const { data: allEmployees } = await supabase.from('employees').select('*')

    // Fetch next 3 months of schedule data
    const now = new Date()
    const startDate = now.toISOString().split('T')[0]
    const endDate = new Date(now.getFullYear(), now.getMonth() + 3, 0).toISOString().split('T')[0]

    const [{ data: workHours }, { data: leaveRequests }] = await Promise.all([
      supabase.from('work_hours').select('*').gte('date', startDate).lte('date', endDate),
      supabase.from('leave_requests').select('*').gte('end_date', startDate).lte('start_date', endDate),
    ])

    // Build busy dates summary
    const busyDates = {}
    leaveRequests?.forEach(lr => {
      const emp = allEmployees?.find(e => e.id === lr.employee_id)
      if (!busyDates[lr.start_date]) busyDates[lr.start_date] = []
      busyDates[lr.start_date].push(`${emp?.name || lr.employee_id} on ${lr.type} leave until ${lr.end_date}`)
    })

    const busySummary = Object.entries(busyDates)
      .slice(0, 20)
      .map(([d, items]) => `${d}: ${items.join('; ')}`)
      .join('\n')

    const prompt = `I need to suggest the 3 best date ranges for ${employee?.name} (${employee?.department}) to take ${duration} consecutive weekday leave days.

Today: ${startDate}
Look ahead: next 3 months (until ${endDate})
Team size: ${allEmployees?.length || 0} people

Existing leave and busy periods for the team:
${busySummary || 'No existing leave scheduled'}

Find 3 date ranges where:
1. ${employee?.name} is not already scheduled
2. The team is not heavily impacted (not too many others on leave simultaneously)
3. Avoid the last few days of months/quarters if possible
4. Prefer periods without major overlaps with other team members

Respond ONLY with a JSON array (no markdown):
[
  {
    "start_date": "YYYY-MM-DD",
    "end_date": "YYYY-MM-DD",
    "reason": "why this is a good time (1 sentence)"
  }
]
Only include ${duration} consecutive weekdays (skip weekends) per range.`

    const response = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 512,
      messages: [{ role: 'user', content: prompt }],
    })

    const text = response.content.find(b => b.type === 'text')?.text || '[]'
    let suggestions
    try {
      const cleaned = text.replace(/```json?\n?/g, '').replace(/```/g, '').trim()
      suggestions = JSON.parse(cleaned)
    } catch {
      suggestions = []
    }

    return NextResponse.json({ suggestions })
  } catch (err) {
    console.error('Suggest dates error:', err)
    return NextResponse.json({ error: err.message || 'Suggestion failed' }, { status: 500 })
  }
}
