import { useLocation, useNavigate } from 'react-router-dom'
import { useLang, useT } from '../i18n'
import { localePath } from '../i18n/langs'
import { useAuth } from '../lib/auth'
import { savedOnDevice, useFavorites } from '../lib/favorites'
import { IconBookmark } from './Icons'

/** Save to "محفوظاتي" (on this phone; with visitor accounts on, logged-out visitors are sent to login first).
 *  `compact`: a small bookmark beside a card in a list. */
export function SaveButton({ listingId, compact = false }: { listingId: number; compact?: boolean }) {
  const t = useT()
  const lang = useLang()
  const { session } = useAuth()
  const { ids, toggle } = useFavorites()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const saved = ids.has(listingId)
  const onClick = () => {
    if (!savedOnDevice && !session) navigate(`${localePath(lang, '/login')}?next=${encodeURIComponent(pathname)}`)
    else void toggle(listingId)
  }
  if (compact) {
    return (
      <button type="button" className={`save-mini${saved ? ' save-mini--on' : ''}`} aria-pressed={saved}
        aria-label={saved ? t('listing.saved') : t('listing.save')} title={saved ? t('listing.saved') : t('listing.save')} onClick={onClick}>
        <IconBookmark size={20} />
      </button>
    )
  }
  return (
    <button
      type="button"
      className={`action${saved ? ' action--on' : ''}`}
      aria-pressed={saved}
      onClick={() => {
        if (!savedOnDevice && !session) navigate(`${localePath(lang, '/login')}?next=${encodeURIComponent(pathname)}`)
        else void toggle(listingId)
      }}
    >
      <IconBookmark />
      <span>{saved ? t('listing.saved') : t('listing.save')}</span>
    </button>
  )
}
