import { useEffect, useState } from 'react'
import { useLang, useT } from '../i18n'
import { DEFAULT_SETTINGS, euro, fetchMarketSettings, type MarketSettings } from '../lib/fees'

/** The current fee settings (defaults first, so the page renders the same on the server). */
export function useMarketSettings(): MarketSettings {
  const [s, setS] = useState(DEFAULT_SETTINGS)
  useEffect(() => { let on = true; void fetchMarketSettings().then((v) => { if (on) setS(v) }); return () => { on = false } }, [])
  return s
}

/** Price list for Buy & Sell / housing ads: one-time fee by asking price, no commission. */
export function FeeTable({ s }: { s: MarketSettings }) {
  const t = useT()
  const lang = useLang()
  const e = (n: number) => euro(n, lang)
  return (
    <section className="card">
      <h2 className="section-title" style={{ marginTop: 0 }}>💶 {t('fees.title')}</h2>
      <p style={{ marginTop: 0 }}>{t('fees.intro')}</p>
      <table className="fee-table">
        <tbody>
          <tr><td>{t('fees.under', { a: e(s.free_below) })}</td><td className="is-free">{t('fees.free')}</td></tr>
          <tr><td>{t('fees.between', { a: e(s.free_below), b: e(s.mid_from) })}</td><td>{e(s.low_fee)}</td></tr>
          <tr><td>{t('fees.between', { a: e(s.mid_from), b: e(s.high_from) })}</td><td>{e(s.mid_fee)}</td></tr>
          <tr><td>{t('fees.over', { a: e(s.high_from) })}</td><td>{e(s.high_fee)}</td></tr>
          <tr><td>⭐ {t('fees.featured')}</td><td>{t('fees.featuredValue', { fee: e(s.featured_fee), days: s.featured_days })}</td></tr>
        </tbody>
      </table>
      <p className="fee-note">{t('fees.noCommission')}</p>
    </section>
  )
}

/** The publishing terms the seller must accept (also shown on /advertise). */
export function SellTerms({ s }: { s: MarketSettings }) {
  const t = useT()
  const lang = useLang()
  const v = { free: euro(s.free_below, lang), low: euro(s.low_fee, lang), midFrom: euro(s.mid_from, lang), mid: euro(s.mid_fee, lang), high: euro(s.high_fee, lang), from: euro(s.high_from, lang),
    feat: euro(s.featured_fee, lang), days: s.featured_days }
  return (
    <section className="card" id="terms">
      <h2 className="section-title" style={{ marginTop: 0 }}>📜 {t('sellTerms.title')}</h2>
      <ol className="terms-list">
        {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => <li key={i}>{t(`sellTerms.t${i}`, v)}</li>)}
      </ol>
      <p className="fee-note">{t('sellTerms.version', { v: s.terms_version })}</p>
    </section>
  )
}

/** «أعلن معنا»: Bruno video, in-app ad (1/2/4 weeks), the full package and the shop subscription.
 *  Prices from market_settings. Contact only, no payment in the app. */
export function AdPackages({ s }: { s: MarketSettings }) {
  const t = useT()
  const lang = useLang()
  const e = (n: number) => euro(n, lang)
  const save = s.sub_month_fee * 3 - s.sub_3month_fee
  return (
    <section className="ad-packages">
      <div className="card ad-package">
        <span className="ad-package__icon" aria-hidden>🐻</span>
        <h2 className="ad-package__title">{t('adPkg.videoTitle')}</h2>
        <p className="ad-package__price">{e(s.ad_video_fee)} <small>{t('adPkg.once')}</small></p>
        <ul className="ad-package__list"><li>{t('adPkg.video1')}</li><li>{t('adPkg.video2')}</li></ul>
      </div>
      <div className="card ad-package">
        <span className="ad-package__icon" aria-hidden>📣</span>
        <h2 className="ad-package__title">{t('adPkg.appTitle')}</h2>
        <table className="fee-table">
          <tbody>
            <tr><td>{t('adPkg.week1')}</td><td>{e(s.ad_week1_fee)}</td></tr>
            <tr><td>{t('adPkg.week2')}</td><td>{e(s.ad_week2_fee)}</td></tr>
            <tr><td>{t('adPkg.week4')}</td><td>{e(s.ad_week4_fee)}</td></tr>
          </tbody>
        </table>
        <p className="fee-note" style={{ margin: 0 }}>{t('adPkg.app1')}</p>
      </div>
      <div className="card ad-package ad-package--main">
        <span className="ad-package__badge">{t('adPkg.best')}</span>
        <span className="ad-package__icon" aria-hidden>🎬</span>
        <h2 className="ad-package__title">{t('adPkg.bundleTitle')}</h2>
        <p className="ad-package__price">{e(s.ad_bundle_fee)} <small className="ad-package__was">{e(s.ad_video_fee + s.ad_week4_fee)}</small></p>
        <ul className="ad-package__list"><li>{t('adPkg.bundle1')}</li><li>{t('adPkg.bundle2')}</li></ul>
      </div>
      <div className="card ad-package">
        <span className="ad-package__icon" aria-hidden>🐾</span>
        <h2 className="ad-package__title">{t('adPkg.pickTitle')}</h2>
        <p className="ad-package__price">{e(s.bruno_pick_fee)} <small>{t('adPkg.perWeek')}</small></p>
        <ul className="ad-package__list"><li>{t('adPkg.pick1')}</li><li>{t('adPkg.pick2')}</li></ul>
      </div>
      <div className="card ad-package">
        <span className="ad-package__icon" aria-hidden>⭐</span>
        <h2 className="ad-package__title">{t('adPkg.subTitle')}</h2>
        <table className="fee-table">
          <tbody>
            <tr><td>{t('adPkg.subMonth')}</td><td>{e(s.sub_month_fee)}</td></tr>
            <tr><td>{t('adPkg.sub3')}{save > 0 && <> <span className="badge badge--featured">{t('adPkg.save', { x: e(save) })}</span></>}</td><td>{e(s.sub_3month_fee)}</td></tr>
          </tbody>
        </table>
        <p className="fee-note" style={{ margin: 0 }}>{t('adPkg.sub1')}</p>
      </div>
      <p className="fee-note" style={{ gridColumn: '1 / -1' }}>{t('adPkg.note')}</p>
    </section>
  )
}
