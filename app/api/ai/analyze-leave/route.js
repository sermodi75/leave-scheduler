import { NextResponse } from 'next/server'
import { anthropic, MODEL } from '@/lib/anthropic'
import { createServerSupabase } from '@/lib/supabase-server'

export async function POST(req) {
  try {
    const { requestId } = await req.json()
    if (!requestId) {
      return NextResponse.json({ error: 'requestId required' }, { status: 400 })
    }

    const supabase = await createServerSupabase()

    // Fetch the leave request
    const { data: leaveReq, error: reqErr } = await supabase
      .from('leave_requests')
      .select('*')
      .eq('id', requestId)
      .single()

    if (reqErr || !leaveReq) {
      return NextResponse.json({ error: 'Leave request not found' }, { status: 404 })
    }

    // Fetch employee
    const { data: employee } = await supabase
      .from('employees')
      .select('*')
      .eq('id', leaveReq.employee_id)
      .single()

    // Fetch all employees
    const { data: allEmployees } = await supabase.from('employees').select('*')

    // Fetch work hours for the leave period (± 7 days for context)
    const rangeStart = leaveReq.start_date
    const rangeEnd = leaveReq.end_date

    const { data: workHours } = await supabase
      .from('work_hours')
      .select('*')
      .gte('date', rangeStart)
      .lte('date', rangeEnd)

    // Fetch other leave requests in the same period
    const { data: overlappingLeave } = await supabase
      .from('leave_requests')
      .select('*')
      .neq('id', requestId)
      .lte('start_date', rangeEnd)
      .gte('end_date', rangeStart)
      .eq('status', 'approved')

    // Build context
    const empOnLeaveNames = overlappingLeave?.map(ol => {
      const emp = allEmployees?.find(e => e.id === ol.employee_id)
      return emp?.name || ol.employee_id
    }) || []

    const hoursOnDays = workHours?.reduce((acc, wh) => {
      if (!acc[wh.date]) acc[wh.date] = []
      const emp = allEmployees?.find(e => e.id === wh.employee_id)
      acc[wh.date].push(`${emp?.name || wh.employee_id}: ${wh.hours}h`)
      return acc
    }, {})

    const prompt = `Analyze this leave request for scheduling conflicts:

Employee: ${employee?.name} (${employee?.department})
Leave type: ${leaveReq.type}
Period: ${leaveReq.start_date} to ${leaveReq.end_date}
Note: ${leaveReq.note || 'None'}
Total employees: ${allEmployees?.length || 0}

Other employees already on approved leave during this period:
${empOnLeaveNames.length > 0 ? empOnLeaveNames.join(', ') : 'None'}

Work hours scheduled during this period:
${Object.entries(hoursOnDays || {}).map(([d, entries]) => `${d}: ${entries.join(', ')}`).join('\n') || 'No records'}

Based on this data, evaluate whether approving this leave is:
- safe (team can handle the absence)
- risky (might cause issues but manageable)
- blocked (critical staffing problem)

Respond with ONLY a JSON object (no markdown):
{
  "status": "safe" | "risky" | "blocked",
  "reason": "brief explanation (1-2 sentences)",
  "recommendation": "what the boss should do (1 sentence)"
}`

    const response = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 256,
      messages: [{ role: 'user', content: prompt }],
    })

    const text = response.content.find(b => b.type === 'text')?.text || '{}'
    let analysis
    try {
      // Strip any markdown code blocks if present
      const cleaned = text.replace(/```json?\n?/g, '').replace(/```/g, '').trim()
      analysis = JSON.parse(cleaned)
    } catch {
      analysis = { status: 'risky', reason: text, recommendation: 'Review manually.' }
    }

    return NextResponse.json({ analysis })
  } catch (err) {
    console.error('Analyze leave error:', err)
    return NextResponse.json({ error: err.message || 'Analysis failed' }, { status: 500 })
  }
}
