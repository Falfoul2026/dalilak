import { supabase } from './supabase'

/** Contact forms. Each one is stored in Supabase (contact_messages, admin-only) and emailed to Yousef
 *  by the scheduled GitHub job. Works the same on the website and in the Android app. */
export type FormKind = 'add-shop' | 'report' | 'advertise' | 'sell' | 'ad-interest' | 'job-apply'
export const FORM_KINDS: FormKind[] = ['add-shop', 'report', 'advertise', 'sell', 'ad-interest', 'job-apply']

export async function submitForm(kind: FormKind, data: Record<string, string>): Promise<void> {
  if (!supabase) throw new Error('supabase_not_configured')
  const { error } = await supabase.rpc('submit_contact', { p_kind: kind, p: data })
  if (error) throw new Error(`form ${kind}: ${error.message}`)
}
