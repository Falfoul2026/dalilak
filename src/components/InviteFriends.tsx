import { useLang, useT } from '../i18n'
import { localePath } from '../i18n/langs'
import { publicUrl } from '../lib/native'
import { whatsappShareUrl } from '../lib/share'
import { IconWhatsapp } from './Icons'

/** «ادعِ أصحابك»: sends the site link (with the install hint) on WhatsApp. */
export function InviteFriends({ compact = false }: { compact?: boolean }) {
  const t = useT()
  const lang = useLang()
  const href = whatsappShareUrl(t('invite.text'), publicUrl(localePath(lang, '/')))
  return (
    <div className={compact ? 'invite invite--compact' : 'card stack invite'}>
      {!compact && <h2 style={{ margin: 0, fontSize: 17 }}>📲 {t('invite.title')}</h2>}
      {!compact && <p className="muted" style={{ margin: 0 }}>{t('invite.desc')}</p>}
      <a className="btn invite__btn" href={href} target="_blank" rel="noopener"><IconWhatsapp size={18} /> {t('invite.button')}</a>
    </div>
  )
}
