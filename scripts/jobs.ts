// Scheduled jobs, run by GitHub Actions (.github/workflows/jobs.yml) since the move off Netlify:
//   messages  – email each new contact form message to Yousef (once), and send queued test reminders
//   reminders – daily: turn off ended subscriptions and email renewal reminders (same logic as before),
//               then look up coordinates of new/changed addresses («الأقرب لي»)
//   geocode   – only the coordinates (run by hand from the Actions tab for the first time)
// Usage: npx tsx scripts/jobs.ts messages|reminders|geocode|all
// Secrets come from the environment: SUPABASE_SERVICE_ROLE_KEY, GMAIL_APP_PASSWORD, REMINDER_REPLY_TO (+ VITE_SUPABASE_URL).
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { gmailSender } from '../netlify/lib/mailer'
import { buildTestReminder, readConfig, runReminders, type SendMail } from '../netlify/lib/reminders'
import { renderContactMail, type ContactRow } from './lib/contactMail'
import { runGeocode, type Fetch } from './lib/geocode'

type Db = SupabaseClient

async function messages(db: Db, send: SendMail, replyTo: string, siteUrl: string): Promise<number> {
  const { data, error } = await db.rpc('claim_contact_messages', { p_limit: 50 })
  if (error) throw new Error(`claim_contact_messages: ${error.message}`)
  let failed = 0
  for (const m of (data ?? []) as ContactRow[]) {
    try {
      await send(renderContactMail(m, replyTo, siteUrl ? `${siteUrl}/admin/messages/` : ''))
      console.log(`[messages] #${m.id} ${m.kind} emailed`)
    } catch (e) {
      failed++
      console.error(`[messages] #${m.id} failed: ${(e as Error).message}`)
      await db.rpc('unclaim_contact_message', { p_id: m.id }) // try again next run
    }
  }
  return failed
}

async function testReminders(db: Db, send: SendMail, config: ReturnType<typeof readConfig>['config']): Promise<number> {
  const { data, error } = await db.rpc('claim_test_reminder_requests')
  if (error) throw new Error(`claim_test_reminder_requests: ${error.message}`)
  let failed = 0
  for (const r of (data ?? []) as { listing_id: number }[]) {
    try {
      const mail = await buildTestReminder(db, config, r.listing_id)
      await send({ to: config.replyTo, ...mail })
      await db.rpc('log_test_reminder', { p_listing_id: r.listing_id, p_to: config.replyTo, p_ok: true })
      console.log(`[test reminder] listing ${r.listing_id} sent`)
    } catch (e) {
      failed++
      const msg = (e as Error).message ?? String(e)
      console.error(`[test reminder] listing ${r.listing_id} failed: ${msg}`)
      await db.rpc('log_test_reminder', { p_listing_id: r.listing_id, p_to: config.replyTo, p_ok: false, p_error: msg })
    }
  }
  return failed
}

async function main() {
  const task = process.argv[2] ?? 'all'
  if (!['messages', 'reminders', 'geocode', 'all'].includes(task)) throw new Error(`unknown task "${task}"`)
  const { config, missing } = readConfig(process.env)
  if (missing.length) {
    // Not set up yet: say so in the run summary, but do not fail every half hour.
    console.log(`::warning::Dalilak jobs are not set up yet. Missing repository secrets/variables: ${missing.join(', ')}`)
    return
  }
  const db = createClient(config.supabaseUrl, config.serviceKey, { auth: { persistSession: false, autoRefreshToken: false } })
  const send = gmailSender(config)
  let failed = 0
  if (task === 'messages' || task === 'all') {
    failed += await messages(db, send, config.replyTo, config.siteUrl)
    failed += await testReminders(db, send, config)
  }
  if (task === 'reminders' || task === 'all') {
    const result = await runReminders(db, send, config)
    console.log('[reminders]', JSON.stringify(result))
    failed += result.failed.length
  }
  if (task === 'reminders' || task === 'geocode' || task === 'all') {
    // Never blocks the reminders: a Nominatim problem is only a warning, the next run continues.
    try {
      console.log('[geocode]', JSON.stringify(await runGeocode(db, fetch as unknown as Fetch)))
    } catch (e) {
      console.log(`::warning::geocode: ${(e as Error).message}`)
    }
  }
  if (failed) {
    console.error(`::error::${failed} email(s) failed (see the log above)`)
    process.exitCode = 1
  }
}

main().catch((e) => {
  console.error(`::error::${(e as Error).message}`)
  process.exitCode = 1
})
