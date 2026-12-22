import { describe, expect, it } from 'vitest'
import { renderContactMail } from '../scripts/lib/contactMail'
import { understand } from '../src/lib/askBruno'
import { contactFields } from '../src/lib/forms'
import { isFormPath, isHiddenPath } from '../src/lib/pagePaths'

describe('feedback', () => {
  it('sorts the optional contact into email, phone or name', () => {
    expect(contactFields('  ')).toEqual({})
    expect(contactFields(' ali@x.be ')).toEqual({ email: 'ali@x.be' })
    expect(contactFields('+32 470 12 34 56')).toEqual({ phone: '+32 470 12 34 56' })
    expect(contactFields('0470/12.34.56')).toEqual({ phone: '0470/12.34.56' })
    expect(contactFields('علي')).toEqual({ name: 'علي' })
  })
  it('email to Yousef shows the topic and starts of the message', () => {
    const m = renderContactMail({ id: 1, kind: 'feedback', created_at: '2026-12-22T10:00:00Z', data: { topic: 'problem', message: 'الزر ما بيفتح', from: '/offers', via: 'app' } }, 'y@x.be', '')
    expect(m.subject).toContain('الزر ما بيفتح')
    expect(m.text).toContain('مشكلة / Problem')
    expect(m.replyTo).toBeUndefined()
  })
  it('Bruno knows where to send feedback', () => {
    expect(understand('عندي ملاحظة').pages).toContain('feedback')
    expect(understand('feedback', 'FR').pages).toContain('feedback')
  })
  it('the bar stays away from forms and admin pages', () => {
    expect(isFormPath('/feedback')).toBe(true)
    expect(isHiddenPath('/admin/messages')).toBe(true)
    expect(isFormPath('/') || isHiddenPath('/') || isFormPath('/offers')).toBe(false)
  })
})
