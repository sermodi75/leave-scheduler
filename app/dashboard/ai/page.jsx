import { redirect } from 'next/navigation'
import { createServerSupabase } from '@/lib/supabase-server'
import AiPageClient from './AiPageClient'

export default async function AiPage() {
  const supabase = await createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: employeeData } = await supabase
    .from('employees')
    .select('*')
    .eq('email', user.email)
    .single()

  if (!employeeData || employeeData.role !== 'boss') {
    redirect('/dashboard')
  }

  // Fetch employees for the suggestions panel
  const { data: employees } = await supabase.from('employees').select('*').order('name')

  return <AiPageClient user={user} employees={employees || []} />
}
