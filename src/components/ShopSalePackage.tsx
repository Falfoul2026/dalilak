import { useLang, useT } from '../i18n'
import { euro, shopPackageFee } from '../lib/fees'
import { useMarketSettings } from './FeeTable'

/** What the owner of a business for sale gets: the complete package at the normal prices. Contact form only, no payment in the app. */
export function ShopSalePackage() {
  const t = useT()
  const lang = useLang()
  const s = useMarketSettings()
  const e = (n: number) => euro(n, lang)
  return (
    <section className="card ad-package ad-package--main" style={{ marginTop: 24 }}>
      <span className="ad-package__icon" aria-hidden>🎬</span>
      <h2 className="ad-package__title">{t('shopSale.pkgTitle')}</h2>
      <p className="ad-package__price">{e(shopPackageFee(null, s))} <small>{t('adPkg.once')}</small></p>
      <ul className="ad-package__list">
        <li>{t('shopSale.pkg1', { fee: e(s.mid_fee) })}</li>
        <li>{t('shopSale.pkg2', { fee: e(s.featured_fee), days: s.featured_days })}</li>
        <li>{t('shopSale.pkg3', { fee: e(s.ad_video_fee) })}</li>
      </ul>
      <p className="fee-note" style={{ margin: 0 }}>{t('shopSale.pkgNote', { from: e(s.high_from), fee: e(s.high_fee), ad: e(s.mid_fee) })}</p>
    </section>
  )
}
