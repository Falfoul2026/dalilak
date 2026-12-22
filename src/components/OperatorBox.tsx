import { OPERATOR } from '../data/operator'
import { useT } from '../i18n'

/** Who runs Dalilak and how to reach them (privacy, terms, contact page). Empty details are not shown. */
export function OperatorBox() {
  const t = useT()
  const rows = [
    [t('legal.opName'), OPERATOR.name], [t('legal.opAddress'), OPERATOR.address],
    [t('legal.opCompany'), OPERATOR.companyNumber], [t('legal.opVat'), OPERATOR.vat],
  ].filter(([, v]) => v)
  return (
    <section className="card stack">
      <h2 className="section-title" style={{ margin: 0 }}>{t('legal.operatorTitle')}</h2>
      <p style={{ margin: 0 }}>{t('legal.operatorIntro')}</p>
      <dl className="details" style={{ margin: 0 }}>
        {rows.map(([k, v]) => <div key={k} className="details__row"><dt>{k}</dt><dd dir="auto">{v}</dd></div>)}
        <div className="details__row"><dt>{t('legal.opEmail')}</dt><dd><a href={`mailto:${OPERATOR.email}`} dir="ltr">{OPERATOR.email}</a></dd></div>
      </dl>
    </section>
  )
}
