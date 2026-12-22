// Same slugs and order as the `provinces` table (migrations 0005 and 0027). Regions outside Belgium carry the country
// code in front ("nl-limburg"), the biggest Arab communities first.
import type { CountryCode } from './countries'

export const LAUNCH_PROVINCE_SLUGS = ['brussels', 'antwerp', 'liege'] as const
export const OTHER_PROVINCE_SLUGS = [
  'flemish-brabant', 'walloon-brabant', 'east-flanders', 'west-flanders', 'limburg', 'hainaut', 'namur', 'luxembourg',
] as const

/** The regions of every country, in the order of the filter. */
export const REGIONS: Record<CountryCode, readonly string[]> = {
  BE: [...LAUNCH_PROVINCE_SLUGS, ...OTHER_PROVINCE_SLUGS],
  FR: [
    'fr-ile-de-france', 'fr-provence-alpes-cote-dazur', 'fr-auvergne-rhone-alpes', 'fr-hauts-de-france',
    'fr-occitanie', 'fr-grand-est', 'fr-nouvelle-aquitaine', 'fr-pays-de-la-loire', 'fr-normandie', 'fr-bretagne',
    'fr-centre-val-de-loire', 'fr-bourgogne-franche-comte', 'fr-corse',
  ],
  DE: [
    'de-berlin', 'de-nordrhein-westfalen', 'de-hessen', 'de-hamburg', 'de-bayern', 'de-baden-wuerttemberg',
    'de-niedersachsen', 'de-bremen', 'de-sachsen', 'de-rheinland-pfalz', 'de-schleswig-holstein', 'de-saarland',
    'de-brandenburg', 'de-sachsen-anhalt', 'de-thueringen', 'de-mecklenburg-vorpommern',
  ],
  NL: [
    'nl-noord-holland', 'nl-zuid-holland', 'nl-utrecht', 'nl-noord-brabant', 'nl-gelderland', 'nl-limburg',
    'nl-overijssel', 'nl-flevoland', 'nl-groningen', 'nl-friesland', 'nl-drenthe', 'nl-zeeland',
  ],
  ES: [
    'es-madrid', 'es-cataluna', 'es-andalucia', 'es-valencia', 'es-murcia', 'es-pais-vasco', 'es-canarias',
    'es-baleares', 'es-aragon', 'es-castilla-la-mancha', 'es-castilla-y-leon', 'es-galicia', 'es-navarra',
    'es-asturias', 'es-cantabria', 'es-extremadura', 'es-la-rioja', 'es-ceuta', 'es-melilla',
  ],
  IT: [
    'it-lombardia', 'it-lazio', 'it-piemonte', 'it-emilia-romagna', 'it-veneto', 'it-toscana', 'it-campania',
    'it-liguria', 'it-sicilia', 'it-puglia', 'it-friuli-venezia-giulia', 'it-trentino-alto-adige', 'it-marche',
    'it-umbria', 'it-abruzzo', 'it-calabria', 'it-sardegna', 'it-basilicata', 'it-molise', 'it-valle-daosta',
  ],
}

const COUNTRY_OF = new Map(Object.entries(REGIONS).flatMap(([c, slugs]) => slugs.map((s) => [s, c as CountryCode] as const)))

/** The country of a region, or null for something that is not a region (an unknown place as written). */
export const countryOfRegion = (slug: string | null | undefined): CountryCode | null => (slug && COUNTRY_OF.get(slug)) || null
