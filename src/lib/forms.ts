import { supabase } from './supabase'

/** Contact forms. Each one is stored in Supabase (contact_messages, admin-only) and emailed to Yousef
 *  by the scheduled GitHub job. Works the same on the website and in the Android app. */
export type FormKind = 'add-shop' | 'report' | 'advertise' | 'sell' | 'ad-interest' | 'job-apply' | 'feedback'
export const FORM_KINDS: FormKind[] = ['add-shop', 'report', 'advertise', 'sell', 'ad-interest', 'job-apply', 'feedback']

/** What a feedback message is about (optional). */
export const FEEDBACK_TOPICS = ['problem', 'idea', 'dislike', 'like'] as const
export type FeedbackTopic = (typeof FEEDBACK_TOPICS)[number]

/** Feedback has one optional «how to reach you» box: an email, a phone number, or just a name. */
export function contactFields(text: string): Record<string, string> {
  const v = text.trim()
  if (!v) return {}
  if (/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(v)) return { email: v }
  if (/^\+?[\d\s()./-]{6,25}$/.test(v)) return { phone: v }
  return { name: v }
}

export async function submitForm(kind: FormKind, data: Record<string, string>): Promise<void> {
  if (!supabase) throw new Error('supabase_not_configured')
  const { error } = await supabase.rpc('submit_contact', { p_kind: kind, p: data })
  if (error) throw new Error(`form ${kind}: ${error.message}`)
}
