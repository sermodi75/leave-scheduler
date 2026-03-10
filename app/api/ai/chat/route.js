import { NextResponse } from 'next/server'
import { anthropic, MODEL } from '@/lib/anthropic'
import { createServerSupabase } from '@/lib/supabase-server'
import { buildScheduleContext, monthName } from '@/lib/helpers'

export async function POST(req) {
  try {
    const { messages } = await req.json()

    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json({ error: 'messages array required' }, { status: 400 })
    }

    // Fetch full schedule context from Supabase
    const supabase = await createServerSupabase()
    const now = new Date()
    const year = now.getFullYear()
    const month = now.getMonth()

    const startDate = new Date(year, month, 1).toISOString().split('T')[0]
    const endDate = new Date(year, month + 1, 0).toISOString().split('T')[0]

    const [{ data: employees }, { data: workHours }, { data: leaveRequests }] = await Promise.all([
      supabase.from('employees').select('*').order('name'),
      supabase.from('work_hours').select('*').gte('date', startDate).lte('date', endDate),
      supabase.from('leave_requests').select('*').order('created_at', { ascending: false }),
    ])

    const scheduleContext = buildScheduleContext(
      employees || [],
      workHours || [],
      leaveRequests || [],
      year,
      month,
    )

    const systemPrompt = `You are a helpful HR scheduling assistant for WorkCalendar.
You have full access to the current team schedule data shown below.
Answer questions concisely and helpfully. When making recommendations, be specific about names, dates, and hours.
Format numbers clearly. Use bullet points when listing multiple items.
Today is ${now.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}.
Current month: ${monthName(month)} ${year}.

${scheduleContext}`

    // Convert messages to Anthropic format (filter out the initial greeting)
    const apiMessages = messages
      .filter(m => m.role === 'user' || m.role === 'assistant')
      .map(m => ({ role: m.role, content: m.content }))

    // Ensure first message is from user
    const firstUserIdx = apiMessages.findIndex(m => m.role === 'user')
    const filteredMessages = firstUserIdx >= 0 ? apiMessages.slice(firstUserIdx) : apiMessages

    if (filteredMessages.length === 0) {
      return NextResponse.json({ error: 'No user messages found' }, { status: 400 })
    }

    const response = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 1024,
      system: systemPrompt,
      messages: filteredMessages,
    })

    const reply = response.content.find(b => b.type === 'text')?.text || ''
    return NextResponse.json({ reply })
  } catch (err) {
    console.error('AI chat error:', err)
    return NextResponse.json({ error: err.message || 'AI request failed' }, { status: 500 })
  }
}
