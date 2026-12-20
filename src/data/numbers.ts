// «أرقام مهمة»: Belgian emergency and help numbers (checked on be.brussels, police.be – Dec 2026).
import type { Lang } from '../i18n/langs'

export interface HelpNumber { tel: string; label: Record<Lang, string>; note?: Record<Lang, string>; urgent?: boolean }

export const NUMBERS: HelpNumber[] = [
  { tel: '112', urgent: true, label: { ar: 'الطوارئ: إسعاف وإطفاء', fr: 'Urgences : ambulance et pompiers', nl: 'Noodnummer: ziekenwagen en brandweer', en: 'Emergency: ambulance and fire' },
    note: { ar: 'مجاني، من أي تلفون، بكل أوروبا', fr: 'Gratuit, depuis tout téléphone, dans toute l’Europe', nl: 'Gratis, vanaf elke telefoon, in heel Europa', en: 'Free, from any phone, all over Europe' } },
  { tel: '101', urgent: true, label: { ar: 'الشرطة (حالة طارئة)', fr: 'Police (urgence)', nl: 'Politie (dringend)', en: 'Police (emergency)' } },
  { tel: '1733', label: { ar: 'طبيب مناوب (بالليل وآخر الأسبوع)', fr: 'Médecin de garde (soir et week-end)', nl: 'Huisarts van wacht (avond en weekend)', en: 'Doctor on duty (evenings and weekends)' } },
  { tel: '070245245', label: { ar: 'مركز السموم (تسمم، أدوية، منظفات)', fr: 'Centre Antipoisons', nl: 'Antigifcentrum', en: 'Poison centre' } },
  { tel: '090399000', label: { ar: 'الصيدلية المناوبة', fr: 'Pharmacie de garde', nl: 'Apotheek van wacht', en: 'Pharmacy on duty' },
    note: { ar: 'مكالمة مدفوعة (1.50 € بالدقيقة). أو شوف pharmacie.be ببلاش', fr: 'Appel payant (1,50 €/min). Ou gratuitement sur pharmacie.be', nl: 'Betalend nummer (€1,50/min). Of gratis op apotheek.be', en: 'Paid call (€1.50/min). Or free on pharmacie.be' } },
  { tel: '105', label: { ar: 'الصليب الأحمر', fr: 'Croix-Rouge', nl: 'Rode Kruis', en: 'Red Cross' } },
  { tel: '116000', label: { ar: 'Child Focus: ولد مفقود', fr: 'Child Focus : enfant disparu', nl: 'Child Focus: vermist kind', en: 'Child Focus: missing child' } },
  { tel: '107', label: { ar: 'خط الدعم النفسي (بالفرنسي)', fr: 'Télé-Accueil (écoute)', nl: 'Télé-Accueil (Franstalig)', en: 'Télé-Accueil listening line (French)' } },
  { tel: '106', label: { ar: 'خط الدعم النفسي (بالهولندي)', fr: 'Tele-Onthaal (néerlandophone)', nl: 'Tele-Onthaal', en: 'Tele-Onthaal listening line (Dutch)' } },
  { tel: '080032123', label: { ar: 'الوقاية من الانتحار (بالفرنسي، مجاني)', fr: 'Centre de prévention du suicide', nl: 'Zelfmoordpreventie (Franstalig)', en: 'Suicide prevention (French, free)' } },
  { tel: '1813', label: { ar: 'الوقاية من الانتحار (بالهولندي)', fr: 'Zelfmoordlijn (néerlandophone)', nl: 'Zelfmoordlijn', en: 'Suicide prevention (Dutch)' } },
  { tel: '080019400', label: { ar: 'ريحة غاز (بروكسل، Sibelga)', fr: 'Odeur de gaz (Bruxelles, Sibelga)', nl: 'Gasgeur (Brussel, Sibelga)', en: 'Gas smell (Brussels, Sibelga)' } },
  { tel: '078170170', label: { ar: 'Card Stop: إيقاف بطاقة بنك ضايعة أو مسروقة', fr: 'Card Stop : carte bancaire perdue ou volée', nl: 'Card Stop: bankkaart verloren of gestolen', en: 'Card Stop: lost or stolen bank card' } },
]

/** Embassies: opened as a map search (addresses and phone numbers stay current on the map). */
export const EMBASSIES: { q: string; name: Record<Lang, string> }[] = [
  ['Maroc', 'المغرب', 'Maroc', 'Marokko', 'Morocco'], ['Algérie', 'الجزائر', 'Algérie', 'Algerije', 'Algeria'],
  ['Tunisie', 'تونس', 'Tunisie', 'Tunesië', 'Tunisia'], ['Égypte', 'مصر', 'Égypte', 'Egypte', 'Egypt'],
  ['Liban', 'لبنان', 'Liban', 'Libanon', 'Lebanon'], ['Jordanie', 'الأردن', 'Jordanie', 'Jordanië', 'Jordan'],
  ['Syrie', 'سوريا', 'Syrie', 'Syrië', 'Syria'], ['Irak', 'العراق', 'Irak', 'Irak', 'Iraq'],
  ['Palestine', 'فلسطين', 'Palestine', 'Palestina', 'Palestine'], ['Arabie saoudite', 'السعودية', 'Arabie saoudite', 'Saudi-Arabië', 'Saudi Arabia'],
  ['Émirats arabes unis', 'الإمارات', 'Émirats arabes unis', 'Verenigde Arabische Emiraten', 'United Arab Emirates'], ['Koweït', 'الكويت', 'Koweït', 'Koeweit', 'Kuwait'],
  ['Qatar', 'قطر', 'Qatar', 'Qatar', 'Qatar'], ['Libye', 'ليبيا', 'Libye', 'Libië', 'Libya'],
  ['Soudan', 'السودان', 'Soudan', 'Soedan', 'Sudan'], ['Yémen', 'اليمن', 'Yémen', 'Jemen', 'Yemen'],
].map(([q, ar, fr, nl, en]) => ({ q, name: { ar, fr, nl, en } }))

export const embassyMapUrl = (q: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`Ambassade ${q} Bruxelles`)}`

/** As written in Belgium: 070 245 245, 0800 32 123, 0903 99 000; short numbers unchanged. */
export const formatTel = (tel: string) =>
  tel.length < 6 ? tel : tel.length === 6 ? tel.replace(/^(\d{3})(\d{3})$/, '$1 $2') : /^0[89]0[0-9]/.test(tel) ? tel.replace(/^(\d{4})(\d{2})(\d{3})$/, '$1 $2 $3') : tel.replace(/^(\d{3})(\d{3})(\d{3})$/, '$1 $2 $3')
