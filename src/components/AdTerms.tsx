import { PRICES_INCLUDE_TAX } from '../data/operator'
import { useT } from '../i18n'

/** Terms of paid ads and subscriptions: tax, invoice, duration, renewal, cancellation (on /advertise and in the terms). */
export function AdTerms() {
  const t = useT()
  return (
    <section className="card" id="ad-terms">
      <h2 className="section-title" style={{ marginTop: 0 }}>📜 {t('adTerms.title')}</h2>
      <ol className="terms-list">
        <li>{t(PRICES_INCLUDE_TAX ? 'adTerms.taxIncluded' : 'adTerms.taxExcluded')}</li>
        {[1, 2, 3, 4, 5, 6, 7].map((i) => <li key={i}>{t(`adTerms.t${i}`)}</li>)}
      </ol>
    </section>
  )
}
