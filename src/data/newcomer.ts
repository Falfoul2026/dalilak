// «وصلت جديد؟»: the first steps for a newcomer in Belgium, in order, in four languages (de/es/it readers get English, `guideLang`). Each step links to the
// app's own pages (paperwork guides, categories, housing, jobs…). General information only: rules change, so the
// page reminds people to check with their commune. Keep the same steps in every language.
import type { GuideLang } from '../i18n/langs'
import type { BrunoPage } from '../lib/askBruno'

export type NewcomerLink =
  | { kind: 'page'; page: BrunoPage }
  | { kind: 'cat'; cat: string }
  | { kind: 'guide'; slug: string }

export interface NewcomerStep {
  id: string
  icon: string
  title: Record<GuideLang, string>
  text: Record<GuideLang, string>
  links: NewcomerLink[]
}

export const NEWCOMER_STEPS: NewcomerStep[] = [
  {
    id: 'housing', icon: '🏠',
    title: { ar: 'لاقي سكن', fr: 'Trouver un logement', nl: 'Een woning vinden', en: 'Find a home' },
    text: {
      ar: 'دوّر على غرفة أو شقة. قبل ما تدفع أي شي شوف البيت بعينك، ووقّع عقد إيجار مكتوب، وخلّي الضمانة (garantie locative) بحساب بنكي مجمّد باسمك.',
      fr: 'Cherche une chambre ou un appartement. Avant de payer quoi que ce soit, visite le logement, signe un bail écrit et place la garantie locative sur un compte bloqué à ton nom.',
      nl: 'Zoek een kamer of appartement. Betaal niets voor je de woning gezien hebt, teken een schriftelijk huurcontract en zet de huurwaarborg op een geblokkeerde rekening op jouw naam.',
      en: 'Look for a room or a flat. Before paying anything, visit it, sign a written lease and put the rental deposit on a blocked bank account in your name.',
    },
    links: [{ kind: 'page', page: 'housing' }],
  },
  {
    id: 'commune', icon: '🏛️',
    title: { ar: 'سجّل بالبلدية', fr: 'S’inscrire à la commune', nl: 'Inschrijven bij de gemeente', en: 'Register at the commune' },
    text: {
      ar: 'أول ما تسكن بعنوانك روح سجّله بالبلدية (خلال 8 أيام شغل). البوليس بيمرق يتأكد إنك ساكن فيه. هاد الأساس لكل شي بعدين.',
      fr: 'Dès que tu habites à ton adresse, déclare-la à la commune (dans les 8 jours ouvrables). La police passe vérifier. C’est la base de tout le reste.',
      nl: 'Zodra je op je adres woont, geef je het aan bij de gemeente (binnen 8 werkdagen). De wijkagent komt het controleren. Alles begint hiermee.',
      en: 'As soon as you live at your address, declare it at the commune (within 8 working days). The police will check you live there. Everything else depends on it.',
    },
    links: [{ kind: 'guide', slug: 'commune' }, { kind: 'cat', cat: 'legal' }],
  },
  {
    id: 'bank', icon: '🏦',
    title: { ar: 'افتح حساب بنك', fr: 'Ouvrir un compte bancaire', nl: 'Een bankrekening openen', en: 'Open a bank account' },
    text: {
      ar: 'بتحتاج جواز السفر أو بطاقة الإقامة وعنوانك. إذا البنوك رفضت، إلك حق بالقانون بحساب أساسي (service bancaire de base / basisbankdienst).',
      fr: 'Il te faut ton passeport ou ton titre de séjour et ton adresse. Si les banques refusent, la loi te donne droit au service bancaire de base.',
      nl: 'Je hebt je paspoort of verblijfskaart en je adres nodig. Weigeren de banken, dan heb je wettelijk recht op de basisbankdienst.',
      en: 'You need your passport or residence card and your address. If banks refuse, the law gives you the right to a basic bank account (service bancaire de base).',
    },
    links: [],
  },
  {
    id: 'mutuelle', icon: '🩺',
    title: { ar: 'سجّل بالتأمين الصحي', fr: 'S’affilier à une mutuelle', nl: 'Aansluiten bij een ziekenfonds', en: 'Join a health insurance fund' },
    text: {
      ar: 'اختار تأمين صحي (mutuelle / ziekenfonds) وسجّل فيه، حتى ترجعلك مصاري الدكتور والدوا. بعدها لاقي طبيب عائلة بيحكي لغتك.',
      fr: 'Choisis une mutuelle et affilie-toi pour être remboursé chez le médecin et à la pharmacie. Trouve ensuite un médecin de famille qui parle ta langue.',
      nl: 'Kies een ziekenfonds en sluit je aan, zodat dokter en medicijnen terugbetaald worden. Zoek daarna een huisarts die jouw taal spreekt.',
      en: 'Choose a health insurance fund (mutuelle / ziekenfonds) and join it so doctor and medicine costs are refunded. Then find a family doctor who speaks your language.',
    },
    links: [{ kind: 'guide', slug: 'mutuelle' }, { kind: 'cat', cat: 'doc' }],
  },
  {
    id: 'cpas', icon: '🤝',
    title: { ar: 'إذا بتحتاج مساعدة', fr: 'Si tu as besoin d’aide', nl: 'Als je hulp nodig hebt', en: 'If you need help' },
    text: {
      ar: 'الـ CPAS / OCMW ببلديتك بيساعد بالمصاري والسكن والعلاج إذا ما عندك دخل كافي.',
      fr: 'Le CPAS de ta commune peut aider (argent, logement, soins) si tu n’as pas assez de revenus.',
      nl: 'Het OCMW van je gemeente kan helpen (geld, woning, zorg) als je niet genoeg inkomen hebt.',
      en: 'Your commune’s CPAS / OCMW can help with money, housing and care if you do not have enough income.',
    },
    links: [{ kind: 'guide', slug: 'cpas' }],
  },
  {
    id: 'school', icon: '🎒',
    title: { ar: 'سجّل الولاد بالمدرسة', fr: 'Inscrire les enfants à l’école', nl: 'De kinderen inschrijven op school', en: 'Enrol the children at school' },
    text: {
      ar: 'المدرسة إجبارية ببلجيكا من عمر 5 لـ 18 سنة. في صفوف خاصة للولاد اللي لسا ما بيحكوا اللغة.',
      fr: 'L’école est obligatoire en Belgique de 5 à 18 ans. Il existe des classes d’accueil pour les enfants qui ne parlent pas encore la langue.',
      nl: 'School is in België verplicht van 5 tot 18 jaar. Er zijn onthaalklassen voor kinderen die de taal nog niet spreken.',
      en: 'School is compulsory in Belgium from age 5 to 18. There are welcome classes for children who do not speak the language yet.',
    },
    links: [{ kind: 'guide', slug: 'school' }, { kind: 'cat', cat: 'edu' }],
  },
  {
    id: 'work', icon: '💼',
    title: { ar: 'دوّر شغل', fr: 'Chercher du travail', nl: 'Werk zoeken', en: 'Look for work' },
    text: {
      ar: 'سجّل بمكتب الشغل: Actiris ببروكسل، VDAB بفلاندرز، Forem بوالونيا. وشوف الوظايف الجديدة بدليلك.',
      fr: 'Inscris-toi au service de l’emploi : Actiris à Bruxelles, VDAB en Flandre, Forem en Wallonie. Et regarde les offres d’emploi dans Dalilak.',
      nl: 'Schrijf je in bij de dienst voor arbeidsbemiddeling: Actiris in Brussel, VDAB in Vlaanderen, Forem in Wallonië. En bekijk de vacatures in Dalilak.',
      en: 'Register with the employment office: Actiris in Brussels, VDAB in Flanders, Forem in Wallonia. And check the jobs in Dalilak.',
    },
    links: [{ kind: 'page', page: 'jobs' }, { kind: 'page', page: 'pros' }],
  },
  {
    id: 'driving', icon: '🚗',
    title: { ar: 'رخصة السواقة', fr: 'Le permis de conduire', nl: 'Het rijbewijs', en: 'Driving licence' },
    text: {
      ar: 'شوف إذا بتقدر تبدّل رخصة بلدك برخصة بلجيكية، أو لازم تعمل الفحص من جديد.',
      fr: 'Vérifie si tu peux échanger ton permis étranger contre un permis belge ou si tu dois repasser l’examen.',
      nl: 'Kijk of je je buitenlands rijbewijs kunt omruilen voor een Belgisch, of dat je opnieuw examen moet doen.',
      en: 'Check whether you can exchange your foreign licence for a Belgian one or must take the test again.',
    },
    links: [{ kind: 'guide', slug: 'driving-licence' }],
  },
  {
    id: 'food', icon: '🛒',
    title: { ar: 'لاقي أكلك وأغراضك', fr: 'Trouver tes produits', nl: 'Je eten en spullen vinden', en: 'Find your food and shops' },
    text: {
      ar: 'ملاحم حلال، سوبرماركت عربي، مطاعم وحلويات من بلدك، كلها بدليلك.',
      fr: 'Boucheries halal, épiceries orientales, restaurants et pâtisseries de chez toi : tout est dans Dalilak.',
      nl: 'Halal slagers, oosterse winkels, restaurants en gebak van thuis: alles staat in Dalilak.',
      en: 'Halal butchers, Arabic groceries, restaurants and sweets from home: all in Dalilak.',
    },
    links: [{ kind: 'cat', cat: 'meat' }, { kind: 'cat', cat: 'food' }, { kind: 'page', page: 'offers' }],
  },
  {
    id: 'numbers', icon: '☎️',
    title: { ar: 'احفظ الأرقام المهمة', fr: 'Garder les numéros utiles', nl: 'Belangrijke nummers bewaren', en: 'Save the important numbers' },
    text: {
      ar: '112 للطوارئ (إسعاف وإطفاء)، 101 للبوليس. وفي أرقام تانية مفيدة بالصفحة.',
      fr: '112 pour les urgences (ambulance, pompiers), 101 pour la police. Et d’autres numéros utiles sur la page.',
      nl: '112 voor noodgevallen (ambulance, brandweer), 101 voor de politie. En meer nuttige nummers op de pagina.',
      en: '112 for emergencies (ambulance, fire), 101 for the police. More useful numbers on the page.',
    },
    links: [{ kind: 'page', page: 'numbers' }],
  },
]
