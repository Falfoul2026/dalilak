// Jobs («وظائف») and events («فعاليات»), added by the admin (migration 0018). The database returns only
// running jobs and events that are not over; loaded in the browser only (dates change every day).
import { withI18n, type I18nText } from './i18nText'
import { supabase } from './supabase'
import { todayBrussels } from './offers'

export type PostKind = 'job' | 'event'

export interface Post {
  id: number
  kind: PostKind
  title: string
  city: string
  description: string
  employer: string | null
  place: string | null
  time_text: string | null
  link_url: string | null
  listing_id: number | null
  starts_on: string
  ends_on: string
  is_active: boolean
  is_ramadan: boolean
  /** 0029: the texts in the other languages */
  i18n?: I18nText
  listing: { slug: string; name: string; status: string } | null
}

export const POST_COLUMNS =
  'id,kind,title,city,description,employer,place,time_text,link_url,listing_id,starts_on,ends_on,is_active,is_ramadan,' +
  'listing:listings(slug,name,status)'

const missingTable = (e: { code?: string; message?: string } | null) =>
  Boolean(e && (e.code === '42P01' || e.code === 'PGRST205' || /does not exist|Could not find the table/i.test(e.message ?? '')))

/** Visible now (also checked here: the admin reads every row, and a page may stay open past midnight). */
export function visiblePosts(rows: Post[], today = todayBrussels()): Post[] {
  return rows
    .filter((p) => p.is_active && p.ends_on >= today && (p.kind === 'event' || p.starts_on <= today))
    // events: soonest first; jobs: newest first
    .sort((a, b) => a.kind === 'event' ? a.starts_on.localeCompare(b.starts_on) || a.id - b.id : b.starts_on.localeCompare(a.starts_on) || b.id - a.id)
}

export async function fetchPosts(kind: PostKind): Promise<Post[]> {
  if (!supabase) return []
  const sb = supabase
  const { data, error } = await withI18n(POST_COLUMNS, (cols) => sb.from('posts').select(cols).eq('kind', kind).limit(300))
  if (missingTable(error)) return []
  if (error) throw error
  return visiblePosts(data as unknown as Post[])
}

/** Only https links are shown (the database checks it too). */
export const safeLink = (url: string | null) => (url && /^https:\/\/[^\s]+$/i.test(url) ? url : null)
