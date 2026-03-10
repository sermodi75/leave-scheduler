import { redirect } from 'next/navigation'
import { createServerSupabase } from '@/lib/supabase-server'
import RequestsClient from './RequestsClient'

export default async function RequestsPage() {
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

  return <RequestsClient user={user} />
}
