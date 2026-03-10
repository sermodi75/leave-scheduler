import { redirect } from 'next/navigation'
import { createServerSupabase } from '@/lib/supabase-server'
import DashboardClient from './DashboardClient'

export default async function DashboardPage() {
  const supabase = await createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  // Fetch employee record to check role
  const { data: employeeData } = await supabase
    .from('employees')
    .select('*')
    .eq('email', user.email)
    .single()

  if (!employeeData || employeeData.role !== 'boss') {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: '#080c12' }}>
        <div className="text-center">
          <p className="text-white text-lg font-semibold">Access restricted</p>
          <p className="text-slate-500 mt-1 text-sm">Only managers can access the dashboard.</p>
        </div>
      </div>
    )
  }

  return <DashboardClient user={user} currentEmployee={employeeData} />
}
