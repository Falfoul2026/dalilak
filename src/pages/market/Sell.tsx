import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Head } from 'vite-react-ssg'
import { useLang, useT } from '../../i18n'
import { backArrow } from '../../lib/format'
import { localePath } from '../../i18n/langs'
import { ContactForm } from '../../components/ContactForm'
import { ShopSalePackage } from '../../components/ShopSalePackage'
import { FeeTable, SellTerms, useMarketSettings } from '../../components/FeeTable'
import { euro, feeFor, parsePrice } from '../../lib/fees'

/** Sellers send their details to Yousef (form); he posts the ad after the fee is paid.
 *  The price list and terms are shown first and must be accepted (stored with the request). */
export function Component() {
  return <SellPage />
}

/** The same form for a business for sale, with the section already chosen and the optional video. */
export function SellShop() {
  return <SellPage shop />
}

function SellPage({ shop = false }: { shop?: boolean }) {
  const t = useT()
  const lang = useLang()
  const s = useMarketSettings()
  const [price, setPrice] = useState<number | null>(null)
  const [boost, setBoost] = useState(false)
  const [video, setVideo] = useState(false)
  const k = shop ? 'shopSale' : 'market'
  const fee = feeFor(price, s)
  const total = fee + (boost ? s.featured_fee : 0) + (video ? s.ad_video_fee : 0)
  const onInput = (e: React.FormEvent<HTMLDivElement>) => {
    const el = e.target as HTMLInputElement
    if (el.name === 'price') setPrice(parsePrice(el.value))
    if (el.name === 'boost') setBoost(el.checked)
    if (el.name === 'saleVideo') setVideo(el.checked)
    if (el.name === 'sellCategory' && el.value !== 'business') setVideo(false) // the video is offered for businesses only
  }
  return (
    <section className="stack">
      <Head>
        <title>{`${t(`${k}.sellTitle`)} | ${t('app.name')}`}</title>
        <meta name="description" content={t(`${k}.sellIntro`)} />
      </Head>
      <Link to={localePath(lang, shop ? '/shops-for-sale' : '/market')}>{backArrow(lang)} {t(`${k}.back`)}</Link>
      <h1 className="page-title" style={{ marginTop: 0 }}>{t(`${k}.sellTitle`)}</h1>
      <p style={{ margin: 0 }}>{t(`${k}.sellIntro`)}</p>
      {shop && <ShopSalePackage />}
      <FeeTable s={s} />
      <SellTerms s={s} />
      <div className="card">{t('market.sellSteps')}</div>
      <div onInput={onInput} onChange={onInput}>
        <ContactForm kind="sell" defaults={shop ? { sellCategory: 'business' } : undefined} extra={
          <div className="fee-live" role="status">
            {price === null ? t('fees.enterPrice') : total === 0 ? t('fees.yourFeeFree') : t('fees.yourFee', { fee: euro(total, lang) })}
            {total > 0 && <p className="fee-note" style={{ fontWeight: 400 }}>{t('fees.payHint')}</p>}
          </div>
        } />
      </div>
    </section>
  )
}

export default Component
