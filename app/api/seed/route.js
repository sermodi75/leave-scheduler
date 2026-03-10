import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

function createAdminSupabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
  )
}

// Sample employees
const EMPLOYEES = [
  { name: 'Alex Morgan', email: 'alex@workcalendar.dev', department: 'Engineering', role: 'boss', avatar_initials: 'AM', color_hex: '#3b82f6' },
  { name: 'Jamie Chen', email: 'jamie@workcalendar.dev', department: 'Engineering', role: 'employee', avatar_initials: 'JC', color_hex: '#10b981' },
  { name: 'Riley Thompson', email: 'riley@workcalendar.dev', department: 'Design', role: 'employee', avatar_initials: 'RT', color_hex: '#f59e0b' },
  { name: 'Sam Patel', email: 'sam@workcalendar.dev', department: 'Marketing', role: 'employee', avatar_initials: 'SP', color_hex: '#8b5cf6' },
  { name: 'Jordan Lee', email: 'jordan@workcalendar.dev', department: 'Engineering', role: 'employee', avatar_initials: 'JL', color_hex: '#ef4444' },
]

function getWeekdaysInMonth(year, month) {
  const days = []
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  for (let d = 1; d <= daysInMonth; d++) {
    const dow = new Date(year, month, d).getDay()
    if (dow !== 0 && dow !== 6) {
      const m = String(month + 1).padStart(2, '0')
      const dd = String(d).padStart(2, '0')
      days.push(`${year}-${m}-${dd}`)
    }
  }
  return days
}

function randomHours() {
  const options = [6, 7, 8, 8, 8, 8, 9, 10]
  return options[Math.floor(Math.random() * options.length)]
}

export async function POST() {
  try {
    const supabase = createAdminSupabase()

    // Check if already seeded
    const { data: existing } = await supabase.from('employees').select('id').limit(1)
    if (existing && existing.length > 0) {
      return NextResponse.json({ message: 'Already seeded', skipped: true })
    }

    // Create Supabase Auth users
    for (const emp of EMPLOYEES) {
      const { error } = await supabase.auth.admin.createUser({
        email: emp.email,
        password: 'password123',
        email_confirm: true,
      })
      // Ignore "already exists" errors
      if (error && !error.message.includes('already been registered')) throw error
    }

    // Insert employees
    const { data: insertedEmployees, error: empErr } = await supabase
      .from('employees')
      .insert(EMPLOYEES)
      .select()
    if (empErr) throw empErr

    // Generate 3 months of work hours
    const now = new Date()
    const workHoursRows = []
    const leaveRows = []

    for (let monthOffset = -2; monthOffset <= 0; monthOffset++) {
      const year = now.getMonth() + monthOffset < 0 ? now.getFullYear() - 1 : now.getFullYear()
      const month = ((now.getMonth() + monthOffset) + 12) % 12
      const weekdays = getWeekdaysInMonth(year, month)

      insertedEmployees.forEach((emp, empIdx) => {
        // Assign a leave week for some employees
        const leaveMid = Math.floor(weekdays.length / 3) * empIdx % Math.max(weekdays.length - 5, 1)
        const leaveStart = weekdays[leaveMid] || null
        const leaveEnd = weekdays[Math.min(leaveMid + 2, weekdays.length - 1)] || null
        const leaveType = ['vacation', 'sick', 'personal'][empIdx % 3]

        weekdays.forEach(date => {
          const isLeaveDay = leaveStart && leaveEnd && date >= leaveStart && date <= leaveEnd
          workHoursRows.push({
            employee_id: emp.id,
            date,
            hours: isLeaveDay ? 0 : randomHours(),
            leave_type: isLeaveDay ? leaveType : null,
          })
        })

        // Add a leave request for the current month
        if (monthOffset === 0 && leaveStart && leaveEnd) {
          leaveRows.push({
            employee_id: emp.id,
            type: leaveType,
            start_date: leaveStart,
            end_date: leaveEnd,
            status: empIdx < 2 ? 'approved' : 'pending',
            note: `Planned ${leaveType} leave`,
          })
        }
      })
    }

    // Insert work hours in batches
    const batchSize = 200
    for (let i = 0; i < workHoursRows.length; i += batchSize) {
      const batch = workHoursRows.slice(i, i + batchSize)
      const { error } = await supabase.from('work_hours').insert(batch)
      if (error) throw error
    }

    // Insert leave requests
    if (leaveRows.length > 0) {
      const { error } = await supabase.from('leave_requests').insert(leaveRows)
      if (error) throw error
    }

    return NextResponse.json({
      message: 'Database seeded successfully!',
      employees: insertedEmployees.length,
      workHoursRows: workHoursRows.length,
      leaveRequests: leaveRows.length,
    })
  } catch (err) {
    console.error('Seed error:', err)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

export async function GET() {
  return NextResponse.json({
    message: 'Use POST to seed the database',
    bossCredentials: {
      email: 'alex@workcalendar.dev',
      note: 'Password set via Supabase Auth — see README',
    },
  })
}
