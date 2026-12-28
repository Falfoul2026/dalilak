// The words «اسأل برونو» understands, in Arabic, French, Dutch, English, German, Spanish and Italian.
// Notation: 'word' matches the word, and longer words that start with it when it has 4 letters or more («محاسب» → «محاسبين»);
// '=word' matches the whole word only; '~word' is a weak hint, used only when nothing else in the question was understood;
// a word with a space is a phrase. Spelling variants (أ/ا, ة/ه, accents) do not matter.

import type { BrunoPage } from '../lib/askBruno'

export type KindId =
  | 'food' | 'meat' | 'butcher' | 'supermarket' | 'sweets' | 'cloth' | 'beauty'
  | 'doctor' | 'dentist' | 'psychologist' | 'womenChildren' | 'pharmacy' | 'hospital' | 'hijama'
  | 'lawyer' | 'translator' | 'accountant' | 'travel' | 'shipping' | 'mosque' | 'association' | 'school' | 'arabicSchool'

/** What somebody can look for. A category of the directory often holds several kinds (mosques AND associations), so the
 *  answer is checked against the type and the name of each place: `type` (type only), `is` (type or name), `not`. */
export interface Kind {
  category: string
  /** the whole category, or its default («دكتور»): steps aside for a more exact kind in the same question («دكتور أسنان») */
  broad?: boolean
  type?: RegExp
  is?: RegExp
  not?: RegExp
  words: string[]
}

// These test text that went through `normalize` (ا for أ, ه for ة, no accents, lower case).
const DENTIST = /اسنان|dent|tand|zahn/
const PSY = /نفسي|psych|psyco|psico/
const PHARMACY = /صيدلي|pharm|apothe|farmac/
const HIJAMA = /حجامه|hijama|cupping|ventouse/
const HOSPITAL = /مستشفي|hopital|hospital|ziekenhuis/

export const KINDS: Record<KindId, Kind> = {
  food: { category: 'food', broad: true, words: ['مطعم', 'مطاعم', '=اكل', 'اكله', 'اكلات', 'ماكولات', 'طعام', '=غدا', '=عشا', 'جوعان', 'جعان', 'سندويش', 'اتعشى', 'اتغدى', 'اكل عربي', 'mat3am', 'matam',
    'restaurant', 'resto', 'manger', 'food', '=eat', 'eating', 'snack', 'eten', 'dinner', 'lunch', 'diner', 'dejeuner', 'hungry', 'traiteur', 'ristorante', 'essen', 'imbiss', 'hunger', 'mittagessen', 'abendessen',
    'comida', '=comer', 'cenar', '=cena', 'almuerzo', 'mangiare', 'pranzo', 'panino', '~فطور', '~breakfast', '~ontbijt', '~fruhstuck', '~desayuno', '~colazione'] },
  meat: { category: 'meat', broad: true, words: ['~حلال', '~halal'] },
  butcher: { category: 'meat', is: /ملحم|ملاحم|لحام|boucher|slager|butcher|beenhouw|metzger|carnicer|macell/,
    words: ['ملحمه', 'ملاحم', 'لحام', 'جزار', 'قصاب', '~=لحم', '~لحمه', '~لحوم', '~دجاج', '~=جاج', '~خروف', '~خاروف', 'boucher', 'viande', 'slager', 'butcher', '=meat', 'vlees', 'beenhouwer', '~poulet', '~=kip', '~chicken',
      'fleisch', 'metzger', '=carne', 'carnicer', 'macelleria', 'macellaio'] },
  supermarket: { category: 'meat', is: /سوبر|ماركت|بقال|supermar|supermer|market|markt|epicerie|aliment|grocer|kruiden/,
    words: ['سوبرماركت', 'سوبر ماركت', 'ماركت', 'بقال', 'سمانه', 'خضره', 'خضار', 'خضروات', 'فواكه', 'بهارات', 'مواد غذاييه', 'supermarche', 'epicerie', 'supermarkt', 'supermarket', 'grocer', 'kruidenier', 'groente', 'legumes', 'epices', 'spices', 'kruiden',
      '~=market', '~=markt', 'lebensmittel', 'supermercado', 'alimentacion', 'supermercato', 'alimentari'] },
  sweets: { category: 'sweets', broad: true, words: ['=حلو', 'حلويات', 'كنافه', 'بقلاوه', '=كيك', 'كيكه', 'كاتو', 'معمول', 'بوظه', 'قطايف', 'هريسه', 'patisserie', 'gateau', 'baklava', 'baklawa', 'sweets', 'cake', 'dessert', 'gebak', 'taart', 'knafeh', 'kunafa', 'knefe',
    'kuchen', 'torte', 'konditorei', 'sußes', 'sußigkeiten', 'dulces', 'pasteleria', 'tarta', 'helado', 'dolci', 'dolce', 'pasticceria', 'torta', 'gelato'] },
  cloth: { category: 'cloth', broad: true, words: ['=لبس', 'ملابس', 'تياب', 'ثياب', 'اواعي', 'حجاب', 'حجابات', 'عبايه', 'عبايات', 'فستان', 'فساتين', 'قفطان', 'قفاطين', 'جلابيه', 'جلباب', '~=عرس', '~عروس', '~wedding', '~mariage', 'vetement', '=robe', '=robes', 'abaya', 'kleding', 'kleren', 'jurk', 'clothes', 'clothing', 'dress', 'hijab', 'caftan', 'kaftan',
    '=kleid', 'kleider', 'kleidung', '=ropa', 'vestido', 'abbigliamento', 'vestiti', 'vestito'] },
  beauty: { category: 'beauty', broad: true, words: ['حلاق', '=حلق', 'احلق', 'صالون', 'صالونات', 'تجميل', 'كوافير', 'كوافيره', '~=شعر', '~شعري', 'مكياج', 'ميكاب', '=ذقن', '=دقن', '7alla2', '7ala2', 'barber', 'barbier', 'coiffeur', 'coiffeuse', 'coiffure', 'kapper', '~salon', 'beaute', 'beauty', '=hair', 'haircut', 'hairdresser', 'kapsalon', 'makeup',
    'friseur', 'frisor', 'haare', 'schonheit', 'peluquer', 'barberia', 'belleza', 'parrucchier', 'barbiere', 'bellezza', 'estetista'] },
  doctor: { category: 'doc', broad: true, not: new RegExp([DENTIST, PSY, PHARMACY, HOSPITAL, HIJAMA].map((r) => r.source).join('|')),
    words: ['دكتور', 'دكاتره', 'طبيب', 'اطبا', '=طب', 'حكيم', 'عياده', 'عيادات', 'مريض', 'medecin', 'docteur', '=arts', '=artsen', 'huisarts', 'doctor', 'dokter', 'clinic', 'cliniq', '=arzt', '=arzte', 'arztin', 'hausarzt', 'klinik', 'medico', 'clinica', 'dottor'] },
  dentist: { category: 'doc', is: DENTIST, words: ['اسنان', 'سنان', 'اسناني', '=سن', 'سنون', 'ضرس', 'ضراس', 'اضراس', 'تقويم اسنان', 'dentist', 'dentaire', '=dent', '=dents', 'tandarts', '=tand', 'tanden', 'teeth', 'tooth', 'orthodont', 'zahn', 'zahnarzt', 'diente', 'dente', 'denti'] },
  psychologist: { category: 'doc', is: PSY, words: ['نفسي', 'نفسيه', 'نفساني', 'اخصايي نفسي', 'psycholog', 'psychiatr', '=psy', 'psicolog'] },
  womenChildren: { category: 'doc', type: /نسا|اطفال/, words: ['~=نسا', '~نسايي', '~نسايه', 'توليد', 'حامل', '~=حمل', '~اطفال', 'gynecolog', 'gynaecolog', 'gyneco', 'pediatr', 'paediatr', 'kinderarts', 'frauenarzt', 'kinderarzt', 'ginecolog'] },
  pharmacy: { category: 'doc', is: PHARMACY, words: ['صيدلي', '=دوا', 'ادويه', 'pharmac', 'apothe', 'farmacia', 'medicament', 'medicijn'] },
  hospital: { category: 'doc', is: HOSPITAL, words: ['مستشفى', 'مشفى', 'مستشفيات', 'hopital', 'hopitaux', 'ziekenhuis', 'hospital', 'krankenhaus', 'ospedale'] },
  hijama: { category: 'doc', is: HIJAMA, words: ['حجامه', 'حجامات', '=حجام', 'كاسات هوا', 'كاسات الهوا', 'hijama', 'hidjama', 'hejama', '7ijama', 'cupping', 'ventouse', 'ventouses', 'schropfen', 'ventosas', 'coppettazione'] },
  lawyer: { category: 'legal', is: /محام|avocat|advoca|lawyer|anwalt|abogad|avvocat/, words: ['محام', 'محكمه', 'قانون', 'قضيه', '~طلاق', '~هجره', '~immigration', '~لجو', '~لم شمل', 'mohami', 'mouhami', 'avocat', 'advocaat', 'advocaten', 'lawyer', 'attorney', '~divorce', '~scheiding', '~asile', '~asiel', '~asylum',
    'anwalt', 'rechtsanwalt', 'abogad', 'avvocat', '~=asyl', '~asilo'] },
  translator: { category: 'legal', is: /مترجم|ترجم|traduc|tradut|vertal|vertaa|translat|ubersetz|lingua|arabika/, words: ['مترجم', 'مترجم قانوني', 'ترجمه قانونيه', 'ترجم', 'اترجم', 'محلف', 'traduc', 'vertaler', 'vertaling', 'vertalen', 'vertaal', 'tolk', 'interprete', 'interpreter', 'translat', 'ubersetz', 'dolmetscher', 'traduttore', 'traduzione'] },
  accountant: { category: 'legal', is: /محاسب|كاتب حساب|compta|fiduciair|boekhoud|accountan|buchhalt|steuerber|contabl|commercialista/,
    words: ['محاسب', 'محاسب قانوني', 'حسابات', 'ضريبه', 'ضرايب', 'ضريبي', 'mohaseb', 'mouhasib', 'comptab', 'fiduciair', 'impot', 'fiscal', 'boekhoud', 'belasting', 'accountan', 'accounting', '=tax', '=taxes', 'buchhalt', 'steuer', 'contable', 'gestoria', 'impuesto', 'contabil', 'commercialista', 'tasse'] },
  travel: { category: 'travel', broad: true, words: ['=سفر', 'سفريات', 'سفره', 'سياحه', 'سياحي', 'اسافر', 'مسافر', 'طيران', 'طياره', 'تذكره', 'تذاكر', 'تحويل', '~مصاري', '~فلوس', 'حواله', 'حوالات', 'احول', 'فيزا', 'عمره', '=حج', 'voyage', 'billet', '~agence', '=reis', '=reizen', 'reisbureau', 'travel', '~ticket', 'flight', '=vol', '=vols', 'vlucht', '=visa', 'transfert', '~transfer', 'omra', 'umrah', 'hajj', '=hadj',
    'reise', '=flug', 'geldtransfer', 'uberweisung', '~=geld', 'viaje', 'vuelo', '~billete', '~dinero', 'viaggio', '=volo', '~biglietto', '~denaro', 'bonifico'] },
  shipping: { category: 'shipping', broad: true, words: ['=شحن', 'شحنه', 'شحنات', '=نقل', 'انقل', 'نقليات', '=عفش', 'عفشي', '~اثاث', '=طرد', '=طرود', 'demenag', '~transport', 'colis', 'verhuis', 'verhuiz', 'verzending', 'shipping', 'moving', 'cargo', 'pakket', 'parcel',
    'umzug', 'spedition', 'versand', 'paket', 'mudanza', '=envio', 'envios', 'paquete', 'trasloco', 'traslochi', 'spedizione', 'pacco', '~trasporto'] },
  mosque: { category: 'edu', is: /مسجد|mosq|moske|masjid|mezquita|mosche/, words: ['مسجد', 'مساجد', '=جامع', 'جوامع', '=صلي', '=اصلي', '=نصلي', 'صلاه', 'مصلى', 'مصليات', '=جمعه', 'masjid', 'mosque', 'moskee', '=mesjid', 'jame3', 'priere', '=pray', 'prayer', 'gebed', 'bidden', 'moschee', 'mezquita', 'moschea'] },
  association: { category: 'edu', type: /جمعي|معهد|مركز/, words: ['جمعي', 'خيريه', 'تبرع', 'مركز اسلامي', 'مركز ثقافي', 'association', '=asbl', '=vzw', 'vereniging', 'charity', 'verein', 'asociacion', 'associazione'] },
  school: { category: 'edu', is: /مدرس|معهد|تعليم|school|ecole|instit|iqra|schule|escuela|scuola/, words: ['مدرسه', 'مدارس', '=معهد', 'قران', 'تحفيظ', '~تعليم', '~اتعلم', '~تعلم', '~دروس', '~=درس', 'ecole', 'school', '~=cours', 'lessen', 'lesson', 'coran', 'quran', 'koran', 'schule', '~unterricht', 'escuela', 'scuola'] },
  // Arabic lessons only; phrases, because «عربي» alone says nothing about what is looked for
  arabicSchool: { category: 'edu', type: /تعليم العربي/, words: ['تعليم عربي', 'تعليم العربي', 'تعليم العربيه', 'تعليم اللغه العربيه', 'تعلم عربي', 'تعلم العربي', 'تعلم العربيه', 'تعلم اللغه العربيه', 'اتعلم عربي', 'اتعلم العربي', 'يتعلم عربي', 'يتعلمو عربي',
    'دروس عربي', 'دروس العربي', 'دروس لغه عربيه', 'درس عربي', 'دوره عربي', 'مدرسه عربي', 'مدرسه عربيه', 'مدارس عربي', 'مدارس عربيه', 'مدرسه لتعليم العربي', 'مدارس لتعليم العربي',
    'cours arabe', 'cours d arabe', 'cours de langue arabe', 'ecole arabe', 'ecole d arabe', 'ecoles arabes', 'ecole de langue arabe', 'apprendre arabe', 'apprendre l arabe', 'apprendre la langue arabe', 'langue arabe',
    'arabische les', 'arabische lessen', 'arabische school', 'arabisch leren', 'les arabisch', 'lessen arabisch', 'arabic lesson', 'arabic lessons', 'arabic class', 'arabic classes', 'arabic course', 'arabic courses', 'arabic school', 'arabic schools', 'learn arabic', 'learning arabic',
    'arabisch lernen', 'arabischkurs', 'arabischunterricht', 'arabische schule', 'aprender arabe', 'clases de arabe', 'curso de arabe', 'imparare arabo', 'imparare l arabo', 'corso di arabo', 'corsi di arabo'] },
}

/** Words that describe a place («سوري», «شاورما»), with the spellings found in the data. With `category`, the word alone is
 *  enough to know what is meant. A place that does not mention it is shown only after saying so. */
export const TRAITS: { words: string[]; is: RegExp; category?: string }[] = [
  { words: ['سوري', 'شامي', 'دمشقي', 'حلبي', 'syrien', 'syrisch', 'syrian', 'sirio', 'siriano', 'siria'], is: /سوري|شام|دمشق|حلب|syri|damas|alep/ },
  { words: ['لبناني', 'liban', 'leban', 'libanees', 'libanesisch'], is: /لبنان|liban|leban|beirut|beyrouth/ },
  { words: ['اردني', 'jordan', 'giordan'], is: /اردن|jordan/ },
  { words: ['فلسطيني', 'palestin', 'palastin', 'palestijn'], is: /فلسطين|palest|quds|gaza/ },
  { words: ['عراقي', 'irak', 'iraq', 'irach'], is: /عراق|irak|iraq|bagdad|baghdad/ },
  { words: ['مغربي', 'مغاربي', 'maroc', 'marok', 'morocc', 'marroqui', 'marocch'], is: /مغرب|maroc|marok|morocc|maghreb|marrakech|casablanca/ },
  { words: ['تونسي', 'tunis', 'tunes'], is: /تونس|tunis/ },
  { words: ['جزايري', 'alger', 'argel'], is: /جزاير|alger/ },
  { words: ['مصري', 'egypt', 'agypt', 'egipc', 'egizi'], is: /مصر|egypt|cairo|caire/ },
  { words: ['يمني', 'yemen', 'jemen'], is: /يمن|yemen|jemen/ },
  { words: ['تركي', '=turc', 'turque', 'turk', 'turc'], is: /ترك|turk|turc|istanbul|anatol/ },
  { category: 'food', words: ['شاورما', 'شورما', 'shawarma', 'shoarma', 'chawarma', 'schawarma'], is: /شاورما|شورما|shawarma|shoarma|chawarma/ },
  { category: 'food', words: ['فلافل', 'falafel'], is: /فلافل|falafel/ },
  { category: 'food', words: ['مشاوي', 'مشوي', 'كباب', 'grill', 'kebab', 'doner', 'barbecue', 'bbq'], is: /مشاوي|مشوي|كباب|grill|kebab|bbq|مدخن|smok/ },
  { category: 'food', words: ['بيتزا', 'pizza'], is: /بيتزا|pizz/ },
  { category: 'food', words: ['برغر', 'همبرغر', 'burger', 'hamburg'], is: /برغر|burger/ },
  { category: 'food', words: ['منسف', 'mansaf'], is: /منسف|mansaf|اردن/ },
  { category: 'food', words: ['مندي', 'كبسه', 'mandi', 'kabsa'], is: /مندي|كبسه|mandi|kabsa/ },
  { category: 'food', words: ['مقلوبه', 'maqluba'], is: /مقلوبه|maqlub/ },
  { category: 'food', words: ['كسكس', 'كسكسي', 'طاجين', 'couscous', 'tajine', 'tagine'], is: /كسكس|طاجين|couscous|taj?gine|tajine|مغرب|maroc/ },
  { category: 'sweets', words: ['مخبز', 'مخابز', '=فرن', 'افران', '=خبز', 'boulanger', 'bakker', 'bakery', '=pain', 'bread', '=brood', 'backerei', 'panaderia', 'panificio'], is: /مخبز|فرن|boulang|bakker|bakery|pain/ },
]

export const PAGE_WORDS: Record<BrunoPage, string[]> = {
  // «محل» alone is any shop: only phrases and clear words lead here
  shops: ['محل للبيع', 'محلات للبيع', 'مطعم للبيع', 'مطاعم للبيع', 'ابيع محل', 'ابيع مطعم', 'ابيع محلي', 'ابيع مطعمي', 'بيع محل', 'بيع مطعم', 'اشتري محل', 'اشتري مطعم', 'للتسليم', 'a remettre', 'repreneur', 'fonds de commerce', 'over te nemen', 'overname', 'overnemen',
    'business for sale', 'shop for sale', 'restaurant for sale', 'sell my shop', 'sell my restaurant', 'sell my business',
    'geschaft zu verkaufen', 'laden zu verkaufen', 'restaurant zu verkaufen', 'nachfolger', 'negocio en venta', 'restaurante en venta', 'vender mi negocio', 'vender mi restaurante', 'traspaso', 'traspasar', 'attivita in vendita', 'ristorante in vendita', 'negozio in vendita', 'vendere la mia attivita', 'vendere il mio ristorante', 'cedesi'],
  housing: ['=سكن', '~=بيت', '~بيوت', 'شقه', '=شقق', 'غرفه', '=غرف', 'ايجار', 'اجار', 'استاجر', 'استوديو', 'logement', 'appartement', 'chambre', '=louer', '~=location', '=kot', '~studio', 'woning', 'kamer', 'huren', '~=huis', 'housing', '=flat', '=flats', '=room', '=rooms', '=rent', 'apartment',
    'wohnung', 'zimmer', 'miete', 'vivienda', '=piso', '=pisos', 'habitacion', 'alquiler', 'alquilar', 'apartamento', '~=casa', 'appartamento', 'stanza', 'affitt', 'alloggio'],
  jobs: ['=شغل', 'اشتغل', 'وظيفه', 'وظايف', '~=عمل', '~=العمل', 'موظف', 'توظيف', 'emploi', 'travail', '=job', '=jobs', 'boulot', '=werk', 'vacature', '=work', '~working', 'arbeit', '=stelle', 'stellenangebot', 'empleo', 'trabajo', 'lavoro', 'impiego'],
  market: ['~=بيع', 'ابيع', 'للبيع', '=شرا', 'اشتري', 'مستعمل', '~سياره', '~سيارات', '~اغراض', '~موبايل', 'vendre', 'acheter', '~occasion', '~voiture', 'verkopen', '=kopen', 'tweedehands', '~=auto', '=sell', '=buy', '~=used', '~=car', '~=cars',
    'verkaufen', 'kaufen', 'gebraucht', 'vender', 'comprar', '~coche', 'vendere', 'comprare', 'usato', '~macchina'],
  offers: ['=عرض', 'عروض', '=خصم', 'خصومات', 'تخفيض', 'تنزيلات', 'كوبون', 'promo', 'reduction', 'offre', 'solde', 'korting', 'aanbieding', 'discount', '=deal', '=deals', '=offer', '=offers', '~=sale', 'coupon', 'angebot', 'rabatt', 'gutschein', 'oferta', 'descuento', 'rebajas', 'sconto', 'sconti', 'saldi'],
  events: ['فعاليه', 'فعاليات', 'حفله', 'حفلات', 'عزومه', 'عزومات', 'evenement', '=fete', '=fetes', 'soiree', '=event', '=events', '=party', 'feest', 'veranstaltung', '=fest', 'fiesta', 'festa'],
  guide: ['اوراق', 'معامله', 'معاملات', 'بلديه', 'كومين', 'كومون', '~تسجيل', 'اقامه', 'موتويل', 'رخصه', 'سواقه', 'جنسيه', 'papiers', 'commune', 'mutuelle', '=cpas', '=ocmw', 'permis', 'gemeente', 'rijbewijs', 'papers', '~documents', 'licence', 'license', 'residence', 'verblijf', 'ziekenfonds',
    'behorde', 'papiere', 'gemeinde', 'krankenkasse', 'fuhrerschein', 'anmeldung', 'aufenthalt', 'tramite', 'papeles', 'ayuntamiento', 'municipio', '=mutua', 'carnet', 'residencia', 'pratiche', '~documenti', '=comune', '=patente', 'permesso', 'residenza'],
  numbers: ['طواري', 'اسعاف', 'شرطه', 'بوليس', 'ارقام', 'urgence', 'police', 'ambulance', 'pompiers', 'noodnummer', 'politie', 'emergency', '~numbers', '~nummers', '~numeros', 'notfall', 'notruf', 'polizei', 'feuerwehr', '~nummern', 'emergencia', 'policia', 'bomberos', 'ambulancia', 'emergenza', 'polizia', 'ambulanza', 'pompieri', '~numeri'],
  ramadan: ['رمضان', 'افطار', 'امساكيه', 'سحور', 'iftar', 'ramadan', 'ramadhan', 'suhoor'],
  pros: ['~اختصاصي', '~=مهني', 'مهنيين', '~=معلم', 'صنايعي', 'سباك', 'سنكري', 'مواسرجي', 'كهربجي', 'كهربايي', 'كهربا', '=دهان', 'دهين', '=نجار', 'بلاط', 'تصليح', 'ميكانيك', 'plombier', 'electricien', 'peintre', 'mecanicien', '=garage', 'loodgieter', 'elektricien', 'schilder', 'plumber', 'electrician', 'painter', 'mechanic',
    'klempner', 'elektriker', '=maler', 'mechaniker', 'handwerker', 'fachleute', 'fontanero', 'electricista', 'pintor', 'mecanico', 'idraulico', 'elettricista', 'imbianchino', 'meccanico'],
  newcomer: ['~=جديد', 'وصلت', '=واصل', 'لاجي', 'لجو', '=قادم', '~nouveau', '~nouvelle', '=arrive', '=arrivee', 'nieuwkomer', '~=nieuw', 'aangekomen', 'newcomer', 'arrived', '~=new', 'refugee', 'refugie', 'vluchteling', '~=neu', 'neuankommling', 'angekommen', 'fluchtling', 'recien', 'llegado', 'refugiado', '~nuevo', '~nuovo', 'arrivato', 'rifugiato'],
  feedback: ['ملاحظه', 'ملاحظات', 'اقتراح', 'اقتراحات', 'شكوى', '~مشكله', 'feedback', 'suggestion', 'remarque', 'reclamation', 'opmerking', 'suggestie', 'klacht', 'complaint', 'vorschlag', 'beschwerde', 'sugerencia', 'queja', '~opinion', 'suggerimento', 'reclamo'],
}

/** Spellings of regions and cities that are not in `src/data/cities.ts`. */
export const PROVINCE_WORDS: Record<string, string[]> = {
  brussels: ['بروكسل', 'بروكسيل', 'بركسل', 'bruxelles', 'brussel', 'bruselas', '=bxl'],
  antwerp: ['انتويرب', 'انتورب', 'انفرس', 'انتفيربن', 'انتورين', 'antwerp', 'anvers', 'amberes', 'anversa'],
  liege: ['لياج', 'لييج', 'لييغ', 'ليج', 'liege', '=luik', 'luttich', 'lieja', 'liegi'],
  'east-flanders': ['=غنت', '=خنت', '=جنت', '=gent', '=gand', 'ghent', 'gante'],
  'west-flanders': ['بروج', 'brugge', 'bruges', 'oostende', 'ostende', 'brujas', 'ostenda'],
  'flemish-brabant': ['لوفان', 'لوفين', 'leuven', 'louvain', 'lowen', 'lovaina', 'lovanio'],
  'walloon-brabant': ['wavre', '=waver', 'nivelles'],
  limburg: ['hasselt', '=genk', 'limburg', 'limbourg'],
  hainaut: ['شارلروا', 'شارلوروا', 'مونس', 'charleroi', '=mons', '=bergen', 'hainaut', 'henegouwen', 'hennegau'],
  namur: ['نامور', 'namur', '=namen'],
  luxembourg: ['=arlon', 'aarlen'],
}

/** More ways people write the communes in Arabic (the usual ones are in `src/data/cities.ts`). */
export const COMMUNE_WORDS: Record<string, string[]> = {
  Ixelles: ['اكسل', 'ايكسل', 'ايكسيل', 'اكسيل'], 'Molenbeek-Saint-Jean': ['مولمبيك', 'مولنبيك', 'مولنبك', 'مولمبك'], Schaerbeek: ['سكاربيك', 'سخاربيك', 'سكيربيك', 'سكاربيك'],
  Anderlecht: ['اندرلخ', 'اندرلكت', 'اندرليخت', 'اندلخت'], 'Saint-Gilles': ['سانجيل', 'سان جيلز'], 'Saint-Josse-ten-Noode': ['سانجوس'], Evere: ['ايفر', 'ايفيره'], Etterbeek: ['ايتربيك'],
}

/** City names that are also ordinary words («جيت» = I came, «ans» = years): only after «بـ / في / à / in». */
export const AMBIGUOUS_CITIES = ['جيت', 'لير', 'هوي', 'هاله', 'بوم', 'انس', 'ans', 'hal', 'huy', 'forest', 'boom', 'halle']
export const PLACE_PREPOSITIONS = ['في', 'ب', 'a', 'au', 'in', 'te', 'en', 'near', 'pres', 'bij', 'nabij']

/** Postcodes of the Brussels communes: many addresses say only "1080 Bruxelles". */
export const COMMUNE_POSTCODES: Record<string, string> = {
  1030: 'Schaerbeek', 1040: 'Etterbeek', 1050: 'Ixelles', 1060: 'Saint-Gilles', 1070: 'Anderlecht', 1080: 'Molenbeek-Saint-Jean', 1081: 'Koekelberg',
  1082: 'Berchem-Sainte-Agathe', 1083: 'Ganshoren', 1090: 'Jette', 1140: 'Evere', 1150: 'Woluwe-Saint-Pierre', 1160: 'Auderghem', 1170: 'Watermael-Boitsfort',
  1180: 'Uccle', 1190: 'Forest', 1200: 'Woluwe-Saint-Lambert', 1210: 'Saint-Josse-ten-Noode',
}

/** Words that carry no meaning for the search ("I want", "where", "in"…). */
export const STOP_WORDS = `
بدي بدنا بدك بده بدها ابغى ابي اريد نريد عايز عاوز حابب حابه محتاج محتاجه بحاجه لازم لازمني وين فين اين في فيه فيك فيني ب من على ع عن مع الى شي اشي شيء اي ايش محل محلات مكان اماكن احسن افضل منيح منيحه مليح كويس كويسه جيد جيده
قريب قريبه اقرب جنبي حدي حوالي ابحث بدور دور دورلي لاقي لاقيلي الاقي بلاقي لقيت اعطيني عطيني هات ورجيني فرجيني دلني دلوني لي الي اللي الذي التي هل يوجد موجود كيف شو ما هو هي ممكن لو سمحت سمحتي مرحبا هلا اهلا السلام سلام عليكم وعليكم برونو
عربي عربيه عرب بالعربي بيحكي يحكي بتحكي تحكي بيحكو يتكلم بتكلم لغه العربيه انا انت احنا عندي عندك عندكم عندو كل كلهم جميع لايحه قايمه كم او و يا هاد هذا هذه هون هنا هناك كتير كثير رخيص رخيصه ارخص شخص حد حدا يكون تكون فضلك شكرا يسلمو تمام طيب صباح الخير مسا النور بلجيكا بلجيكي منطقه مدينه شارع عنوان رقم تلفون مفتوح اليوم هلق الان بسرعه ضروري مشان عشان كمان بس غير شاطر شاطره خبير ممتاز ممتازه نظيف زاكي اطيب معالج علاج اعمل اعملي يعمل يعملي تعمل اروح نروح بدو مكتب رجالي كبير كبيره صغير صغيره تجديد واحد واحده اتنين نص خدمه خدمات اسم اسمه
je j cherche veux voudrais aimerais besoin ai un une des le la les l d du de a au aux en ou est sont y il bon bonne bons meilleur meilleure meilleurs pres proche moi arabe arabes arabophone parle parlant svp stp bonjour salut merci pour et avec qui dans sur tous toutes liste trouver trouve ouvert belgique plait vous quel quelle quels plus mon ma mes s il
ik zoek wil een het de in waar goed goede beste arabisch arabische arabischsprekende hallo voor en met naar bij nodig heb wij alle lijst van op is er dichtbij buurt mijn graag spreekt belgie bedankt dank vind vinden open
i need want looking look for an the where is are there good best near nearest nearby close around arabic arab speaking speaks please hi hello find me my and or with to some any on at of who can you do all list show give get belgium thanks thank im am have open
ich suche brauche mochte einen eine ein der die das den dem im fur und mit wo ist gut gute guten bitte arabischen nach zu in der nahe belgien danke
busco necesito quiero el los las del para con donde esta hay bueno buena mejor cerca por favor hola mi un una belgica gracias
cerco voglio vorrei ho bisogno il lo gli di da per e ad dove buono migliore vicino arabo ciao serve mi uno belgio grazie
bruno dalilak دليلك shuhon shouhon شوهون`.split(/\s+/).filter(Boolean)
