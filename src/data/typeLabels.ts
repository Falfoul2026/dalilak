// Translations of the Arabic business-type labels found in the data (`t`).
// Unknown labels fall back to the Arabic text.
import type { Lang } from '../i18n/langs'

type Tr = Record<Exclude<Lang, 'ar'>, string>

export const TYPE_LABELS: Record<string, Tr> = {
  'مسجد': { fr: 'Mosquée', nl: 'Moskee', en: 'Mosque', de: 'Moschee', es: 'Mezquita', it: 'Moschea' },
  'ملحمة': { fr: 'Boucherie halal', nl: 'Halal slagerij', en: 'Halal butcher', de: 'Halal-Metzgerei', es: 'Carnicería halal', it: 'Macelleria halal' },
  'محامي': { fr: 'Avocat', nl: 'Advocaat', en: 'Lawyer', de: 'Anwalt', es: 'Abogado', it: 'Avvocato' },
  'مطعم': { fr: 'Restaurant', nl: 'Restaurant', en: 'Restaurant', de: 'Restaurant', es: 'Restaurante', it: 'Ristorante' },
  'ملابس وقفاطين': { fr: 'Vêtements et caftans', nl: 'Kleding en kaftans', en: 'Clothing & kaftans', de: 'Kleidung und Kaftane', es: 'Ropa y caftanes', it: 'Abbigliamento e caftani' },
  'حلويات': { fr: 'Pâtisserie orientale', nl: 'Oosterse patisserie', en: 'Middle Eastern sweets', de: 'Orientalische Süßwaren', es: 'Dulces orientales', it: 'Dolci orientali' },
  'جمعية': { fr: 'Association', nl: 'Vereniging', en: 'Association', de: 'Verein', es: 'Asociación', it: 'Associazione' },
  'مطعم لبناني': { fr: 'Restaurant libanais', nl: 'Libanees restaurant', en: 'Lebanese restaurant', de: 'Libanesisches Restaurant', es: 'Restaurante libanés', it: 'Ristorante libanese' },
  'طبيب عام': { fr: 'Médecin généraliste', nl: 'Huisarts', en: 'General practitioner', de: 'Hausarzt', es: 'Médico de cabecera', it: 'Medico di base' },
  'سوبرماركت': { fr: 'Supermarché', nl: 'Supermarkt', en: 'Supermarket', de: 'Supermarkt', es: 'Supermercado', it: 'Supermercato' },
  'مطعم سوري': { fr: 'Restaurant syrien', nl: 'Syrisch restaurant', en: 'Syrian restaurant', de: 'Syrisches Restaurant', es: 'Restaurante sirio', it: 'Ristorante siriano' },
  'حلاقة': { fr: 'Coiffeur / barbier', nl: 'Kapper / barbier', en: 'Barber', de: 'Friseur / Barbier', es: 'Peluquería / barbería', it: 'Parrucchiere / barbiere' },
  'طبيب أسنان': { fr: 'Dentiste', nl: 'Tandarts', en: 'Dentist', de: 'Zahnarzt', es: 'Dentista', it: 'Dentista' },
  'سفر وتحويل': { fr: 'Voyages et transferts d’argent', nl: 'Reizen en geldtransfers', en: 'Travel & money transfer', de: 'Reisen und Geldtransfer', es: 'Viajes y envío de dinero', it: 'Viaggi e invio denaro' },
  'أخصائي نفسي': { fr: 'Psychologue', nl: 'Psycholoog', en: 'Psychologist', de: 'Psychologe', es: 'Psicólogo', it: 'Psicologo' },
  'مترجم': { fr: 'Traducteur', nl: 'Vertaler', en: 'Translator', de: 'Übersetzer', es: 'Traductor', it: 'Traduttore' },
  'جمعية أو مدرسة': { fr: 'Association ou école', nl: 'Vereniging of school', en: 'Association or school', de: 'Verein oder Schule', es: 'Asociación o escuela', it: 'Associazione o scuola' },
  'نساء وأطفال': { fr: 'Femmes et enfants', nl: 'Vrouwen en kinderen', en: 'Women & children', de: 'Damen und Kinder', es: 'Mujeres y niños', it: 'Donne e bambini' },
  'بقالة': { fr: 'Épicerie', nl: 'Kruidenier', en: 'Grocery', de: 'Lebensmittelladen', es: 'Tienda de alimentación', it: 'Alimentari' },
  'مطعم أردني': { fr: 'Restaurant jordanien', nl: 'Jordaans restaurant', en: 'Jordanian restaurant', de: 'Jordanisches Restaurant', es: 'Restaurante jordano', it: 'Ristorante giordano' },
  'محل': { fr: 'Commerce', nl: 'Winkel', en: 'Shop', de: 'Geschäft', es: 'Tienda', it: 'Negozio' },
  'مشاوي': { fr: 'Grillades', nl: 'Grill', en: 'Grill', de: 'Grillgerichte', es: 'Parrilla', it: 'Griglieria' },
  'محاسب': { fr: 'Comptable', nl: 'Boekhouder', en: 'Accountant', de: 'Buchhalter', es: 'Contable', it: 'Contabile' },
  'مطعم لحوم مدخنة وحلال': { fr: 'Viandes fumées halal', nl: 'Halal gerookt vlees', en: 'Halal smokehouse', de: 'Halal-Räucherfleisch', es: 'Carnes ahumadas halal', it: 'Carni affumicate halal' },
}

export function typeLabel(label: string | null | undefined, lang: Lang): string {
  if (!label) return ''
  if (lang === 'ar') return label
  return TYPE_LABELS[label]?.[lang] ?? label
}
