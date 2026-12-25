// «أرقام مهمة»: Belgian emergency and help numbers (checked on be.brussels, police.be – Dec 2026).
import type { Lang } from '../i18n/langs'

export interface HelpNumber { tel: string; label: Record<Lang, string>; note?: Record<Lang, string>; urgent?: boolean }

export const NUMBERS: HelpNumber[] = [
  { tel: '112', urgent: true, label: { ar: 'الطوارئ: إسعاف وإطفاء', fr: 'Urgences : ambulance et pompiers', nl: 'Noodnummer: ziekenwagen en brandweer', en: 'Emergency: ambulance and fire', de: 'Notruf: Rettungswagen und Feuerwehr', es: 'Emergencias: ambulancia y bomberos', it: 'Emergenza: ambulanza e pompieri' },
    note: { ar: 'مجاني، من أي تلفون، بكل أوروبا', fr: 'Gratuit, depuis tout téléphone, dans toute l’Europe', nl: 'Gratis, vanaf elke telefoon, in heel Europa', en: 'Free, from any phone, all over Europe', de: 'Kostenlos, von jedem Telefon, in ganz Europa', es: 'Gratis, desde cualquier teléfono, en toda Europa', it: 'Gratis, da qualsiasi telefono, in tutta Europa' } },
  { tel: '101', urgent: true, label: { ar: 'الشرطة (حالة طارئة)', fr: 'Police (urgence)', nl: 'Politie (dringend)', en: 'Police (emergency)', de: 'Polizei (Notfall)', es: 'Policía (urgencia)', it: 'Polizia (emergenza)' } },
  { tel: '1733', label: { ar: 'طبيب مناوب (بالليل وآخر الأسبوع)', fr: 'Médecin de garde (soir et week-end)', nl: 'Huisarts van wacht (avond en weekend)', en: 'Doctor on duty (evenings and weekends)', de: 'Ärztlicher Bereitschaftsdienst (abends und am Wochenende)', es: 'Médico de guardia (noches y fines de semana)', it: 'Guardia medica (sera e fine settimana)' } },
  { tel: '070245245', label: { ar: 'مركز السموم (تسمم، أدوية، منظفات)', fr: 'Centre Antipoisons', nl: 'Antigifcentrum', en: 'Poison centre', de: 'Giftnotruf', es: 'Centro de toxicología', it: 'Centro antiveleni' } },
  { tel: '090399000', label: { ar: 'الصيدلية المناوبة', fr: 'Pharmacie de garde', nl: 'Apotheek van wacht', en: 'Pharmacy on duty', de: 'Notapotheke', es: 'Farmacia de guardia', it: 'Farmacia di turno' },
    note: { ar: 'مكالمة مدفوعة (1.50 € بالدقيقة). أو شوف pharmacie.be ببلاش', fr: 'Appel payant (1,50 €/min). Ou gratuitement sur pharmacie.be', nl: 'Betalend nummer (€1,50/min). Of gratis op apotheek.be', en: 'Paid call (€1.50/min). Or free on pharmacie.be', de: 'Kostenpflichtig (1,50 €/Min.). Oder kostenlos auf pharmacie.be', es: 'Llamada de pago (1,50 €/min). O gratis en pharmacie.be', it: 'Chiamata a pagamento (1,50 €/min). Oppure gratis su pharmacie.be' } },
  { tel: '105', label: { ar: 'الصليب الأحمر', fr: 'Croix-Rouge', nl: 'Rode Kruis', en: 'Red Cross', de: 'Rotes Kreuz', es: 'Cruz Roja', it: 'Croce Rossa' } },
  { tel: '116000', label: { ar: 'Child Focus: ولد مفقود', fr: 'Child Focus : enfant disparu', nl: 'Child Focus: vermist kind', en: 'Child Focus: missing child', de: 'Child Focus: vermisstes Kind', es: 'Child Focus: menor desaparecido', it: 'Child Focus: minore scomparso' } },
  { tel: '107', label: { ar: 'خط الدعم النفسي (بالفرنسي)', fr: 'Télé-Accueil (écoute)', nl: 'Télé-Accueil (Franstalig)', en: 'Télé-Accueil listening line (French)', de: 'Télé-Accueil, Telefonseelsorge (Französisch)', es: 'Télé-Accueil, teléfono de escucha (en francés)', it: 'Télé-Accueil, linea di ascolto (in francese)' } },
  { tel: '106', label: { ar: 'خط الدعم النفسي (بالهولندي)', fr: 'Tele-Onthaal (néerlandophone)', nl: 'Tele-Onthaal', en: 'Tele-Onthaal listening line (Dutch)', de: 'Tele-Onthaal, Telefonseelsorge (Niederländisch)', es: 'Tele-Onthaal, teléfono de escucha (en neerlandés)', it: 'Tele-Onthaal, linea di ascolto (in olandese)' } },
  { tel: '080032123', label: { ar: 'الوقاية من الانتحار (بالفرنسي، مجاني)', fr: 'Centre de prévention du suicide', nl: 'Zelfmoordpreventie (Franstalig)', en: 'Suicide prevention (French, free)', de: 'Suizidprävention (Französisch, kostenlos)', es: 'Prevención del suicidio (en francés, gratis)', it: 'Prevenzione del suicidio (in francese, gratis)' } },
  { tel: '1813', label: { ar: 'الوقاية من الانتحار (بالهولندي)', fr: 'Zelfmoordlijn (néerlandophone)', nl: 'Zelfmoordlijn', en: 'Suicide prevention (Dutch)', de: 'Suizidprävention (Niederländisch)', es: 'Prevención del suicidio (en neerlandés)', it: 'Prevenzione del suicidio (in olandese)' } },
  { tel: '080019400', label: { ar: 'ريحة غاز (بروكسل، Sibelga)', fr: 'Odeur de gaz (Bruxelles, Sibelga)', nl: 'Gasgeur (Brussel, Sibelga)', en: 'Gas smell (Brussels, Sibelga)', de: 'Gasgeruch (Brüssel, Sibelga)', es: 'Olor a gas (Bruselas, Sibelga)', it: 'Odore di gas (Bruxelles, Sibelga)' } },
  { tel: '078170170', label: { ar: 'Card Stop: إيقاف بطاقة بنك ضايعة أو مسروقة', fr: 'Card Stop : carte bancaire perdue ou volée', nl: 'Card Stop: bankkaart verloren of gestolen', en: 'Card Stop: lost or stolen bank card', de: 'Card Stop: verlorene oder gestohlene Bankkarte', es: 'Card Stop: tarjeta bancaria perdida o robada', it: 'Card Stop: carta bancaria smarrita o rubata' } },
]

/** Embassies: opened as a map search (addresses and phone numbers stay current on the map). */
export const EMBASSIES: { q: string; name: Record<Lang, string> }[] = [
  ['Maroc', 'المغرب', 'Maroc', 'Marokko', 'Morocco', 'Marokko', 'Marruecos', 'Marocco'], ['Algérie', 'الجزائر', 'Algérie', 'Algerije', 'Algeria', 'Algerien', 'Argelia', 'Algeria'],
  ['Tunisie', 'تونس', 'Tunisie', 'Tunesië', 'Tunisia', 'Tunesien', 'Túnez', 'Tunisia'], ['Égypte', 'مصر', 'Égypte', 'Egypte', 'Egypt', 'Ägypten', 'Egipto', 'Egitto'],
  ['Liban', 'لبنان', 'Liban', 'Libanon', 'Lebanon', 'Libanon', 'Líbano', 'Libano'], ['Jordanie', 'الأردن', 'Jordanie', 'Jordanië', 'Jordan', 'Jordanien', 'Jordania', 'Giordania'],
  ['Syrie', 'سوريا', 'Syrie', 'Syrië', 'Syria', 'Syrien', 'Siria', 'Siria'], ['Irak', 'العراق', 'Irak', 'Irak', 'Iraq', 'Irak', 'Irak', 'Iraq'],
  ['Palestine', 'فلسطين', 'Palestine', 'Palestina', 'Palestine', 'Palästina', 'Palestina', 'Palestina'], ['Arabie saoudite', 'السعودية', 'Arabie saoudite', 'Saudi-Arabië', 'Saudi Arabia', 'Saudi-Arabien', 'Arabia Saudí', 'Arabia Saudita'],
  ['Émirats arabes unis', 'الإمارات', 'Émirats arabes unis', 'Verenigde Arabische Emiraten', 'United Arab Emirates', 'Vereinigte Arabische Emirate', 'Emiratos Árabes Unidos', 'Emirati Arabi Uniti'], ['Koweït', 'الكويت', 'Koweït', 'Koeweit', 'Kuwait', 'Kuwait', 'Kuwait', 'Kuwait'],
  ['Qatar', 'قطر', 'Qatar', 'Qatar', 'Qatar', 'Katar', 'Catar', 'Qatar'], ['Libye', 'ليبيا', 'Libye', 'Libië', 'Libya', 'Libyen', 'Libia', 'Libia'],
  ['Soudan', 'السودان', 'Soudan', 'Soedan', 'Sudan', 'Sudan', 'Sudán', 'Sudan'], ['Yémen', 'اليمن', 'Yémen', 'Jemen', 'Yemen', 'Jemen', 'Yemen', 'Yemen'],
].map(([q, ar, fr, nl, en, de, es, it]) => ({ q, name: { ar, fr, nl, en, de, es, it } }))

export const embassyMapUrl = (q: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`Ambassade ${q} Bruxelles`)}`

/** As written in Belgium: 070 245 245, 0800 32 123, 0903 99 000; short numbers unchanged. */
export const formatTel = (tel: string) =>
  tel.length < 6 ? tel : tel.length === 6 ? tel.replace(/^(\d{3})(\d{3})$/, '$1 $2') : /^0[89]0[0-9]/.test(tel) ? tel.replace(/^(\d{4})(\d{2})(\d{3})$/, '$1 $2 $3') : tel.replace(/^(\d{3})(\d{3})(\d{3})$/, '$1 $2 $3')
