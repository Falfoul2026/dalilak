// «دليل المعاملات»: short practical guides for newcomers, in four languages (de/es/it readers get English, `guideLang`).
// General information only (rules change): every guide ends with the official source and the reminder to check
// with the commune/organisation. Keep the same steps in every language.
import type { GuideLang } from '../i18n/langs'

export interface Guide {
  slug: string
  icon: string
  title: Record<GuideLang, string>
  intro: Record<GuideLang, string>
  steps: Record<GuideLang, string[]>
  links: { label: Record<GuideLang, string>; url: string }[]
}

export const GUIDES: Guide[] = [
  {
    slug: 'commune',
    icon: '🏛️',
    title: {
      ar: 'التسجيل بالبلدية (الكومون)',
      fr: 'S’inscrire à la commune',
      nl: 'Inschrijven bij de gemeente',
      en: 'Registering at the commune',
    },
    intro: {
      ar: 'كل شخص بيسكن ببلجيكا لازم يسجّل عنوانه بالبلدية (Commune / Gemeente) يلي ساكن فيها. التسجيل هو أساس كل شي بعدين: بطاقة الإقامة، والرقم الوطني، والتأمين الصحي، والمدارس.',
      fr: 'Toute personne qui habite en Belgique doit déclarer son adresse à sa commune. C’est la base de tout le reste : titre de séjour, numéro national, mutuelle, écoles.',
      nl: 'Wie in België woont, moet zijn adres aangeven bij de gemeente. Dat is de basis voor de rest: verblijfskaart, rijksregisternummer, ziekenfonds, scholen.',
      en: 'Everyone who lives in Belgium must register their address with their commune. Everything else depends on it: residence card, national number, health insurance, schools.',
    },
    steps: {
      ar: [
        'روح على قسم السكان (Population / Bevolking) أو قسم الأجانب ببلديتك بأقرب وقت بعد ما تسكن (عادةً خلال 8 أيام). بعض البلديات بدها موعد على الإنترنت.',
        'خود معك: جواز السفر أو الهوية، وثيقة الإقامة أو الفيزا، عقد الإيجار، وصور شمسية حديثة إذا طلبوها.',
        'شرطي الحي (agent de quartier / wijkagent) بيمرق على بيتك ليتأكد إنك ساكن فيه. حط اسمك على جرس الباب وصندوق البريد.',
        'بعد التأكيد بتاخد بطاقة الإقامة (أو بطاقة الهوية البلجيكية) والرقم الوطني (numéro national). احتفظ فيهم، رح تحتاجهم بكل المعاملات.',
        'إذا غيّرت بيتك، لازم تبلّغ البلدية الجديدة خلال 8 أيام.',
      ],
      fr: [
        'Rendez-vous au service Population ou Étrangers de votre commune dès que possible après votre emménagement (en général dans les 8 jours). Certaines communes demandent un rendez-vous en ligne.',
        'Apportez : passeport ou carte d’identité, document de séjour ou visa, contrat de bail, et des photos d’identité récentes si on vous les demande.',
        'L’agent de quartier passe chez vous pour vérifier que vous y habitez. Mettez votre nom sur la sonnette et la boîte aux lettres.',
        'Après vérification, vous recevez votre titre de séjour (ou carte d’identité belge) et votre numéro national. Gardez-les : ils servent pour toutes les démarches.',
        'En cas de déménagement, signalez-vous à la nouvelle commune dans les 8 jours.',
      ],
      nl: [
        'Ga zo snel mogelijk na je verhuis (meestal binnen 8 dagen) naar de dienst Bevolking of Vreemdelingen van je gemeente. Sommige gemeenten werken met een online afspraak.',
        'Neem mee: paspoort of identiteitskaart, verblijfsdocument of visum, huurcontract, en recente pasfoto’s als ze daarom vragen.',
        'De wijkagent komt langs om te controleren dat je er echt woont. Zet je naam op de bel en de brievenbus.',
        'Na de controle krijg je je verblijfskaart (of Belgische identiteitskaart) en je rijksregisternummer. Bewaar ze goed: je hebt ze voor alles nodig.',
        'Verhuis je, meld je dan binnen 8 dagen bij je nieuwe gemeente.',
      ],
      en: [
        'Go to the Population or Foreigners department of your commune as soon as possible after moving in (usually within 8 days). Some communes require an online appointment.',
        'Bring: passport or ID card, residence document or visa, rental contract, and recent passport photos if asked.',
        'The neighbourhood police officer (agent de quartier / wijkagent) visits to check that you live there. Put your name on the doorbell and letterbox.',
        'Once checked, you receive your residence card (or Belgian ID card) and your national number. Keep them: you need them for everything.',
        'When you move, register with the new commune within 8 days.',
      ],
    },
    links: [
      { label: { ar: 'مكتب الأجانب (IBZ)', fr: 'Office des Étrangers (IBZ)', nl: 'Dienst Vreemdelingenzaken (IBZ)', en: 'Immigration Office (IBZ)' }, url: 'https://dofi.ibz.be/' },
      { label: { ar: 'belgium.be – السكن والإقامة', fr: 'belgium.be – Famille et domicile', nl: 'belgium.be – Familie en woonplaats', en: 'belgium.be – Family and residence' }, url: 'https://www.belgium.be/' },
    ],
  },
  {
    slug: 'mutuelle',
    icon: '🩺',
    title: {
      ar: 'التأمين الصحي (Mutualité / Ziekenfonds)',
      fr: 'L’assurance maladie (mutualité)',
      nl: 'De ziekteverzekering (ziekenfonds)',
      en: 'Health insurance (mutualité / ziekenfonds)',
    },
    intro: {
      ar: 'ببلجيكا لازم تكون مسجّل بصندوق تأمين صحي (mutualité / ziekenfonds) لترجعلك مصاري الطبيب والأدوية والمستشفى. التسجيل إجباري لكل مقيم.',
      fr: 'En Belgique, il faut s’affilier à une mutualité pour être remboursé chez le médecin, à la pharmacie et à l’hôpital. L’affiliation est obligatoire pour tout résident.',
      nl: 'In België moet je aangesloten zijn bij een ziekenfonds om terugbetaald te worden bij de dokter, de apotheek en in het ziekenhuis. Aansluiten is verplicht voor elke inwoner.',
      en: 'In Belgium you must join a health insurance fund (mutualité / ziekenfonds) to be reimbursed for doctors, medicines and hospital. Joining is compulsory for every resident.',
    },
    steps: {
      ar: [
        'اختار صندوق: في عدة صناديق (مسيحية، اشتراكية، ليبرالية، مستقلة) والصندوق العام المجاني CAAMI / HZIV. كلهم بيرجّعوا نفس النسبة الأساسية، والفرق بالخدمات الإضافية.',
        'خود معك بطاقة الإقامة أو الهوية والرقم الوطني. إذا بتشتغل، خود معلومات الشغل (المشغّل بيبعت المعلومات غالباً لحاله).',
        'ادفع الاشتراك السنوي الصغير للخدمات الإضافية إذا اخترت صندوق خاص.',
        'عند الطبيب: بطاقة الهوية الإلكترونية بتكفي غالباً، والطبيب بيبعت للصندوق مباشرة أو بيعطيك ورقة تبعتها إنت.',
        'إذا دخلك قليل، اسأل عن «التعويض المرتفع» (BIM / VT) لتدفع أقل.',
      ],
      fr: [
        'Choisissez une mutualité : il en existe plusieurs (chrétienne, socialiste, libérale, neutre, libre) ainsi que la CAAMI, caisse publique gratuite. Le remboursement de base est le même partout ; seuls les avantages complémentaires changent.',
        'Apportez votre titre de séjour ou carte d’identité et votre numéro national. Si vous travaillez, votre employeur transmet souvent les données lui-même.',
        'Payez la petite cotisation annuelle pour les avantages complémentaires si vous choisissez une mutualité privée.',
        'Chez le médecin, votre eID suffit en général : le médecin transmet directement ou vous donne une attestation à envoyer.',
        'Avec de faibles revenus, demandez l’intervention majorée (BIM) pour payer moins.',
      ],
      nl: [
        'Kies een ziekenfonds: er zijn er verschillende (christelijk, socialistisch, liberaal, neutraal, onafhankelijk) en de gratis openbare HZIV. De basisterugbetaling is overal gelijk; alleen de extra voordelen verschillen.',
        'Neem je verblijfskaart of identiteitskaart en je rijksregisternummer mee. Werk je, dan geeft je werkgever de gegevens vaak zelf door.',
        'Betaal de kleine jaarlijkse bijdrage voor de extra voordelen als je een privaat ziekenfonds kiest.',
        'Bij de dokter volstaat meestal je eID: de arts stuurt het rechtstreeks door of geeft je een getuigschrift om op te sturen.',
        'Met een laag inkomen kan je de verhoogde tegemoetkoming (VT) vragen om minder te betalen.',
      ],
      en: [
        'Choose a fund: there are several (Christian, socialist, liberal, neutral, independent) and the free public fund CAAMI / HZIV. Basic reimbursement is the same everywhere; only the extra benefits differ.',
        'Bring your residence card or ID card and your national number. If you work, your employer often sends the details itself.',
        'Pay the small yearly fee for extra benefits if you choose a private fund.',
        'At the doctor, your eID card is usually enough: the doctor sends it directly or gives you a certificate to send.',
        'With a low income, ask for the increased reimbursement (BIM / VT) to pay less.',
      ],
    },
    links: [
      { label: { ar: 'المعهد الوطني للتأمين الصحي (INAMI / RIZIV)', fr: 'INAMI', nl: 'RIZIV', en: 'INAMI / RIZIV' }, url: 'https://www.inami.fgov.be/' },
      { label: { ar: 'الصندوق العام CAAMI / HZIV', fr: 'CAAMI', nl: 'HZIV', en: 'CAAMI / HZIV' }, url: 'https://www.caami-hziv.fgov.be/' },
    ],
  },
  {
    slug: 'cpas',
    icon: '🤝',
    title: {
      ar: 'المساعدة الاجتماعية (CPAS / OCMW)',
      fr: 'L’aide sociale (CPAS)',
      nl: 'Sociale hulp (OCMW)',
      en: 'Social welfare (CPAS / OCMW)',
    },
    intro: {
      ar: 'بكل بلدية في مركز عام للمساعدة الاجتماعية (CPAS بالفرنسي، OCMW بالهولندي). بيساعد يلي ما عندهم دخل كافي ليعيشوا بكرامة.',
      fr: 'Chaque commune a un Centre public d’action sociale (CPAS). Il aide les personnes qui n’ont pas assez de revenus pour vivre dignement.',
      nl: 'Elke gemeente heeft een Openbaar Centrum voor Maatschappelijk Welzijn (OCMW). Het helpt wie niet genoeg inkomen heeft om menswaardig te leven.',
      en: 'Every commune has a public social welfare centre (CPAS in French, OCMW in Dutch). It helps people without enough income to live with dignity.',
    },
    steps: {
      ar: [
        'روح على الـ CPAS / OCMW تبع البلدية يلي ساكن فيها، واطلب موعد مع مساعد اجتماعي (assistant social / maatschappelijk werker).',
        'المساعدات ممكن تكون: دخل الاندماج (revenu d’intégration / leefloon)، مساعدة بإيجار البيت أو الكفالة، الكهربا والغاز، الأدوية، أو المساعدة الطبية العاجلة (aide médicale urgente / dringende medische hulp).',
        'خود معك: الهوية أو الإقامة، عقد الإيجار، كشوفات البنك، وأي ورقة عن دخلك ومصاريفك.',
        'المساعد الاجتماعي بيدرس وضعك وممكن يزورك، والقرار بيوصلك كتابياً (عادةً خلال 30 يوم).',
        'إذا رفضوا طلبك، بتقدر تعترض بمحكمة العمل (tribunal du travail / arbeidsrechtbank) خلال 3 أشهر، ومجاناً.',
      ],
      fr: [
        'Allez au CPAS de la commune où vous habitez et demandez un rendez-vous avec un assistant social.',
        'L’aide peut être : le revenu d’intégration, une aide au loyer ou à la garantie locative, l’énergie, les médicaments, ou l’aide médicale urgente.',
        'Apportez : identité ou titre de séjour, bail, extraits bancaires et tout document sur vos revenus et dépenses.',
        'L’assistant social étudie votre situation et peut venir chez vous. La décision vous est envoyée par écrit (en général dans les 30 jours).',
        'En cas de refus, vous pouvez faire un recours gratuit au tribunal du travail dans les 3 mois.',
      ],
      nl: [
        'Ga naar het OCMW van de gemeente waar je woont en vraag een afspraak met een maatschappelijk werker.',
        'Hulp kan zijn: het leefloon, hulp bij huur of huurwaarborg, energie, medicijnen, of dringende medische hulp.',
        'Neem mee: identiteit of verblijfskaart, huurcontract, bankuittreksels en documenten over je inkomen en uitgaven.',
        'De maatschappelijk werker bekijkt je situatie en kan op huisbezoek komen. Je krijgt de beslissing schriftelijk (meestal binnen 30 dagen).',
        'Bij een weigering kan je binnen 3 maanden gratis in beroep gaan bij de arbeidsrechtbank.',
      ],
      en: [
        'Go to the CPAS / OCMW of the commune where you live and ask for an appointment with a social worker.',
        'Help can be: the social integration income, help with rent or the rental deposit, energy, medicines, or urgent medical aid.',
        'Bring: ID or residence card, rental contract, bank statements and any paper about your income and costs.',
        'The social worker looks at your situation and may visit your home. You receive the decision in writing (usually within 30 days).',
        'If refused, you can appeal for free at the labour court (tribunal du travail / arbeidsrechtbank) within 3 months.',
      ],
    },
    links: [
      { label: { ar: 'خدمة الاندماج الاجتماعي (SPP IS / POD MI)', fr: 'SPP Intégration sociale', nl: 'POD Maatschappelijke Integratie', en: 'PPS Social Integration' }, url: 'https://www.mi-is.be/' },
    ],
  },
  {
    slug: 'school',
    icon: '🎒',
    title: {
      ar: 'تسجيل الأولاد بالمدرسة',
      fr: 'Inscrire ses enfants à l’école',
      nl: 'Je kinderen inschrijven op school',
      en: 'Enrolling children in school',
    },
    intro: {
      ar: 'المدرسة إجبارية ببلجيكا من عمر 5 لـ 18 سنة، وببلاش بالمدارس العامة. في مدارس بالفرنسي (Fédération Wallonie-Bruxelles) ومدارس بالهولندي (Vlaanderen)، وببروكسل فيك تختار بينهم.',
      fr: 'L’école est obligatoire de 5 à 18 ans et gratuite dans l’enseignement officiel. À Bruxelles, vous pouvez choisir entre écoles francophones (Fédération Wallonie-Bruxelles) et néerlandophones.',
      nl: 'School is verplicht van 5 tot 18 jaar en gratis in het officieel onderwijs. In Brussel kan je kiezen tussen Nederlandstalige en Franstalige scholen.',
      en: 'School is compulsory from 5 to 18 and free in public schools. In Brussels you can choose between French-speaking (Wallonia-Brussels Federation) and Dutch-speaking schools.',
    },
    steps: {
      ar: [
        'الابتدائي والحضانة: غالباً بتسجّل مباشرة بالمدرسة. اتصل أو روح عالمدرسة واسأل إذا في محل.',
        'أول سنة ثانوي بالمدارس الفرنسية: في استمارة تسجيل موحّدة (formulaire unique d’inscription) بتاخدها من المدرسة الابتدائية، والتسجيل بفترة محددة كل سنة (عادةً بشهر شباط/آذار).',
        'المدارس الهولندية ببروكسل ومدن فلاندرز الكبيرة: في تسجيل مسبق على الإنترنت (aanmelden) بفترة محددة قبل التسجيل النهائي.',
        'الولاد الجدد يلي ما بيحكوا اللغة: في صفوف استقبال (DASPA بالفرنسي / OKAN بالهولندي) لتعلّم اللغة.',
        'خود معك: هوية الولد ووثيقة الإقامة، وآخر شهادة مدرسية إذا موجودة.',
      ],
      fr: [
        'Maternelle et primaire : en général, inscription directement à l’école. Téléphonez ou passez pour savoir s’il reste de la place.',
        '1re secondaire dans l’enseignement francophone : un formulaire unique d’inscription (FUI) est remis par l’école primaire, et les inscriptions ont lieu à une période fixe chaque année (en général février-mars).',
        'Écoles néerlandophones à Bruxelles et dans les grandes villes flamandes : préinscription en ligne (aanmelden) à une période fixe avant l’inscription définitive.',
        'Enfants qui ne parlent pas encore la langue : classes d’accueil DASPA (francophone) ou OKAN (néerlandophone).',
        'Apportez : identité et document de séjour de l’enfant, et le dernier bulletin s’il existe.',
      ],
      nl: [
        'Kleuter- en lager onderwijs: meestal schrijf je rechtstreeks in op school. Bel of ga langs om te vragen of er plaats is.',
        'Eerste middelbaar in het Franstalig onderwijs: de lagere school geeft een uniek inschrijvingsformulier (FUI), en inschrijven gebeurt elk jaar in een vaste periode (meestal februari-maart).',
        'Nederlandstalige scholen in Brussel en grote Vlaamse steden: eerst online aanmelden in een vaste periode, daarna definitief inschrijven.',
        'Kinderen die de taal nog niet spreken: onthaalklassen OKAN (Nederlandstalig) of DASPA (Franstalig).',
        'Neem mee: identiteit en verblijfsdocument van het kind, en het laatste rapport als je dat hebt.',
      ],
      en: [
        'Nursery and primary: usually you enrol directly at the school. Call or visit to ask if there is a place.',
        'First year of secondary in French-speaking schools: the primary school gives a single enrolment form (FUI), and enrolment happens in a fixed period each year (usually February–March).',
        'Dutch-speaking schools in Brussels and big Flemish cities: online pre-registration (aanmelden) in a fixed period before final enrolment.',
        'Children who don’t speak the language yet: reception classes DASPA (French) or OKAN (Dutch).',
        'Bring: the child’s ID and residence document, and the last school report if you have one.',
      ],
    },
    links: [
      { label: { ar: 'التعليم بالفرنسي (enseignement.be)', fr: 'enseignement.be', nl: 'enseignement.be (Franstalig)', en: 'enseignement.be (French-speaking)' }, url: 'https://www.enseignement.be/' },
      { label: { ar: 'التسجيل بالمدارس الهولندية ببروكسل', fr: 'Écoles néerlandophones à Bruxelles', nl: 'Inschrijven in Brussel', en: 'Dutch-speaking schools in Brussels' }, url: 'https://www.inschrijveninbrussel.be/' },
      { label: { ar: 'التعليم بفلاندرز', fr: 'Enseignement flamand', nl: 'Onderwijs Vlaanderen', en: 'Flemish education' }, url: 'https://www.onderwijs.vlaanderen.be/' },
    ],
  },
  {
    slug: 'driving-licence',
    icon: '🚗',
    title: {
      ar: 'تبديل رخصة السواقة',
      fr: 'Échanger son permis de conduire',
      nl: 'Je rijbewijs omruilen',
      en: 'Exchanging your driving licence',
    },
    intro: {
      ar: 'إذا معك رخصة من بلد برا أوروبا وصرت ساكن ببلجيكا، فيك تسوق فيها فترة محدودة. بعدين لازم تبدّلها برخصة بلجيكية، أو تقدّم الامتحانات البلجيكية إذا بلدك ما إله اتفاقية مع بلجيكا.',
      fr: 'Avec un permis d’un pays hors Europe, vous pouvez conduire en Belgique pendant une période limitée après votre inscription. Ensuite, il faut l’échanger contre un permis belge, ou passer les examens belges si votre pays n’a pas d’accord avec la Belgique.',
      nl: 'Met een rijbewijs van buiten Europa mag je na je inschrijving nog een beperkte tijd in België rijden. Daarna moet je het omruilen voor een Belgisch rijbewijs, of de Belgische examens afleggen als je land geen akkoord heeft met België.',
      en: 'With a licence from outside Europe, you may drive in Belgium for a limited time after registering. Then you must exchange it for a Belgian licence, or take the Belgian exams if your country has no agreement with Belgium.',
    },
    steps: {
      ar: [
        'اسأل بلديتك (قسم رخص السواقة) إذا رخصة بلدك بتتبدّل مباشرة. القائمة بتتغير، فلا تعتمد على كلام الناس.',
        'خود معك: رخصتك الأصلية، الهوية أو الإقامة، صورة شمسية، وأحياناً ترجمة رسمية للرخصة.',
        'البلدية بتبعت رخصتك للتحقق، وبعدها بتاخد الرخصة البلجيكية (في رسوم صغيرة).',
        'إذا بلدك ما إله اتفاقية: لازم تقدّم امتحان النظري والعملي ببلجيكا، بس ممكن تستفيد من تسهيلات بسبب خبرتك.',
        'رخص دول الاتحاد الأوروبي ما بتحتاج تبديل.',
      ],
      fr: [
        'Demandez au service Permis de conduire de votre commune si le permis de votre pays peut être échangé directement. La liste change : ne vous fiez pas au bouche-à-oreille.',
        'Apportez : votre permis original, identité ou titre de séjour, une photo d’identité et parfois une traduction officielle du permis.',
        'La commune fait vérifier votre permis, puis vous délivre le permis belge (petite redevance).',
        'Si votre pays n’a pas d’accord : il faut réussir l’examen théorique et pratique en Belgique, avec parfois des facilités grâce à votre expérience.',
        'Les permis des pays de l’Union européenne ne doivent pas être échangés.',
      ],
      nl: [
        'Vraag aan de dienst Rijbewijzen van je gemeente of het rijbewijs van je land rechtstreeks kan worden omgeruild. De lijst verandert: vertrouw niet op wat mensen zeggen.',
        'Neem mee: je originele rijbewijs, identiteit of verblijfskaart, een pasfoto en soms een officiële vertaling.',
        'De gemeente laat je rijbewijs controleren en geeft je daarna een Belgisch rijbewijs (kleine retributie).',
        'Heeft je land geen akkoord: dan moet je het theorie- en praktijkexamen in België afleggen, soms met vrijstellingen door je ervaring.',
        'Rijbewijzen uit de Europese Unie moeten niet omgeruild worden.',
      ],
      en: [
        'Ask your commune’s driving licence desk whether your country’s licence can be exchanged directly. The list changes: don’t rely on word of mouth.',
        'Bring: your original licence, ID or residence card, a passport photo and sometimes an official translation.',
        'The commune has your licence checked, then issues a Belgian licence (small fee).',
        'If your country has no agreement: you must pass the Belgian theory and practical exams, sometimes with exemptions thanks to your experience.',
        'Licences from European Union countries don’t need to be exchanged.',
      ],
    },
    links: [
      { label: { ar: 'وزارة النقل – رخص السواقة', fr: 'SPF Mobilité – permis de conduire', nl: 'FOD Mobiliteit – rijbewijs', en: 'FPS Mobility – driving licence' }, url: 'https://mobilit.belgium.be/' },
    ],
  },
]

export const guideBySlug = (slug: string) => GUIDES.find((g) => g.slug === slug)
