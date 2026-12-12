import type { LevelCurriculum } from '../types';
import { BASE_DIAG_COMMON } from './curricula_2bac';

const r = String.raw;

export const CURRICULA_1BAC_TC: Record<string, LevelCurriculum> = {
  // =========================================================================
  // 1BAC SCIENCES MATHÉMATIQUES — SEMESTRE 1 (7h/semaine, 15 semaines)
  // =========================================================================
  '1BSM_S1': {
    key: '1BSM_S1',
    trackCode: '1BSM',
    semester: 1,
    name: 'الأولى باكالوريا علوم رياضية — الأسدس الأول',
    nameFR: '1ère Bac Sciences Mathématiques — Semestre I',
    short: '1BAC SM · S1',
    cover: 'السنة الأولى من سلك الباكالوريا — مسلك العلوم الرياضية',
    coverFR: r`1\textsuperscript{ère} Bac Sc. Math.`,
    weeklyHours: 7,
    file: 'cahier_textes_1BAC_SM_S1',
    defaultClasses: ['1BAC SM1', '1BAC SM2'],
    diagnosticItems: [
      ...BASE_DIAG_COMMON,
      { id: 'D4', badge: 'دعم 1', ar: 'المنطق الأولي، المعادلات والمتراجحات من الدرجة 2 والحدوديات', fr: 'Équations/inéquations du 2nd degré et polynômes' },
      { id: 'D5', badge: 'دعم 2', ar: 'عموميات حول الدوال، الحساب المثلثي والحساب المتجهي (TCS)', fr: 'Généralités sur les fonctions, trigonométrie et vecteurs' },
    ],
    chapters: [
      {
        id: 'L1',
        ar: 'مبادئ في المنطق',
        fr: 'Notions de Logique',
        h: 12,
        w: '1 – 2',
        capacities: [
          'استعمال المكممات الكونية والوجودية وترجمة عبارات رياضية ونفيها',
          'التمييز بين أنواع الاستدلال الرياضي (الخلف، فصل الحالات، المضاد للعكس، المثال المضاد، الترجع) وتوظيفها بدقة',
        ],
        capacitiesFR: [
          'Manipuler les quantificateurs, connecteurs et négation de propositions',
          'Maîtriser les raisonnements (absurde, contraposée, disjonction des cas, récurrence)',
        ],
        sections: [
          {
            ar: 'I. العبارات والعمليات المنطقية والمكممات',
            fr: 'I. Propositions, connecteurs et quantificateurs',
            items: [
              { badge: 'نشاط بنائي', ar: 'أنشطة استكشافية حول صحة العبارات واستعمال المكممات في الرياضيات', fr: 'Activité : vérité des propositions et quantificateurs', weight: 1 },
              { badge: 'تعريف', ar: r`العبارة، الدالة العبارية، المكمم الكوني $\forall$ والمكمم الوجودي $\exists$ و$\exists!$`, fr: r`Proposition, fonction propositionnelle, $\forall, \exists, \exists!$`, weight: 1.5 },
              { badge: 'خاصية', ar: 'العمليات المنطقية (النفي، العطف، الفصل، الاستلزام، التكافؤ) وجداول الحقيقة', fr: 'Connecteurs logiques et tables de vérité', weight: 1.5 },
              { badge: 'خاصية', ar: 'القوانين المنطقية (موركان، التجميعية، التوزيعية، التكافؤ والاستلزام المضاد للعكس)', fr: 'Lois logiques : De Morgan, contraposée', weight: 1.5 },
            ],
          },
          {
            ar: 'II. أنماط الاستدلال الرياضي',
            fr: 'II. Modes de raisonnement mathématique',
            items: [
              { badge: 'طريقة', ar: 'الاستدلال الاستنتاجي، الاستدلال بالمثال المضاد، وفصل الحالات', fr: 'Déduction, contre-exemple et disjonction des cas', weight: 1.5 },
              { badge: 'طريقة', ar: 'الاستدلال بالخلف والاستدلال بالتكافؤات المتتالية', fr: "Raisonnement par l'absurde et par équivalences successives", weight: 1.5 },
              { badge: 'طريقة', ar: 'مبدأ الاستدلال بالترجع (الترجع البسيط والترجع القوي) وتطبيقات', fr: 'Raisonnement par récurrence simple et forte', weight: 2 },
            ],
          },
        ],
      },
      {
        id: 'L2',
        ar: 'المجموعات والتطبيقات',
        fr: 'Ensembles et Applications',
        h: 16,
        w: '3 – 5',
        capacities: [
          'إتقان العمليات على المجموعات (التقاطع، الاتحاد، المتمم، الفرق التماثلي، الجداء الديكارتي) وقوانين موركان',
          'تحديد طبيعة تطبيق (تبايني، شمولي، تقابلي)، وتحديد التطبيق العكسي ومركب تطبيقين والصورة المباشرة والعكسية',
        ],
        capacitiesFR: [
          'Maîtriser les opérations sur les ensembles et les lois de De Morgan',
          'Étudier injectivité, surjectivité, bijectivité, réciproque et composition',
        ],
        sections: [
          {
            ar: 'I. المجموعات والعمليات عليها',
            fr: 'I. Ensembles et opérations',
            items: [
              { badge: 'تعريف', ar: r`تحديد مجموعة بالإدراك أو بالتفصيل، التضمن والتساوي، ومجموعة الأجزاء $\mathcal{P}(E)$`, fr: r`Inclusion, égalité et ensemble des parties $\mathcal{P}(E)$`, weight: 1.5 },
              { badge: 'خاصية', ar: 'التقاطع، الاتحاد، المتمم، الفرق $A\\setminus B$، الفرق التماثلي $A\\Delta B$ والجداء الديكارتي', fr: 'Intersection, réunion, complémentaire, différence symétrique', weight: 2 },
              { badge: 'تطبيق', ar: 'البراهين في نظرية المجموعات وقوانين التوزيعية وموركان', fr: 'Démonstrations sur les ensembles', weight: 1.5 },
            ],
          },
          {
            ar: 'II. التطبيقات: التباين والشمول والتقابل',
            fr: 'II. Applications : injection, surjection, bijection',
            items: [
              { badge: 'تعريف', ar: 'التطبيق، التساوي، القصور والتمديد، والصورة المباشرة والصورة العكسية لمجموعة', fr: 'Application, restriction, image directe et réciproque', weight: 2 },
              { badge: 'تعريف', ar: 'التطبيق التبايني، التطبيق الشمولي، التطبيق التقابلي والتطبيق العكسي $f^{-1}$', fr: 'Injection, surjection, bijection et réciproque', weight: 2.5 },
              { badge: 'خاصية', ar: r`مركب تطبيقين $g\circ f$، وخاصيات التباين والشمول والتقابل مع التركيب`, fr: r`Composition $g\circ f$ et propriétés`, weight: 2 },
            ],
          },
        ],
      },
      {
        id: 'L3',
        ar: 'عموميات حول الدوال العددية',
        fr: 'Généralités sur les Fonctions Numériques',
        h: 16,
        w: '5 – 7',
        capacities: [
          'دراسة الدوال المكبورة والمصغورة والمحدودة والدورية والرتابة والمطاريف',
          'تحديد رتابة مركب دالتين والجزء الصحيح $E(x)$ ودراسة الدوال المرجعية وتمثيلها وحل معادلات ومتراجحات مبيانيا',
        ],
        capacitiesFR: [
          'Étudier fonctions bornées, périodiques, monotonie et extremums',
          'Étudier composée de fonctions, partie entière E(x) et résolutions graphiques',
        ],
        sections: [
          {
            ar: 'I. الخاصيات العامة للدوال',
            fr: 'I. Propriétés générales des fonctions',
            items: [
              { badge: 'تذكير', ar: 'مجموعة التعريف، الزوجية، الفردية وعناصر التماثل لمبيان دالة', fr: 'Domaine, parité et éléments de symétrie', weight: 1.5 },
              { badge: 'تعريف', ar: 'الدوال المكبورة، المصغورة، المحدودة — المطاريف المطلقة والنسبية', fr: 'Fonctions majorées, minorées, bornées et extremums', weight: 2 },
              { badge: 'تعريف', ar: 'الدالة الدورية — دالة الجزء الصحيح $x\\mapsto E(x)$ وخاصياتها ومنحناها', fr: 'Périodicité et fonction partie entière E(x)', weight: 2 },
            ],
          },
          {
            ar: 'II. الرتابة ومركب دالتين والدوال المرجعية',
            fr: 'II. Monotonie, composition et fonctions usuelles',
            items: [
              { badge: 'خاصية', ar: 'تغيرات ورتابة $f+\\lambda$، $\\lambda f$، $g\\circ f$ ومقارنة دالتين', fr: 'Variations des opérations et composée g∘f', weight: 2 },
              { badge: 'تطبيق', ar: r`دراسة وتمثيل $ax^3$، $\sqrt{x+a}$، والدوال المرتبطة بالجزء الصحيح والقيمة المطلقة`, fr: 'Représentation des fonctions usuelles et partie entière', weight: 2 },
              { badge: 'TICE', ar: 'استغلال GeoGebra لتحديد صورة مجال وحل معادلات ومتراجحات بارامترية مبيانيا', fr: 'Exploitation graphique avec GeoGebra', weight: 1.5 },
            ],
          },
        ],
      },
      {
        id: 'L4',
        ar: 'المرجح في المستوى',
        fr: 'Barycentre dans le Plan',
        h: 8,
        w: '8',
        capacities: [
          'إنشاء مرجح نقط متزنة واستعمال خاصيتي الثبات والتجميعية وإحداثيات المرجح',
          'توظيف المرجح في إثبات استقامية نقط وتلاقي مستقيمات وتحديد مجموعات نقط هندسية',
        ],
        capacitiesFR: [
          'Construire le barycentre et utiliser homogénéité et associativité',
          'Démontrer alignement, concours et déterminer des lieux géométriques',
        ],
        sections: [
          {
            ar: 'I. مرجح نقطتين وعدة نقط وتطبيقاته',
            fr: 'I. Barycentre et applications géométriques',
            items: [
              { badge: 'تعريف', ar: 'مرجح نقطتين، الخاصية المميزة، الثبات، الإحداثيات ومركز الثقل', fr: 'Barycentre de 2 points, caractérisation et coordonnées', weight: 2 },
              { badge: 'خاصية', ar: 'تعميم لـ n نقطة، التجميعية، إثبات الاستقامية وتلاقي المستقيمات ومجموعات النقط', fr: 'Associativité, alignement, concours et ensembles de points', weight: 3 },
            ],
          },
        ],
      },
      {
        id: 'L5',
        ar: 'الجداء السلمي في المستوى وتطبيقاته',
        fr: 'Produit Scalaire dans le Plan',
        h: 16,
        w: '9 – 11',
        capacities: [
          'توظيف الصيغة التحليلية للجداء السلمي والمتجهة المنظمية لحساب مسافة نقطة عن مستقيم وزوايا مثلث',
          'تحديد معادلة ديكارتية وتمثيل بارامتري لدائرة ودراسة تقاطع دائرة ومستقيم ومعادلة المماس',
        ],
        capacitiesFR: [
          'Utiliser produit scalaire analytique, vecteur normal et distance point-droite',
          'Déterminer équations cartésienne et paramétrique d’un cercle et tangentes',
        ],
        sections: [
          {
            ar: 'I. الجداء السلمي التحليلي والمستقيم',
            fr: 'I. Produit scalaire analytique et droite',
            items: [
              { badge: 'تذكير', ar: 'الجداء السلمي، مبرهنة الكاشي، مبرهنة المتوسط وقانون الجيوب', fr: 'Produit scalaire, Al-Kashi, médiane', weight: 2 },
              { badge: 'خاصية', ar: 'الصيغة التحليلية للجداء السلمي و$\\det(\\vec{u},\\vec{v})$، حساب $\\cos\\theta$ و$\\sin\\theta$ ومساحة مثلث', fr: 'Expression analytique, cosθ, sinθ et aire', weight: 2 },
              { badge: 'خاصية', ar: 'المتجهة المنظمية على مستقيم، التعامد، ومسافة نقطة عن مستقيم', fr: 'Vecteur normal et distance point-droite', weight: 2 },
            ],
          },
          {
            ar: 'II. الدراسة التحليلية للدائرة',
            fr: 'II. Étude analytique du cercle',
            items: [
              { badge: 'تعريف', ar: r`معادلة ديكارتية لدائرة (بمركز وشعاع أو بقطر)، وتمثيل بارامتري لدائرة`, fr: 'Équation cartésienne et représentation paramétrique du cercle', weight: 2.5 },
              { badge: 'طريقة', ar: r`دراسة المجموعة $x^2+y^2+ax+by+c=0$ والأوضاع النسبية لدائرة ومستقيم`, fr: 'Ensemble de points et intersection droite-cercle', weight: 2.5 },
              { badge: 'تطبيق', ar: 'معادلة المماس لدائرة والحل المبياني لمتراجحات تحددها دائرة', fr: 'Tangente au cercle et régions du plan', weight: 2 },
            ],
          },
        ],
      },
      {
        id: 'L6',
        ar: 'الحساب المثلثي',
        fr: 'Calcul Trigonométrique',
        h: 10,
        w: '11 – 13',
        capacities: [
          'البرهان على صيغ التحويل باستعمال الجداء السلمي وتوظيفها في التبسيط',
          'حل معادلات ومتراجحات مثلثية ومعادلات من الشكل a cos x + b sin x = c',
        ],
        capacitiesFR: [
          'Démontrer et appliquer les formules d’addition, duplication et factorisation',
          'Résoudre équations et inéquations trigonométriques',
        ],
        sections: [
          {
            ar: 'I. صيغ التحويل والمعادلات المثلثية',
            fr: 'I. Formules de transformation et équations',
            items: [
              { badge: 'خاصية', ar: 'صيغ الجمع $\\cos(a\\pm b)$، $\\sin(a\\pm b)$، $\\tan(a\\pm b)$ وصيغ الضعف', fr: 'Formules d’addition et de duplication', weight: 2 },
              { badge: 'خاصية', ar: 'تحويل جداء إلى مجموع، ومجموع إلى جداء، وتعبير $\\cos x, \\sin x$ بدلالة $\\tan\\frac{x}{2}$', fr: 'Transformation produit↔somme et tangente de l’arc moitié', weight: 2 },
              { badge: 'طريقة', ar: r`تحويل $a\cos x+b\sin x$ وحل المعادلات والمتراجحات المثلثية في مجالات معطاة`, fr: 'Équations a cos x + b sin x = c et inéquations', weight: 2.5 },
            ],
          },
        ],
      },
      {
        id: 'L7',
        ar: 'المتتاليات العددية',
        fr: 'Suites Numériques',
        h: 12,
        w: '13 – 15',
        capacities: [
          'دراسة رتابة ومحدودية متتالية باستعمال الترجع وتحديد الحد العام والمجموع',
          'دراسة متتاليات حسابية وهندسية ومتتاليات تؤول إليها (أو متجانسة) في مسائل رياضية',
        ],
        capacitiesFR: [
          'Étudier monotonie et bornes par récurrence',
          'Maîtriser suites arithmétiques, géométriques et arithmético-géométriques',
        ],
        sections: [
          {
            ar: 'I. عموميات والرتابة والمحدودية',
            fr: 'I. Généralités, monotonie et bornes',
            items: [
              { badge: 'تعريف', ar: 'طرق تعريف متتالية (صيغة صريحة، ترجعية)، الرتابة والمحدودية باستعمال الترجع', fr: 'Définition d’une suite, monotonie et suites bornées', weight: 2.5 },
            ],
          },
          {
            ar: 'II. المتتاليات الحسابية والهندسية',
            fr: 'II. Suites arithmétiques et géométriques',
            items: [
              { badge: 'خاصية', ar: 'المتتالية الحسابية والمتتالية الهندسية: الحد العام، خاصية الوسط والمجموع', fr: 'Terme général et sommes de termes consécutifs', weight: 2.5 },
              { badge: 'تطبيق', ar: r`المتتاليات الترجعية $u_{n+1}=au_n+b$ و $u_{n+1}=\frac{au_n+b}{cu_n+d}$ باستعمال متتالية مساعدة`, fr: 'Suites récurrentes et homographiques via suite auxiliaire', weight: 3 },
            ],
          },
        ],
      },
    ],
    weeks: [
      [['L1', 7]], [['DM1g', 0], ['L1', 5], ['L2', 2]], [['DM1c', 1], ['L2', 6]], [['L2', 7]], [['L2', 1], ['L3', 4], ['DS1', 2]],
      [['DS1c', 2], ['L3', 5]], [['L3', 7]], [['DM2g', 0], ['L4', 7]], [['DM2c', 1], ['L4', 1], ['L5', 5]], [['L5', 7]],
      [['L5', 4], ['DS2', 2], ['L6', 1]], [['DS2c', 2], ['L6', 5]], [['DM3g', 0], ['L6', 4], ['L7', 3]], [['DM3c', 1], ['L7', 4], ['DS3', 2]], [['L7', 5], ['DS3c', 2]],
    ],
    evals: [
      { id: 'DM1', type: 'DM', n: 1, g: 'DM1g', c: 'DM1c', after: 'L1', ch: 'المنطق + المجموعات والتطبيقات', chFR: 'Logique, ensembles & applications' },
      { id: 'DS1', type: 'DS', n: 1, g: 'DS1', c: 'DS1c', after: 'L2', ch: 'مبادئ في المنطق + المجموعات والتطبيقات', chFR: 'Logique, ensembles & applications', comp: [['مبادئ في المنطق', 45], ['المجموعات والتطبيقات', 55]] },
      { id: 'DM2', type: 'DM', n: 2, g: 'DM2g', c: 'DM2c', after: 'L3', ch: 'عموميات حول الدوال + المرجح', chFR: 'Fonctions & barycentre' },
      { id: 'DS2', type: 'DS', n: 2, g: 'DS2', c: 'DS2c', after: 'L5', ch: 'عموميات حول الدوال + المرجح + الجداء السلمي', chFR: 'Fonctions, barycentre & produit scalaire', comp: [['عموميات حول الدوال', 35], ['المرجح', 25], ['الجداء السلمي', 40]] },
      { id: 'DM3', type: 'DM', n: 3, g: 'DM3g', c: 'DM3c', after: 'L6', ch: 'الحساب المثلثي + المتتاليات العددية', chFR: 'Trigonométrie & suites' },
      { id: 'DS3', type: 'DS', n: 3, g: 'DS3', c: 'DS3c', after: 'L7', ch: 'الحساب المثلثي + المتتاليات العددية', chFR: 'Trigonométrie & suites', comp: [['الحساب المثلثي', 45], ['المتتاليات العددية', 55]] },
    ],
  },

  // =========================================================================
  // 1BAC SCIENCES MATHÉMATIQUES — SEMESTRE 2 (7h/semaine, 14 semaines)
  // =========================================================================
  '1BSM_S2': {
    key: '1BSM_S2',
    trackCode: '1BSM',
    semester: 2,
    name: 'الأولى باكالوريا علوم رياضية — الأسدس الثاني',
    nameFR: '1ère Bac Sciences Mathématiques — Semestre II',
    short: '1BAC SM · S2',
    cover: 'السنة الأولى من سلك الباكالوريا — مسلك العلوم الرياضية',
    coverFR: r`1\textsuperscript{ère} Bac Sc. Math.`,
    weeklyHours: 7,
    file: 'cahier_textes_1BAC_SM_S2',
    defaultClasses: ['1BAC SM1', '1BAC SM2'],
    diagnosticItems: [
      { id: 'D1', badge: 'تذكير', ar: 'حصيلة الأسدس الأول ومراجعة الحساب المثلثي والتعميل في الحدوديات', fr: 'Bilan S1, trigonométrie et factorisation' },
    ],
    chapters: [
      {
        id: 'L1',
        ar: 'نهاية دالة عددية',
        fr: "Limite d'une Fonction Numérique",
        h: 14,
        w: '1 – 2',
        capacities: [
          'إتقان حساب النهايات باستعمال التعميل، المرافق، التغيير، والنهايات المثلثية والمقارنة',
        ],
        capacitiesFR: ['Calculer les limites et utiliser comparaison et limites trigonométriques'],
        sections: [
          {
            ar: 'I. النهاية في نقطة وعند اللانهاية',
            fr: 'I. Limites en un point et à l’infini',
            items: [
              { badge: 'تعريف', ar: 'التعريف بالكممات (مقاربة أولية) للنهاية المنتهية واللامنتهية واليمين واليسار', fr: 'Limites finies/infinies, à droite et à gauche', weight: 2 },
              { badge: 'خاصية', ar: 'العمليات على النهايات والأشكال غير المحددة وتقنيات إزالتها', fr: 'Opérations et levée des formes indéterminées', weight: 3 },
              { badge: 'خاصية', ar: r`النهايات بالترتيب والمقارنة والتأطير والنهايات المثلثية ($\frac{\sin x}{x}$, $\frac{1-\cos x}{x^2}$)`, fr: 'Comparaison, encadrement et limites trigonométriques', weight: 3 },
            ],
          },
        ],
      },
      {
        id: 'L2',
        ar: 'الدوران في المستوى',
        fr: 'La Rotation dans le Plan',
        h: 8,
        w: '3',
        capacities: [
          'التعرف على الدوران ومركب دورانات واستعماله في الإثبات الهندسي وإنشاء أشكال',
        ],
        capacitiesFR: ['Maîtriser la rotation, sa composée et ses applications géométriques'],
        sections: [
          {
            ar: 'I. الدوران وخاصياته المميزة',
            fr: 'I. Rotation et propriétés caractéristiques',
            items: [
              { badge: 'تعريف', ar: 'الدوران، الخاصية المميزة، الحفاظ على المسافات والزوايا الموجهة والمرجح', fr: 'Rotation, conservation des distances, angles et barycentre', weight: 2.5 },
              { badge: 'تطبيق', ar: 'صور الأشكال الاعتيادية (مستقيم، قطعة، دائرة) وحل مسائل هندسية', fr: 'Images des figures usuelles et géométrie plane', weight: 2.5 },
            ],
          },
        ],
      },
      {
        id: 'L3',
        ar: 'الاشتقاق ودراسة الدوال وتمثيلها',
        fr: 'Dérivation et Étude des Fonctions',
        h: 22,
        w: '4 – 7',
        capacities: [
          'دراسة قابلية الاشتقاق في نقطة وتحديد معادلة المماس وأنصاف المماس والمشتقة الأولى والثانية',
          'إنجاز دراسة شاملة لدوال حدودية، جذرية، لاجذرية ومثلثية وإنشاء منحنياتها',
        ],
        capacitiesFR: [
          'Étudier dérivabilité en un point, équations de tangentes et fonctions dérivées',
          'Réaliser une étude complète de fonctions usuelles et irrationnelles et tracer leurs courbes',
        ],
        sections: [
          {
            ar: 'I. الاشتقاق والعمليات',
            fr: 'I. Dérivation et opérations',
            items: [
              { badge: 'تعريف', ar: 'الاشتقاق في نقطة، على اليمين واليسار، التأويل الهندسي والتقريب التآلفي', fr: 'Dérivabilité, demi-tangentes et approximation affine', weight: 2.5 },
              { badge: 'خاصية', ar: 'مشتقات الدوال الاعتيادية، العمليات، ومشتقة مركب دالتين $g(ax+b)$', fr: 'Dérivées usuelles et opérations', weight: 3 },
            ],
          },
          {
            ar: 'II. تطبيقات الاشتقاق والفروع اللانهائية',
            fr: 'II. Applications, branches infinies et courbes',
            items: [
              { badge: 'مبرهنة', ar: 'الرتابة والمطاريف، التقعر ونقط الانعطاف باستعمال المشتقة الثانية', fr: 'Monotonie, extremums, concavité et inflexion', weight: 3 },
              { badge: 'طريقة', ar: 'الفروع اللانهائية (المقاربات المائلة، الفروع الشلجمية) وعناصر التماثل', fr: 'Asymptotes obliques, branches paraboliques et symétries', weight: 3 },
              { badge: 'TICE', ar: 'دراسة شاملة لدوال مثلثية ولاجذرية وتمثيلها باستعمال GeoGebra', fr: 'Étude complète de fonctions et GeoGebra', weight: 3 },
            ],
          },
        ],
      },
      {
        id: 'L4',
        ar: 'مبادئ في الحسابيات في ℤ',
        fr: 'Arithmétique dans ℤ',
        h: 12,
        w: '8 – 10',
        capacities: [
          'توظيف قابلية القسمة في ℤ، خوارزمية إقليدس، الأعداد الأولية والموافقات بترديد n في حل مسائل',
        ],
        capacitiesFR: ['Utiliser divisibilité dans ℤ, PGCD, PPCM, décomposition et congruences'],
        sections: [
          {
            ar: 'I. قابلية القسمة، الأعداد الأولية والموافقات',
            fr: 'I. Divisibilité, nombres premiers et congruences',
            items: [
              { badge: 'تعريف', ar: r`قابلية القسمة في $\mathbb{Z}$ والقسمة الإقليدية في $\mathbb{Z}$`, fr: 'Divisibilité et division euclidienne dans ℤ', weight: 2.5 },
              { badge: 'خاصية', ar: 'الأعداد الأولية، التفكيك إلى عوامل أولية، القاسم المشترك الأكبر والمضاعف المشترك الأصغر', fr: 'Nombres premiers, PGCD et PPCM', weight: 3 },
              { badge: 'تعريف', ar: r`الموافقة بترديد $n$ ($\equiv [n]$)، الخاصيات، وحل المعادلات في $\mathbb{Z}/n\mathbb{Z}$`, fr: 'Congruence modulo n et résolution d’équations', weight: 3.5 },
            ],
          },
        ],
      },
      {
        id: 'L5',
        ar: 'التعداد',
        fr: 'Dénombrement',
        h: 10,
        w: '10 – 12',
        capacities: [
          'تحديد رئيسي مجموعة منتهية وتطبيق المبدأ الأساسي للتعداد والترتيبات والتبديلات والتأليفات وصيغة الحدانية',
        ],
        capacitiesFR: ['Calculer cardinaux, arrangements, permutations, combinaisons et formule du binôme'],
        sections: [
          {
            ar: 'I. المجموعات المنتهية وصيغ التعداد',
            fr: 'I. Ensembles finis et formules de dénombrement',
            items: [
              { badge: 'خاصية', ar: 'رئيسي مجموعة منتهية، مبدأ الضم والاختزال، والمبدأ الأساسي للتعداد', fr: 'Cardinal d’un ensemble fini et principe multiplicatif', weight: 2.5 },
              { badge: 'تعريف', ar: r`الترتيبات بتكرار وبدون تكرار $A_n^p$، التبديلات $n!$، والتأليفات $C_n^p$ ومثلث باسكال`, fr: 'Arrangements, permutations, combinaisons et Pascal', weight: 3 },
              { badge: 'مبرهنة', ar: 'صيغة الحدانية لنيوتن وتطبيقاتها ومسائل السحب', fr: 'Formule du binôme de Newton et applications', weight: 2.5 },
            ],
          },
        ],
      },
      {
        id: 'L6',
        ar: 'المتجهات وتحليلية الفضاء والجداء السلمي في الفضاء',
        fr: "Géométrie dans l'Espace",
        h: 17,
        w: '12 – 14',
        capacities: [
          'دراسة الاستقامية والاستوائية والتمثيل البارامتري والمعادلة الديكارتية لمستقيم ومستوى',
          'توظيف الجداء السلمي في الفضاء لحساب المسافات ومعادلة مستوى ومعادلة فلكة',
        ],
        capacitiesFR: [
          'Étudier colinéarité, coplanarité et représentations cartésiennes/paramétriques dans l’espace',
          'Utiliser le produit scalaire dans l’espace pour les distances, plans et sphères',
        ],
        sections: [
          {
            ar: 'I. المتجهات والتحليلية في الفضاء',
            fr: 'I. Vecteurs et géométrie analytique',
            items: [
              { badge: 'تعريف', ar: 'الحساب المتجهي في الفضاء، استقامية واستوائية المتجهات والمحددة في الفضاء', fr: 'Vecteurs, colinéarité, coplanarité et déterminant', weight: 3 },
              { badge: 'خاصية', ar: 'التمثيل البارامتري لمستقيم ومستوى، المعادلة الديكارتية لمستوى والأوضاع النسبية', fr: 'Représentations paramétriques, équation de plan et intersections', weight: 3.5 },
            ],
          },
          {
            ar: 'II. الجداء السلمي في الفضاء',
            fr: 'II. Produit scalaire dans l’espace',
            items: [
              { badge: 'تعريف', ar: 'الجداء السلمي في الفضاء، المنظم، المتجهة المنظمية ومسافة نقطة عن مستوى', fr: 'Produit scalaire, vecteur normal et distance point-plan', weight: 3 },
              { badge: 'تعريف', ar: 'تقديم الفلكة ومعادلتها الديكارتية وتقاطعها مع مستوى ومستقيم', fr: 'Introduction à la sphère et positions relatives', weight: 3 },
            ],
          },
        ],
      },
    ],
    weeks: [
      [['L1', 7]], [['DM1g', 0], ['L1', 7]], [['DM1c', 1], ['L2', 6]], [['L2', 2], ['L3', 3], ['DS1', 2]], [['DS1c', 2], ['L3', 5]],
      [['DM2g', 0], ['L3', 7]], [['DM2c', 1], ['L3', 6]], [['L3', 1], ['L4', 6]], [['L4', 5], ['DS2', 2]], [['DS2c', 2], ['L4', 1], ['L5', 4]],
      [['DM3g', 0], ['L5', 6], ['L6', 1]], [['DM3c', 1], ['L6', 6]], [['L6', 5], ['DS3', 2]], [['DS3c', 2], ['L6', 5]],
    ],
    evals: [
      { id: 'DM1', type: 'DM', n: 1, g: 'DM1g', c: 'DM1c', after: 'L1', ch: 'النهايات + الدوران في المستوى', chFR: 'Limites & rotation' },
      { id: 'DS1', type: 'DS', n: 1, g: 'DS1', c: 'DS1c', after: 'L2', ch: 'النهايات + الدوران في المستوى', chFR: 'Limites & rotation', comp: [['النهايات', 60], ['الدوران', 40]] },
      { id: 'DM2', type: 'DM', n: 2, g: 'DM2g', c: 'DM2c', after: 'L3', ch: 'الاشتقاق ودراسة الدوال', chFR: 'Dérivation & étude de fonctions' },
      { id: 'DS2', type: 'DS', n: 2, g: 'DS2', c: 'DS2c', after: 'L4', ch: 'الاشتقاق ودراسة الدوال + الحسابيات في Z', chFR: 'Fonctions & arithmétique', comp: [['الاشتقاق والدوال', 60], ['الحسابيات في ℤ', 40]] },
      { id: 'DM3', type: 'DM', n: 3, g: 'DM3g', c: 'DM3c', after: 'L5', ch: 'التعداد + الهندسة الفضائية', chFR: 'Dénombrement & espace' },
      { id: 'DS3', type: 'DS', n: 3, g: 'DS3', c: 'DS3c', after: 'L6', ch: 'التعداد + الهندسة الفضائية', chFR: 'Dénombrement & espace', comp: [['التعداد', 35], ['الهندسة الفضائية', 65]] },
    ],
  },

  // =========================================================================
  // 1BAC SCIENCES EXPÉRIMENTALES — SEMESTRE 1 (60h + 15h = 75h, 15 semaines)
  // =========================================================================
  '1BSE_S1': {
    key: '1BSE_S1',
    legacyKey: 'cdt-1bacse-s1-v1',
    trackCode: '1BSE',
    semester: 1,
    name: 'الأولى باكالوريا علوم تجريبية — الأسدس الأول',
    nameFR: '1ère Bac Sciences Expérimentales — Semestre I',
    short: '1BAC SE · S1',
    cover: 'السنة الأولى من سلك الباكالوريا — مسلك العلوم التجريبية',
    coverFR: r`1\textsuperscript{ère} Bac Sc. Exp.`,
    weeklyHours: 5,
    file: 'cahier_textes_1BAC_SE_S1',
    defaultClasses: ['1BAC SE1', '1BAC SE2'],
    diagnosticItems: [
      ...BASE_DIAG_COMMON,
      { id: 'D4', badge: 'دعم 1', ar: 'الحساب الجبري، المعادلات والمتراجحات من الدرجة الثانية، وإشارة ثلاثية الحدود', fr: 'Calcul algébrique, second degré, signe du trinôme' },
      { id: 'D5', badge: 'دعم 2', ar: 'الترتيب في ℝ، القيمة المطلقة، والتأطير', fr: 'Ordre dans ℝ, valeur absolue, encadrement' },
      { id: 'D6', badge: 'دعم 3', ar: 'الدوال العددية (الجذع المشترك): الحدودية والمتخاطة', fr: 'Fonctions numériques du tronc commun' },
      { id: 'D7', badge: 'دعم 4', ar: 'الحساب المتجهي، المستقيم في المستوى، والحساب المثلثي', fr: 'Calcul vectoriel, droite et trigonométrie' },
    ],
    chapters: [
      {
        id: 'L1',
        ar: 'مبادئ في المنطق',
        fr: 'Notions de Logique',
        h: 7,
        w: '1 – 2',
        capacities: [
          'استعمال المكممات والروابط المنطقية ونفي عبارة رياضية',
          'توظيف أنواع الاستدلال الرياضي المناسبة (المثال المضاد، الخلف، فصل الحالات، المضاد للعكس، الترجع)',
        ],
        capacitiesFR: [
          'Utiliser quantificateurs, connecteurs et négation de propositions',
          'Choisir et appliquer le raisonnement adapté (absurde, contraposée, récurrence)',
        ],
        sections: [
          {
            ar: 'I. العبارات والعمليات المنطقية',
            fr: 'I. Propositions et connecteurs',
            items: [
              { badge: 'نشاط بنائي', ar: 'نشاط تمهيدي: تمييز العبارات الرياضية وتحديد قيم حقيقتها', fr: 'Activité : distinction de propositions et valeurs de vérité', weight: 0.5 },
              { badge: 'تعريف', ar: r`العبارة، الدالة العبارية، والمكممات ($\forall, \exists$)`, fr: r`Proposition, fonction propositionnelle, quantificateurs $\forall,\exists$`, weight: 1 },
              { badge: 'تعريف', ar: 'نفي عبارة، العطف والفصل المنطقيان', fr: 'Négation, conjonction, disjonction', weight: 1 },
              { badge: 'تعريف', ar: 'الاستلزام والتكافؤ المنطقي', fr: r`Implication $\Rightarrow$ et équivalence $\Leftrightarrow$`, weight: 1 },
              { badge: 'خاصية', ar: 'القوانين المنطقية: قانونا موركان، الاستلزام المضاد للعكس', fr: 'Lois logiques : De Morgan, contraposée', weight: 1 },
            ],
          },
          {
            ar: 'II. أنواع الاستدلالات',
            fr: 'II. Types de raisonnement',
            items: [
              { badge: 'طريقة', ar: 'الاستدلال بالمثال المضاد والاستدلال بالخلف', fr: "Contre-exemple, raisonnement par l'absurde", weight: 1 },
              { badge: 'طريقة', ar: 'فصل الحالات والتكافؤات المتتالية والاستلزام المضاد للعكس', fr: 'Disjonction des cas, équivalences, contraposée', weight: 1 },
              { badge: 'طريقة', ar: 'الاستدلال بالترجع وتطبيقات', fr: 'Raisonnement par récurrence et applications', weight: 1.5 },
            ],
          },
        ],
      },
      {
        id: 'L2',
        ar: 'عموميات حول الدوال',
        fr: 'Généralités sur les Fonctions',
        h: 15,
        w: '2 – 5',
        capacities: [
          'مقارنة دالتين وتحديد المطاريف والرتابة والدورية',
          'دراسة مركب دالتين والتمثيل المبياني للدوال المرجعية وحل معادلات ومتراجحات مبيانيا',
        ],
        capacitiesFR: [
          'Comparer deux fonctions, déterminer extremums, monotonie et périodicité',
          'Étudier composée de fonctions, fonctions usuelles et résolution graphique',
        ],
        sections: [
          {
            ar: 'I. مفاهيم أساسية والرتابة والمطاريف',
            fr: 'I. Notions de base, monotonie et extremums',
            items: [
              { badge: 'تذكير', ar: 'مجموعة تعريف دالة، الزوجية والفردية والتأويل المبياني', fr: 'Domaine, parité et symétries', weight: 1.5 },
              { badge: 'تعريف', ar: 'الدالة المكبورة، المصغورة والمحدودة — المطاريف المطلقة والنسبية', fr: 'Fonctions majorées, minorées, bornées et extremums', weight: 1.5 },
              { badge: 'تعريف', ar: 'رتابة دالة ومعدل التغير ومقارنة دالتين جبريا ومبيانيا', fr: 'Monotonie, taux de variation et comparaison', weight: 1.5 },
              { badge: 'تعريف', ar: 'الدالة الدورية — دور دالة', fr: "Fonction périodique — période d'une fonction", weight: 1 },
            ],
          },
          {
            ar: 'II. الدوال المرجعية ومركب دالتين',
            fr: 'II. Fonctions de référence et composée',
            items: [
              { badge: 'خاصية', ar: r`الدوال المرجعية: $ax^2+bx+c$، $\frac{ax+b}{cx+d}$، $\sqrt{x+a}$، $ax^3$ وتمثيلها`, fr: 'Fonctions de référence et représentations graphiques', weight: 2 },
              { badge: 'تعريف', ar: r`مركب دالتين $g\circ f$، مجموعة تعريفه ورتابته`, fr: 'Composée g∘f : domaine et sens de variation', weight: 1.5 },
              { badge: 'تطبيق', ar: 'التمثيل المبياني لدوال مرتبطة بدالة مرجعية (إزاحة وانعكاس)', fr: 'Courbes déduites par translation/symétrie', weight: 1 },
              { badge: 'TICE', ar: 'استعمال GeoGebra للحل المبياني للمعادلات والمتراجحات', fr: 'Résolution graphique avec GeoGebra', weight: 1 },
            ],
          },
        ],
      },
      {
        id: 'L3',
        ar: 'المرجح في المستوى',
        fr: 'Barycentre dans le Plan',
        h: 6,
        w: '6 – 7',
        capacities: ['إنشاء مرجح نقطتين أو أكثر وتوظيف التجميعية والخاصية المميزة في الاستقامية وتلاقي المستقيمات'],
        capacitiesFR: ['Construire le barycentre et démontrer alignement, concours et lieux'],
        sections: [
          {
            ar: 'I. مرجح نقطتين وعدة نقط',
            fr: 'I. Barycentre de points pondérés',
            items: [
              { badge: 'نشاط بنائي', ar: 'نشاط تمهيدي: توازن رافعة ومفهوم مركز الكتلة (المرجح)', fr: 'Activité : équilibre et centre de masse', weight: 0.75 },
              { badge: 'تعريف', ar: 'مرجح نقطتين متزنتين — الوجود والوحدانية والخاصية المميزة', fr: 'Barycentre de 2 points : existence, unicité, caractérisation', weight: 1.25 },
              { badge: 'خاصية', ar: 'ثبات المرجح وإحداثيات المرجح في معلم', fr: 'Homogénéité et coordonnées du barycentre', weight: 1 },
              { badge: 'تعريف', ar: 'مرجح ثلاث وأربع نقط وتجميعية المرجح', fr: 'Barycentre de 3 ou 4 points et associativité', weight: 1.5 },
              { badge: 'تطبيق', ar: 'إثبات الاستقامية وتلاقي المستقيمات وتحديد مجموعات النقط', fr: 'Alignement, concours et lieux géométriques', weight: 1.5 },
            ],
          },
        ],
      },
      {
        id: 'L4',
        ar: 'الجداء السلمي وتطبيقاته',
        fr: 'Produit Scalaire et Applications',
        h: 14,
        w: '7 – 10',
        capacities: [
          'توظيف مبرهنة الكاشي والصيغة التحليلية للجداء السلمي والمتجهة المنظمية ومسافة نقطة عن مستقيم',
          'تحديد معادلة ديكارتية وتمثيل بارامتري لدائرة ودراسة الأوضاع النسبية لمستقيم ودائرة',
        ],
        capacitiesFR: [
          'Appliquer Al-Kashi, formule analytique, vecteur normal et distance point-droite',
          'Déterminer équations du cercle et étudier positions relatives droite-cercle',
        ],
        sections: [
          {
            ar: 'I. الجداء السلمي والعلاقات المترية',
            fr: 'I. Produit scalaire et relations métriques',
            items: [
              { badge: 'تذكير', ar: 'تعريف الجداء السلمي وخاصياته والتعامد', fr: 'Produit scalaire, propriétés et orthogonalité', weight: 1.5 },
              { badge: 'خاصية', ar: 'مبرهنة الكاشي، مبرهنة المتوسط وقانون الجيوب في مثلث', fr: 'Théorème d’Al-Kashi, médiane et loi des sinus', weight: 2 },
            ],
          },
          {
            ar: 'II. تحليلية الجداء السلمي والدائرة',
            fr: 'II. Étude analytique et cercle',
            items: [
              { badge: 'خاصية', ar: 'الصيغة التحليلية للجداء السلمي وحساب $\\cos(\\vec{u},\\vec{v})$ و$\\sin(\\vec{u},\\vec{v})$', fr: 'Expression analytique, cos et sin d’un angle orienté', weight: 2 },
              { badge: 'خاصية', ar: 'المتجهة المنظمية لمستقيم ومسافة نقطة عن مستقيم', fr: 'Vecteur normal et distance point-droite', weight: 2 },
              { badge: 'تعريف', ar: r`معادلة ديكارتية وتمثيل بارامتري لدائرة ودراسة $x^2+y^2+ax+by+c=0$`, fr: 'Équations du cercle et ensembles de points', weight: 3 },
              { badge: 'طريقة', ar: 'الوضع النسبي لمستقيم ودائرة ومعادلة المماس والحل المبياني لمتراجحات', fr: 'Intersection droite-cercle, tangente et régions du plan', weight: 3.5 },
            ],
          },
        ],
      },
      {
        id: 'L5',
        ar: 'المتتاليات العددية',
        fr: 'Suites Numériques',
        h: 10,
        w: '11 – 13',
        capacities: [
          'دراسة رتابة ومحدودية متتالية وتحديد الحد العام والمجموع للمتتاليات الحسابية والهندسية',
        ],
        capacitiesFR: ['Étudier monotonie, suites bornées, arithmétiques et géométriques'],
        sections: [
          {
            ar: 'I. عموميات والمتتاليات الحسابية والهندسية',
            fr: 'I. Généralités, suites arithmétiques et géométriques',
            items: [
              { badge: 'نشاط بنائي', ar: 'أنشطة تمهيدية للنمذجة بمتتالية ترجعية', fr: 'Activité : modélisation par suite récurrente', weight: 0.75 },
              { badge: 'تعريف', ar: 'الحد العام، المتتالية الترجعية، المحدودية، الرتابة والاستدلال بالترجع', fr: 'Terme général, récurrence, monotonie et bornes', weight: 2.25 },
              { badge: 'تعريف', ar: 'المتتالية الحسابية والهندسية: الحد العام والمجموع', fr: 'Suites arithmétiques et géométriques : terme et somme', weight: 3 },
              { badge: 'تطبيق', ar: r`دراسة متتاليات من نوع $u_{n+1}=au_n+b$ باستعمال متتالية مساعدة`, fr: r`Suites $u_{n+1}=au_n+b$ via suite auxiliaire`, weight: 2.5 },
              { badge: 'TICE', ar: 'تمثيل حدود متتالية عددية واستكشاف سلوكها بالمجدول / GeoGebra', fr: 'Exploration numérique des suites (tableur/GeoGebra)', weight: 1.5 },
            ],
          },
        ],
      },
      {
        id: 'L6',
        ar: 'الحساب المثلثي',
        fr: 'Calcul Trigonométrique',
        h: 8,
        w: '13 – 15',
        capacities: ['تطبيق صيغ التحويل وحل المعادلات والمتراجحات المثلثية'],
        capacitiesFR: ['Appliquer les formules de transformation et résoudre équations/inéquations'],
        sections: [
          {
            ar: 'I. صيغ التحويل والمعادلات المثلثية',
            fr: 'I. Transformations et équations trigonométriques',
            items: [
              { badge: 'خاصية', ar: 'صيغ الجمع $\\cos(a\\pm b)$ و$\\sin(a\\pm b)$ و$\\tan(a\\pm b)$ وصيغ الضعف', fr: 'Formules d’addition et de duplication', weight: 2.5 },
              { badge: 'خاصية', ar: r`تحويل مجموع إلى جداء وجداء إلى مجموع، وتحويل $a\cos x+b\sin x$`, fr: 'Transformation somme↔produit et a cos x + b sin x', weight: 2.5 },
              { badge: 'طريقة', ar: 'حل معادلات ومتراجحات مثلثية وتوظيف الدائرة المثلثية', fr: 'Équations et inéquations trigonométriques', weight: 3 },
            ],
          },
        ],
      },
    ],
    weeks: [
      [['L1', 5]], [['DM1g', 0], ['L1', 2], ['L2', 3]], [['L2', 5]], [['DM1c', 1], ['L2', 4]], [['L2', 3], ['DS1', 2]],
      [['DS1c', 2], ['L3', 3]], [['DM2g', 0], ['L3', 3], ['L4', 2]], [['L4', 5]], [['DM2c', 1], ['L4', 4]], [['L4', 3], ['DS2', 2]],
      [['DM3g', 0], ['DS2c', 2], ['L5', 3]], [['L5', 5]], [['DM3c', 1], ['L5', 2], ['L6', 2]], [['L6', 3], ['DS3', 2]], [['L6', 3], ['DS3c', 2]],
    ],
    evals: [
      { id: 'DM1', type: 'DM', n: 1, g: 'DM1g', c: 'DM1c', after: 'L1', ch: 'مبادئ في المنطق + عموميات حول الدوال', chFR: 'Logique & fonctions' },
      { id: 'DS1', type: 'DS', n: 1, g: 'DS1', c: 'DS1c', after: 'L2', ch: 'مبادئ في المنطق + عموميات حول الدوال', chFR: 'Logique & fonctions', comp: [['مبادئ في المنطق', 35], ['عموميات حول الدوال', 65]] },
      { id: 'DM2', type: 'DM', n: 2, g: 'DM2g', c: 'DM2c', after: 'L3', ch: 'المرجح + الجداء السلمي', chFR: 'Barycentre & produit scalaire' },
      { id: 'DS2', type: 'DS', n: 2, g: 'DS2', c: 'DS2c', after: 'L4', ch: 'المرجح + الجداء السلمي وتطبيقاته', chFR: 'Barycentre & produit scalaire', comp: [['المرجح في المستوى', 40], ['الجداء السلمي وتطبيقاته', 60]] },
      { id: 'DM3', type: 'DM', n: 3, g: 'DM3g', c: 'DM3c', after: 'L5', ch: 'تحليلية الجداء السلمي + المتتاليات العددية', chFR: 'Produit scalaire analytique & suites' },
      { id: 'DS3', type: 'DS', n: 3, g: 'DS3', c: 'DS3c', after: 'L6', ch: 'المتتاليات العددية + الحساب المثلثي', chFR: 'Suites & trigonométrie', comp: [['المتتاليات العددية', 55], ['الحساب المثلثي', 45]] },
    ],
  },

  // =========================================================================
  // 1BAC SCIENCES EXPÉRIMENTALES — SEMESTRE 2 (55h + 15h = 70h, 14 semaines)
  // =========================================================================
  '1BSE_S2': {
    key: '1BSE_S2',
    trackCode: '1BSE',
    semester: 2,
    name: 'الأولى باكالوريا علوم تجريبية — الأسدس الثاني',
    nameFR: '1ère Bac Sciences Expérimentales — Semestre II',
    short: '1BAC SE · S2',
    cover: 'السنة الأولى من سلك الباكالوريا — مسلك العلوم التجريبية',
    coverFR: r`1\textsuperscript{ère} Bac Sc. Exp.`,
    weeklyHours: 5,
    file: 'cahier_textes_1BAC_SE_S2',
    defaultClasses: ['1BAC SE1', '1BAC SE2'],
    diagnosticItems: [
      { id: 'D1', badge: 'تذكير', ar: 'حصيلة الأسدس الأول ومراجعة التعميل، المرافق والزوايا الموجهة', fr: 'Bilan S1, factorisation, conjugué et angles orientés' },
    ],
    chapters: [
      {
        id: 'L1',
        ar: 'نهاية دالة عددية',
        fr: "Limite d'une Fonction Numérique",
        h: 10,
        w: '1 – 2',
        capacities: [
          'حساب نهايات الدوال الحدودية والجذرية واللاجذرية والمثلثية وإزالة الأشكال غير المحددة',
        ],
        capacitiesFR: ['Calculer les limites et lever les formes indéterminées'],
        sections: [
          {
            ar: 'I. النهاية في نقطة وعند اللانهاية',
            fr: 'I. Limites en un point et à l’infini',
            items: [
              { badge: 'نشاط بنائي', ar: 'نشاط عددي ومبياني حول سلوك دالة بجوار نقطة أو عند اللانهاية', fr: 'Activité : comportement d’une fonction près d’un point/infini', weight: 1 },
              { badge: 'تعريف', ar: 'النهاية المنتهية واللامنتهية في نقطة (على اليمين واليسار) وعند $\\pm\\infty$', fr: 'Limites finies et infinies', weight: 2 },
              { badge: 'خاصية', ar: 'نهايات الدوال المرجعية والحدودية والجذرية، والعمليات على النهايات', fr: 'Limites de référence et opérations', weight: 2.5 },
              { badge: 'طريقة', ar: 'إزالة الأشكال غير المحددة (التعميل، المرافق)، النهايات المثلثية والمقارنة', fr: 'Levée d’indétermination, trigonométrie et comparaison', weight: 4.5 },
            ],
          },
        ],
      },
      {
        id: 'L2',
        ar: 'الدوران في المستوى',
        fr: 'La Rotation dans le Plan',
        h: 6,
        w: '3 – 4',
        capacities: ['تعرف الدوران وخاصياته المميزة وتوظيفه في حل مسائل هندسية'],
        capacitiesFR: ['Caractériser la rotation et l’utiliser en géométrie plane'],
        sections: [
          {
            ar: 'I. تعريف وخاصيات الدوران',
            fr: 'I. Définition et propriétés',
            items: [
              { badge: 'تعريف', ar: 'الدوران ذو المركز والزاوية الموجهة — الخاصية المميزة', fr: 'Définition de la rotation et propriété caractéristique', weight: 2 },
              { badge: 'خاصية', ar: 'الحفاظ على المسافة، قياس الزوايا، الاستقامية والمرجح', fr: 'Conservation des distances, angles et barycentre', weight: 2 },
              { badge: 'تطبيق', ar: 'صور الأشكال الاعتيادية ومسائل هندسية في المثلثات والمضلعات', fr: 'Images des figures usuelles et exercices', weight: 2 },
            ],
          },
        ],
      },
      {
        id: 'L3',
        ar: 'الاشتقاق وتطبيقاته',
        fr: 'Dérivation et Applications',
        h: 14,
        w: '5 – 8',
        capacities: [
          'دراسة قابلية الاشتقاق في نقطة وتحديد معادلة المماس وأنصاف المماس',
          'حساب الدالة المشتقة وتحديد رتابة دالة ومطاريفها باستعمال إشارة المشتقة',
        ],
        capacitiesFR: [
          'Étudier la dérivabilité en un point et déterminer les équations des tangentes et demi-tangentes',
          'Calculer la fonction dérivée et déterminer monotonie et extremums par son signe',
        ],
        sections: [
          {
            ar: 'I. الاشتقاق في نقطة وعلى مجال',
            fr: 'I. Dérivabilité en un point et sur un intervalle',
            items: [
              { badge: 'تعريف', ar: 'العدد المشتق في نقطة، معادلة المماس، والتقريب التآلفي', fr: 'Nombre dérivé, tangente et approximation affine', weight: 2.5 },
              { badge: 'تعريف', ar: 'الاشتقاق على اليمين واليسار — أنصاف المماس', fr: 'Dérivabilité à droite/gauche — demi-tangentes', weight: 2 },
              { badge: 'خاصية', ar: 'الدالة المشتقة، العمليات ومشتقات الدوال الاعتيادية و$f(ax+b)$', fr: 'Opérations et tableau des dérivées', weight: 4 },
            ],
          },
          {
            ar: 'II. تطبيقات الاشتقاق',
            fr: 'II. Applications de la dérivation',
            items: [
              { badge: 'مبرهنة', ar: 'إشارة المشتقة ورتابة دالة — المطاريف المحلية والمطلقة', fr: 'Sens de variation et extremums', weight: 3.5 },
              { badge: 'تطبيق', ar: 'مسائل الاستمثال (Optimisation) والمشتقة الثانية', fr: "Problèmes d'optimisation et dérivée seconde", weight: 2 },
            ],
          },
        ],
      },
      {
        id: 'L4',
        ar: 'دراسة الدوال وتمثيلها المبياني',
        fr: 'Étude et Représentation Graphique',
        h: 12,
        w: '8 – 11',
        capacities: ['تحديد المقاربات وعناصر التماثل والتقعر وتمثيل الدوال الحدودية والجذرية واللاجذرية'],
        capacitiesFR: ['Déterminer asymptotes, symétries, concavité et tracer les courbes'],
        sections: [
          {
            ar: 'I. الفروع اللانهائية والتمثيل المبياني',
            fr: 'I. Branches infinies et courbes',
            items: [
              { badge: 'طريقة', ar: 'المقاربات الأفقية والعمودية والمائلة والفروع الشلجمية', fr: 'Asymptotes et branches paraboliques', weight: 3.5 },
              { badge: 'خاصية', ar: 'التقعر، نقط الانعطاف وعناصر التماثل (محور ومركز التماثل)', fr: 'Concavité, inflexion et éléments de symétrie', weight: 2.5 },
              { badge: 'تطبيق', ar: 'دراسة شاملة لدوال حدودية، متخاطة وجذرية وتمثيلها', fr: 'Études complètes de fonctions rationnelles/irrationnelles', weight: 4 },
              { badge: 'TICE', ar: 'التحقق المبياني والحلول البارامترية باستعمال GeoGebra', fr: 'Vérification et exploration graphique avec GeoGebra', weight: 2 },
            ],
          },
        ],
      },
      {
        id: 'L5',
        ar: 'المتجهات في الفضاء وتحليلية الفضاء',
        fr: "Vecteurs et Géométrie Analytique dans l'Espace",
        h: 13,
        w: '11 – 14',
        capacities: ['دراسة استقامية واستوائية المتجهات والتمثيلات البارامترية والديكارتية للمستقيم والمستوى'],
        capacitiesFR: ['Colinéarité, coplanarité et représentations analytiques dans l’espace'],
        sections: [
          {
            ar: 'I. المتجهات والتحليلية في الفضاء',
            fr: 'I. Vecteurs et étude analytique',
            items: [
              { badge: 'تعريف', ar: 'المتجهات في الفضاء، الاستقامية واستوائية ثلاث متجهات', fr: 'Vecteurs, colinéarité et coplanarité', weight: 3 },
              { badge: 'خاصية', ar: 'الإحداثيات في معلم، التمثيل البارامتري لمستقيم ولمستوى', fr: 'Repère et représentations paramétriques', weight: 3.5 },
              { badge: 'خاصية', ar: 'المعادلة الديكارتية لمستوى والأوضاع النسبية لمستقيمين ومستويين', fr: 'Équation cartésienne de plan et intersections', weight: 4 },
              { badge: 'TICE', ar: 'تصور الأوضاع النسبية في الفضاء عبر GeoGebra 3D', fr: 'Visualisation 3D avec GeoGebra 3D', weight: 2.5 },
            ],
          },
        ],
      },
    ],
    weeks: [
      [['L1', 5]], [['DM1g', 0], ['L1', 5]], [['DM1c', 1], ['L2', 4]], [['L2', 2], ['L3', 1], ['DS1', 2]], [['DS1c', 2], ['L3', 3]],
      [['DM2g', 0], ['L3', 5]], [['DM2c', 1], ['L3', 4]], [['L3', 1], ['L4', 4]], [['L4', 3], ['DS2', 2]], [['DS2c', 2], ['L4', 3]],
      [['DM3g', 0], ['L4', 2], ['L5', 3]], [['DM3c', 1], ['L5', 4]], [['L5', 3], ['DS3', 2]], [['DS3c', 2], ['L5', 3]],
    ],
    evals: [
      { id: 'DM1', type: 'DM', n: 1, g: 'DM1g', c: 'DM1c', after: 'L1', ch: 'نهاية دالة عددية + الدوران', chFR: 'Limites & rotation' },
      { id: 'DS1', type: 'DS', n: 1, g: 'DS1', c: 'DS1c', after: 'L2', ch: 'النهايات + الدوران في المستوى', chFR: 'Limites & rotation', comp: [['النهايات', 60], ['الدوران في المستوى', 40]] },
      { id: 'DM2', type: 'DM', n: 2, g: 'DM2g', c: 'DM2c', after: 'L3', ch: 'الاشتقاق + دراسة الدوال', chFR: 'Dérivation & étude des fonctions' },
      { id: 'DS2', type: 'DS', n: 2, g: 'DS2', c: 'DS2c', after: 'L4', ch: 'الاشتقاق + دراسة الدوال', chFR: 'Dérivation & étude des fonctions', comp: [['الاشتقاق', 50], ['دراسة الدوال', 50]] },
      { id: 'DM3', type: 'DM', n: 3, g: 'DM3g', c: 'DM3c', after: 'L5', ch: 'المتجهات وتحليلية الفضاء', chFR: 'Géométrie dans l’espace' },
      { id: 'DS3', type: 'DS', n: 3, g: 'DS3', c: 'DS3c', after: 'L5', ch: 'دراسة الدوال + المتجهات وتحليلية الفضاء', chFR: 'Fonctions & espace', comp: [['دراسة الدوال', 35], ['الهندسة الفضائية', 65]] },
    ],
  },

  // =========================================================================
  // TRONC COMMUN SCIENTIFIQUE — SEMESTRE 1 (60h + 15h = 75h, 15 semaines)
  // =========================================================================
  'TCS_S1': {
    key: 'TCS_S1',
    legacyKey: 'cdt-tcs-s1-v1',
    trackCode: 'TCS',
    semester: 1,
    name: 'الجذع المشترك العلمي — الأسدس الأول',
    nameFR: 'Tronc Commun Scientifique — Semestre I',
    short: 'TCS · S1',
    cover: 'الجذع المشترك العلمي — السلك الثانوي التأهيلي',
    coverFR: 'Tronc Commun Scientifique',
    weeklyHours: 5,
    file: 'cahier_textes_TCS_S1',
    defaultClasses: ['TCS1', 'TCS2'],
    diagnosticItems: [
      ...BASE_DIAG_COMMON,
      { id: 'D4', badge: 'دعم 1', ar: 'الحساب العددي: القوى، الجذور المربعة، المتطابقات الهامة والنشر والتعميل', fr: 'Calcul numérique : puissances, racines carrées, identités remarquables' },
      { id: 'D5', badge: 'دعم 2', ar: 'المعادلات والمتراجحات من الدرجة الأولى والنظمات (السلك الإعدادي)', fr: 'Équations, inéquations du 1er degré et systèmes' },
      { id: 'D6', badge: 'دعم 3', ar: 'الهندسة المستوية: طاليس، فيتاغورس، المتجهات والإزاحة', fr: 'Géométrie plane : Thalès, Pythagore, vecteurs' },
      { id: 'D7', badge: 'دعم 4', ar: 'المعلم، معادلة مستقيم، الدالة الخطية والتآلفية، والإحصاء', fr: 'Repère, droite, fonctions linéaires/affines, statistiques' },
    ],
    chapters: [
      {
        id: 'L1',
        ar: 'الحسابيات في ℕ',
        fr: 'Arithmétique dans ℕ',
        h: 7,
        w: '1 – 2',
        capacities: ['توظيف الزوجية والقواسم والمضاعفات والتفكيك إلى عوامل أولية وPGCD وPPCM في حل مسائل'],
        capacitiesFR: ['Utiliser parité, divisibilité, décomposition en facteurs premiers, PGCD et PPCM'],
        sections: [
          {
            ar: 'I. الزوجية والقواسم والأعداد الأولية',
            fr: 'I. Parité, diviseurs et nombres premiers',
            items: [
              { badge: 'تعريف', ar: r`المجموعة $\mathbb{N}$، الأعداد الزوجية والأعداد الفردية وخاصياتها`, fr: r`Ensemble $\mathbb{N}$, nombres pairs et impairs`, weight: 1.5 },
              { badge: 'خاصية', ar: 'مضاعفات وقواسم عدد صحيح طبيعي ومصاديق قابلية القسمة', fr: 'Multiples, diviseurs et critères de divisibilité', weight: 1.5 },
              { badge: 'تعريف', ar: 'الأعداد الأولية وطريقة التعرف على عدد أولي (التقسيم المتتالي)', fr: 'Nombres premiers et test de primalité', weight: 1 },
              { badge: 'مبرهنة', ar: 'التفكيك إلى جداء عوامل أولية وتحديد PGCD و PPCM', fr: 'Décomposition en facteurs premiers, PGCD et PPCM', weight: 2 },
              { badge: 'تطبيق', ar: 'تطبيقات حسابية في حل مسائل وتبسيط الجذور والكسور', fr: 'Applications arithmétiques', weight: 1 },
            ],
          },
        ],
      },
      {
        id: 'L2',
        ar: 'الحساب المتجهي في المستوى',
        fr: 'Calcul Vectoriel dans le Plan',
        h: 5,
        w: '2 – 3',
        capacities: ['إنشاء نقط معرفة بعلاقات متجهية وإثبات الاستقامية والتوازي باستعمال الحساب المتجهي'],
        capacitiesFR: ['Construire des points et démontrer alignement et parallélisme vectoriellement'],
        sections: [
          {
            ar: 'I. المتجهات والعمليات والاستقامية',
            fr: 'I. Vecteurs, opérations et colinéarité',
            items: [
              { badge: 'تذكير', ar: 'المتجهة، مجموع متجهتين وعلاقة شال، وتساوي متجهتين', fr: 'Vecteur, somme, relation de Chasles', weight: 1.5 },
              { badge: 'تعريف', ar: 'ضرب متجهة في عدد حقيقي وخاصياته', fr: 'Multiplication d’un vecteur par un réel', weight: 1 },
              { badge: 'خاصية', ar: 'استقامية متجهتين، استقامية ثلاث نقط، وخاصية منتصف قطعة', fr: 'Colinéarité, alignement et milieu d’un segment', weight: 1.5 },
              { badge: 'تطبيق', ar: 'إنشاءات وإثباتات هندسية باستعمال الحساب المتجهي', fr: 'Constructions et démonstrations vectorielles', weight: 1 },
            ],
          },
        ],
      },
      {
        id: 'L3',
        ar: 'الإسقاط في المستوى',
        fr: 'La Projection dans le Plan',
        h: 5,
        w: '3 – 4',
        capacities: ['توظيف الإسقاط ومبرهنة طاليس المباشرة والعكسية والحفاظ على معامل الاستقامية'],
        capacitiesFR: ['Utiliser projection, Thalès et conservation du coefficient de colinéarité'],
        sections: [
          {
            ar: 'I. الإسقاط ومبرهنة طاليس',
            fr: 'I. Projection et Thalès',
            items: [
              { badge: 'تعريف', ar: 'الإسقاط على مستقيم بتواز مع مستقيم (والإسقاط العمودي)', fr: 'Projection parallèlement à une droite et orthogonale', weight: 1.5 },
              { badge: 'مبرهنة', ar: 'مبرهنة طاليس المباشرة والعكسية ومسقط منتصف قطعة', fr: 'Théorème de Thalès et projection du milieu', weight: 1.5 },
              { badge: 'خاصية', ar: 'الحفاظ على معامل استقامية متجهتين وتطبيقات في الإنشاء', fr: 'Conservation du coefficient de colinéarité', weight: 2 },
            ],
          },
        ],
      },
      {
        id: 'L4',
        ar: 'مجموعات الأعداد',
        fr: 'Ensembles de Nombres',
        h: 5,
        w: '4 – 5',
        capacities: ['التمييز بين المجموعات N, Z, D, Q, R وإتقان القوى والجذور والمتطابقات الهامة'],
        capacitiesFR: ['Distinguer N, Z, D, Q, R et simplifier des expressions algébriques'],
        sections: [
          {
            ar: 'I. المجموعات والعمليات في ℝ',
            fr: 'I. Ensembles et calculs dans ℝ',
            items: [
              { badge: 'تعريف', ar: r`المجموعات $\mathbb{N}\subset\mathbb{Z}\subset\mathbb{D}\subset\mathbb{Q}\subset\mathbb{R}$ والتمييز بينها`, fr: r`Ensembles $\mathbb{N}\subset\mathbb{Z}\subset\mathbb{D}\subset\mathbb{Q}\subset\mathbb{R}$`, weight: 1.5 },
              { badge: 'خاصية', ar: 'الحساب في ℝ: المتطابقات الهامة من الدرجة 2 و 3 والتعميل', fr: 'Identités remarquables de degrés 2 et 3 et factorisation', weight: 2 },
              { badge: 'طريقة', ar: 'القوى الصحيحة النسبية، الجذور المربعة، الكتابة العلمية ورتبة القدر', fr: 'Puissances, racines carrées, écriture scientifique', weight: 1.5 },
            ],
          },
        ],
      },
      {
        id: 'L5',
        ar: 'الترتيب في ℝ',
        fr: 'Ordre dans ℝ',
        h: 6,
        w: '6 – 7',
        capacities: ['المقارنة والتأطير واستعمال المجالات والقيمة المطلقة والقيم المقربة'],
        capacitiesFR: ['Comparer, encadrer et manipuler intervalles et valeur absolue'],
        sections: [
          {
            ar: 'I. الترتيب والمجالات والقيمة المطلقة',
            fr: 'I. Ordre, intervalles et valeur absolue',
            items: [
              { badge: 'خاصية', ar: 'المقارنة والترتيب والعمليات في ℝ (الجمع، الضرب، المقلوب، المربع والجذر)', fr: 'Ordre et opérations dans ℝ', weight: 1.5 },
              { badge: 'تعريف', ar: 'المجالات في ℝ (المحدودة وغير المحدودة)، التقاطع والاتحاد', fr: 'Intervalles, intersection et réunion', weight: 1.5 },
              { badge: 'تعريف', ar: r`القيمة المطلقة، المسافة على المستقيم، المعادلات والمتراجحات بـ $|x-a|\le r$`, fr: 'Valeur absolue, distance et inéquations', weight: 1.5 },
              { badge: 'طريقة', ar: 'التأطير والقيم المقربة (بتفريط وبإفراط) والدقة', fr: 'Encadrements et valeurs approchées', weight: 1.5 },
            ],
          },
        ],
      },
      {
        id: 'L6',
        ar: 'المستقيم في المستوى',
        fr: 'La Droite dans le Plan',
        h: 5,
        w: '7 – 8',
        capacities: ['استعمال المحددة والتمثيل البارامتري والمعادلة الديكارتية وتحديد تقاطع مستقيمين'],
        capacitiesFR: ['Utiliser déterminant, équations paramétrique et cartésienne'],
        sections: [
          {
            ar: 'I. المعلم ومعادلات مستقيم',
            fr: "I. Repère et équations d'une droite",
            items: [
              { badge: 'تذكير', ar: 'المعلم، إحداثيات نقطة ومتجهة، ومحددة متجهتين $\\det(\\vec{u},\\vec{v})$', fr: 'Repère et déterminant de deux vecteurs', weight: 1.5 },
              { badge: 'تعريف', ar: 'المتجهة الموجهة، التمثيل البارامتري لمستقيم، والمعادلة الديكارتية', fr: 'Vecteur directeur, équations paramétrique et cartésienne', weight: 2 },
              { badge: 'خاصية', ar: 'توازي وتقاطع مستقيمين (الأوضاع النسبية)', fr: 'Parallélisme et intersection de deux droites', weight: 1.5 },
            ],
          },
        ],
      },
      {
        id: 'L7',
        ar: 'الحدوديات',
        fr: 'Les Polynômes',
        h: 4,
        w: '8 – 9',
        capacities: ['إنجاز القسمة الإقليدية وتقنية هورنر وتعميل حدودية باستعمال جذورها'],
        capacitiesFR: ['Effectuer la division euclidienne et factoriser un polynôme'],
        sections: [
          {
            ar: 'I. الحدوديات والقسمة الإقليدية',
            fr: 'I. Polynômes et division euclidienne',
            items: [
              { badge: 'تعريف', ar: 'تعريف حدودية، درجتها، تساوي حدوديتين والعمليات على الحدوديات', fr: 'Polynôme, degré, égalité et opérations', weight: 1.5 },
              { badge: 'طريقة', ar: r`جذر حدودية، القسمة على $x-a$، القسمة الإقليدية وخوارزمية هورنر والتعميل`, fr: 'Racine, division euclidienne, Horner et factorisation', weight: 2.5 },
            ],
          },
        ],
      },
      {
        id: 'L8',
        ar: 'المعادلات والمتراجحات والنظمات',
        fr: 'Équations, Inéquations et Systèmes',
        h: 8,
        w: '10 – 11',
        capacities: ['حل معادلات ومتراجحات من الدرجة الثانية باستعمال المميز وحل النظمات بطريقة المحددة'],
        capacitiesFR: ['Résoudre second degré (discriminant) et systèmes 2×2'],
        sections: [
          {
            ar: 'I. المعادلات والمتراجحات من الدرجة الثانية',
            fr: 'I. Équations et inéquations du second degré',
            items: [
              { badge: 'تعريف', ar: 'الشكل القانوني لثلاثية الحدود والمميز $\\Delta$، وحل المعادلة $ax^2+bx+c=0$', fr: 'Forme canonique, discriminant Δ et équation du 2nd degré', weight: 2 },
              { badge: 'خاصية', ar: 'تعميل ثلاثية الحدود، مجموع وجداء الجذرين، وإشارة ثلاثية الحدود', fr: 'Factorisation, somme/produit des racines et signe', weight: 2.5 },
            ],
          },
          {
            ar: 'II. النظمات والحل المبياني للمتراجحات',
            fr: 'II. Systèmes 2×2 et régions du plan',
            items: [
              { badge: 'طريقة', ar: 'حل نظمة معادلتين بمجهولين بطريقة المحددة (كرامر)', fr: 'Résolution de systèmes 2×2 par déterminant', weight: 2 },
              { badge: 'تطبيق', ar: 'الحل المبياني لنظمة متراجحات من الدرجة 1 بمجهولين (البرمجة الخطية)', fr: 'Résolution graphique d’inéquations à 2 inconnues', weight: 1.5 },
            ],
          },
        ],
      },
      {
        id: 'L9',
        ar: 'الحساب المثلثي (الجزء 1)',
        fr: 'Calcul Trigonométrique (Partie 1)',
        h: 10,
        w: '12 – 14',
        capacities: ['تحديد الأفصول المنحني الرئيسي والزوايا الموجهة وحل المعادلات والمتراجحات المثلثية الأساسية'],
        capacitiesFR: ['Abscisse curviligne principale, angles orientés et équations'],
        sections: [
          {
            ar: 'I. الدائرة المثلثية والنسب المثلثية',
            fr: 'I. Cercle trigonométrique et rapports',
            items: [
              { badge: 'تعريف', ar: 'وحدات قياس الزوايا (الدرجة، الغراد، الراديان)، الدائرة المثلثية والأفصول المنحني الرئيسي', fr: 'Radian, cercle trigonométrique et abscisse curviligne principale', weight: 3 },
              { badge: 'تعريف', ar: 'الزوايا الموجهة لمتجهتين وخاصية شال', fr: 'Angles orientés et relation de Chasles', weight: 2 },
              { badge: 'خاصية', ar: r`النسب المثلثية $\cos x, \sin x, \tan x$ والزوايا المترابطة`, fr: 'Rapports trigonométriques et angles associés', weight: 2.5 },
              { badge: 'طريقة', ar: 'المعادلات المثلثية الأساسية وتمثيلها على الدائرة المثلثية', fr: 'Équations trigonométriques élémentaires', weight: 2.5 },
            ],
          },
        ],
      },
      {
        id: 'L10',
        ar: 'الإحصاء',
        fr: 'Statistiques',
        h: 5,
        w: '14 – 15',
        capacities: ['حساب وتأويل مقاييس الوضع والتشتت وتمثيل المتسلسلات الإحصائية باستعمال المجدول'],
        capacitiesFR: ['Calculer paramètres de position/dispersion et représenter des séries'],
        sections: [
          {
            ar: 'I. الإحصاء الوصفي',
            fr: 'I. Statistique descriptive',
            items: [
              { badge: 'تذكير', ar: 'الساكنة، الميزة، الحصيص والتردد والمخططات الإحصائية', fr: 'Population, caractère, effectifs, fréquences et diagrammes', weight: 1.5 },
              { badge: 'تعريف', ar: 'مقاييس الوضع (المنوال، المعدل الحسابي، القيمة الوسطية)', fr: 'Paramètres de position (mode, moyenne, médiane)', weight: 1.5 },
              { badge: 'تعريف', ar: 'مقاييس التشتت (الانحراف المتوسط، المغايرة، الانحراف الطرازي)', fr: 'Paramètres de dispersion (variance, écart-type)', weight: 1.5 },
              { badge: 'TICE', ar: 'استثمار المجدول (Excel/Calc) لمعالجة سلاسل إحصائية', fr: 'Exploitation d’un tableur pour séries statistiques', weight: 0.5 },
            ],
          },
        ],
      },
    ],
    weeks: [
      [['L1', 5]], [['L1', 2], ['L2', 3]], [['DM1g', 0], ['L2', 2], ['L3', 3]], [['L3', 2], ['L4', 3]], [['DM1c', 1], ['L4', 2], ['DS1', 2]],
      [['DS1c', 2], ['L5', 3]], [['DM2g', 0], ['L5', 3], ['L6', 2]], [['L6', 3], ['L7', 2]], [['DM2c', 1], ['L7', 2], ['DS2', 2]], [['DS2c', 2], ['L8', 3]],
      [['DM3g', 0], ['L8', 5]], [['L9', 5]], [['DM3c', 1], ['L9', 4]], [['L9', 1], ['L10', 2], ['DS3', 2]], [['L10', 3], ['DS3c', 2]],
    ],
    evals: [
      { id: 'DM1', type: 'DM', n: 1, g: 'DM1g', c: 'DM1c', after: 'L3', ch: 'الحسابيات + الحساب المتجهي + الإسقاط', chFR: 'Arithmétique, vecteurs & projection' },
      { id: 'DS1', type: 'DS', n: 1, g: 'DS1', c: 'DS1c', after: 'L4', ch: 'الحسابيات + الحساب المتجهي + الإسقاط', chFR: 'Arithmétique, vecteurs & projection', comp: [['الحسابيات في ℕ', 60], ['الحساب المتجهي', 25], ['الإسقاط', 15]] },
      { id: 'DM2', type: 'DM', n: 2, g: 'DM2g', c: 'DM2c', after: 'L6', ch: 'مجموعات الأعداد + الترتيب + المستقيم', chFR: 'Ensembles, ordre & droite' },
      { id: 'DS2', type: 'DS', n: 2, g: 'DS2', c: 'DS2c', after: 'L7', ch: 'مجموعات الأعداد + الترتيب في ℝ + المستقيم', chFR: 'Ensembles, ordre & droite', comp: [['مجموعات الأعداد', 30], ['الترتيب في ℝ', 40], ['المستقيم في المستوى', 30]] },
      { id: 'DM3', type: 'DM', n: 3, g: 'DM3g', c: 'DM3c', after: 'L8', ch: 'الحدوديات + المعادلات والنظمات', chFR: 'Polynômes, équations & systèmes' },
      { id: 'DS3', type: 'DS', n: 3, g: 'DS3', c: 'DS3c', after: 'L10', ch: 'الحدوديات + المعادلات + الحساب المثلثي ج1', chFR: 'Polynômes, équations & trigonométrie', comp: [['الحدوديات والمعادلات', 50], ['الحساب المثلثي', 50]] },
    ],
  },

  // =========================================================================
  // TRONC COMMUN SCIENTIFIQUE — SEMESTRE 2 (55h + 15h = 70h, 14 semaines)
  // =========================================================================
  'TCS_S2': {
    key: 'TCS_S2',
    trackCode: 'TCS',
    semester: 2,
    name: 'الجذع المشترك العلمي — الأسدس الثاني',
    nameFR: 'Tronc Commun Scientifique — Semestre II',
    short: 'TCS · S2',
    cover: 'الجذع المشترك العلمي — السلك الثانوي التأهيلي',
    coverFR: 'Tronc Commun Scientifique',
    weeklyHours: 5,
    file: 'cahier_textes_TCS_S2',
    defaultClasses: ['TCS1', 'TCS2'],
    diagnosticItems: [
      { id: 'D1', badge: 'تذكير', ar: 'حصيلة الأسدس الأول ومراجعة الدائرة المثلثية والمعادلات', fr: 'Bilan S1, cercle trigonométrique et équations' },
    ],
    chapters: [
      {
        id: 'L1',
        ar: 'الحساب المثلثي (الجزء 2)',
        fr: 'Calcul Trigonométrique (Partie 2)',
        h: 8,
        w: '1 – 2',
        capacities: ['حل المعادلات والمتراجحات المثلثية باستعمال الدائرة المثلثية وتطبيق العلاقات المترية'],
        capacitiesFR: ['Résoudre équations/inéquations trigonométriques et relations métriques'],
        sections: [
          {
            ar: 'I. المعادلات والمتراجحات المثلثية والعلاقات المترية',
            fr: 'I. Équations, inéquations et triangle',
            items: [
              { badge: 'طريقة', ar: r`حل المعادلات المثلثية $\cos x=a$, $\sin x=b$, $\tan x=c$ والمتراجحات في $[-\pi,\pi]$ و$[0,2\pi]$`, fr: 'Équations et inéquations trigonométriques sur un intervalle', weight: 4 },
              { badge: 'خاصية', ar: 'العلاقات المترية في مثلث: المساحة وقانون الجيوب ومبرهنة الكاشي', fr: 'Relations métriques dans un triangle', weight: 4 },
            ],
          },
        ],
      },
      {
        id: 'L2',
        ar: 'عموميات حول الدوال العددية',
        fr: 'Généralités sur les Fonctions Numériques',
        h: 16,
        w: '3 – 6',
        capacities: [
          'تحديد مجموعة التعريف والزوجية والرتابة والمطاريف',
          'دراسة وتمثيل الشلجم ax²+bx+c والهذلول (ax+b)/(cx+d) والدوال الدورية والحل المبياني',
        ],
        capacitiesFR: [
          'Déterminer domaine, parité, monotonie et extremums',
          'Étudier parabole, hyperbole et résoudre graphiquement',
        ],
        sections: [
          {
            ar: 'I. مفاهيم أساسية والرتابة',
            fr: 'I. Notions de base et monotonie',
            items: [
              { badge: 'نشاط بنائي', ar: 'أنشطة للربط بين الصيغة الجبرية والجدول والمنحنى المبياني', fr: 'Activité : expression algébrique, tableau et courbe', weight: 1 },
              { badge: 'تعريف', ar: 'مجموعة تعريف دالة، تساوي دالتين، التمثيل المبياني، الزوجية والفردية', fr: 'Domaine, égalité, courbe représentative et parité', weight: 3 },
              { badge: 'تعريف', ar: 'رتابة دالة، معدل التغير، القيم القصوى والدنيا (المطاريف)', fr: 'Monotonie, taux de variation et extremums', weight: 3 },
            ],
          },
          {
            ar: 'II. دراسة الدوال الاعتيادية والحل المبياني',
            fr: 'II. Fonctions usuelles et résolution graphique',
            items: [
              { badge: 'خاصية', ar: r`دراسة الدالة $x\mapsto ax^2+bx+c$ (الشكل القانوني، رأس الشلجم ومحور التماثل)`, fr: 'Étude de la parabole ax²+bx+c', weight: 3.5 },
              { badge: 'خاصية', ar: r`دراسة الدالة المتخاطة $\frac{ax+b}{cx+d}$ (الهذلول ومركز التماثل والمقاربان)`, fr: 'Étude de la fonction homographique (hyperbole)', weight: 3.5 },
              { badge: 'TICE', ar: 'الحل المبياني للمعادلات والمتراجحات وتقاطع منحنيين عبر GeoGebra', fr: 'Résolution graphique avec GeoGebra', weight: 2 },
            ],
          },
        ],
      },
      {
        id: 'L3',
        ar: 'التحويلات الاعتيادية في المستوى',
        fr: 'Transformations Usuelles dans le Plan',
        h: 8,
        w: '6 – 8',
        capacities: ['تعرف الإزاحة والتحاكي والتماثل المحوري والمركزي وتوظيف الحفاظ على المعامل المتجهي'],
        capacitiesFR: ['Maîtriser symétries, translation et homothétie et leurs invariants'],
        sections: [
          {
            ar: 'I. التماثلات، الإزاحة والتحاكي',
            fr: 'I. Symétries, translation et homothétie',
            items: [
              { badge: 'تذكير', ar: 'التماثل المركزي، التماثل المحوري والإزاحة: التعاريف والخاصيات المميزة', fr: 'Symétries et translation : caractérisations', weight: 2.5 },
              { badge: 'تعريف', ar: 'التحاكي ذو المركز والنسبة: التعريف المتجهي، الصيغة، والإنشاء', fr: 'Homothétie : définition vectorielle et construction', weight: 3 },
              { badge: 'خاصية', ar: 'الحفاظ على استقامية النقط، التوازي، الزوايا، وصور الأشكال الاعتيادية', fr: 'Conservation et images des figures usuelles', weight: 2.5 },
            ],
          },
        ],
      },
      {
        id: 'L4',
        ar: 'الجداء السلمي في المستوى',
        fr: 'Produit Scalaire dans le Plan',
        h: 10,
        w: '9 – 11',
        capacities: ['حساب الجداء السلمي وتوظيف مبرهنة الكاشي ومبرهنة المتوسط في حل مسائل هندسية'],
        capacitiesFR: ['Calculer le produit scalaire et appliquer Al-Kashi et médiane'],
        sections: [
          {
            ar: 'I. الجداء السلمي والعلاقات المترية',
            fr: 'I. Produit scalaire et relations métriques',
            items: [
              { badge: 'تعريف', ar: 'الصيغة المثلثية وصيغة الإسقاط العمودي للجداء السلمي، والخاصيات الجبرية', fr: 'Définition du produit scalaire et propriétés', weight: 3.5 },
              { badge: 'مبرهنة', ar: 'التعامد، مبرهنة الكاشي، مبرهنة المتوسط، ومساحة المثلث', fr: 'Orthogonalité, Al-Kashi, médiane et aire du triangle', weight: 4 },
              { badge: 'تطبيق', ar: 'تمارين تطبيقية حول حساب الأطوال والزوايا في المثلث والمضلعات', fr: 'Applications métriques dans les figures planes', weight: 2.5 },
            ],
          },
        ],
      },
      {
        id: 'L5',
        ar: 'الهندسة الفضائية',
        fr: "Géométrie dans l'Espace",
        h: 13,
        w: '12 – 14',
        capacities: ['تحديد الأوضاع النسبية للمستقيمات والمستويات والتوازي والتعامد وحساب الحجوم والمساحات'],
        capacitiesFR: ['Étudier positions relatives, parallélisme, orthogonalité, aires et volumes'],
        sections: [
          {
            ar: 'I. الأوضاع النسبية والتوازي والتعامد في الفضاء',
            fr: 'I. Positions relatives, parallélisme et orthogonalité',
            items: [
              { badge: 'تعريف', ar: 'تحديد مستوى في الفضاء، والأوضاع النسبية لمستقيمين ومستقيم ومستوى ومستويين', fr: 'Détermination d’un plan et positions relatives', weight: 3.5 },
              { badge: 'خاصية', ar: 'التوازي في الفضاء (مبرهنة سقف السقف / التقاطع)', fr: 'Parallélisme dans l’espace (théorème du toit)', weight: 3.5 },
              { badge: 'خاصية', ar: 'التعامد في الفضاء: مستقيم عمودي على مستوى ومستويان متعامدان', fr: 'Orthogonalité droite-plan et plans perpendiculaires', weight: 3.5 },
              { badge: 'تطبيق', ar: 'حساب المساحات والحجوم للمجسمات الاعتيادية (الهرم، المخروط، الموشور)', fr: 'Aires et volumes des solides usuels', weight: 2.5 },
            ],
          },
        ],
      },
    ],
    weeks: [
      [['L1', 5]], [['DM1g', 0], ['L1', 3], ['L2', 2]], [['DM1c', 1], ['L2', 4]], [['L2', 3], ['DS1', 2]], [['DS1c', 2], ['L2', 3]],
      [['DM2g', 0], ['L2', 4], ['L3', 1]], [['DM2c', 1], ['L3', 4]], [['L3', 3], ['L4', 2]], [['L4', 3], ['DS2', 2]], [['DS2c', 2], ['L4', 3]],
      [['DM3g', 0], ['L4', 2], ['L5', 3]], [['DM3c', 1], ['L5', 4]], [['L5', 3], ['DS3', 2]], [['DS3c', 2], ['L5', 3]],
    ],
    evals: [
      { id: 'DM1', type: 'DM', n: 1, g: 'DM1g', c: 'DM1c', after: 'L1', ch: 'الحساب المثلثي ج2 + عموميات حول الدوال', chFR: 'Trigonométrie 2 & fonctions' },
      { id: 'DS1', type: 'DS', n: 1, g: 'DS1', c: 'DS1c', after: 'L2', ch: 'الحساب المثلثي ج2 + عموميات حول الدوال', chFR: 'Trigonométrie 2 & fonctions', comp: [['الحساب المثلثي ج2', 45], ['عموميات حول الدوال', 55]] },
      { id: 'DM2', type: 'DM', n: 2, g: 'DM2g', c: 'DM2c', after: 'L3', ch: 'عموميات حول الدوال + التحويلات الاعتيادية', chFR: 'Fonctions & transformations' },
      { id: 'DS2', type: 'DS', n: 2, g: 'DS2', c: 'DS2c', after: 'L4', ch: 'التحويلات الاعتيادية + الجداء السلمي', chFR: 'Transformations & produit scalaire', comp: [['التحويلات الاعتيادية', 45], ['الجداء السلمي', 55]] },
      { id: 'DM3', type: 'DM', n: 3, g: 'DM3g', c: 'DM3c', after: 'L5', ch: 'الجداء السلمي + الهندسة الفضائية', chFR: 'Produit scalaire & espace' },
      { id: 'DS3', type: 'DS', n: 3, g: 'DS3', c: 'DS3c', after: 'L5', ch: 'الهندسة الفضائية + توليف الدوال', chFR: 'Géométrie dans l’espace & synthèse', comp: [['الهندسة الفضائية', 65], ['توليف الدوال', 35]] },
    ],
  },
};

// =========================================================================
// TRONC COMMUN TECHNOLOGIQUE (TCT) — S1 & S2 (5h/semaine, coeff 4)
// =========================================================================
CURRICULA_1BAC_TC['TCT_S1'] = {
  ...CURRICULA_1BAC_TC['TCS_S1'],
  key: 'TCT_S1',
  legacyKey: undefined,
  trackCode: 'TCT',
  semester: 1,
  name: 'الجذع المشترك التكنولوجي — الأسدس الأول',
  nameFR: 'Tronc Commun Technologique — Semestre I',
  short: 'TCT · S1',
  cover: 'الجذع المشترك التكنولوجي — السلك الثانوي التأهيلي',
  coverFR: 'Tronc Commun Technologique',
  weeklyHours: 5,
  coefficient: 4,
  dsCount: 3,
  dsDurationHours: 2,
  dmCount: 3,
  file: 'cahier_textes_TCT_S1',
  defaultClasses: ['TCT1', 'TCT2'],
};

CURRICULA_1BAC_TC['TCT_S2'] = {
  ...CURRICULA_1BAC_TC['TCS_S2'],
  key: 'TCT_S2',
  trackCode: 'TCT',
  semester: 2,
  name: 'الجذع المشترك التكنولوجي — الأسدس الثاني',
  nameFR: 'Tronc Commun Technologique — Semestre II',
  short: 'TCT · S2',
  cover: 'الجذع المشترك التكنولوجي — السلك الثانوي التأهيلي',
  coverFR: 'Tronc Commun Technologique',
  weeklyHours: 5,
  coefficient: 4,
  dsCount: 3,
  dsDurationHours: 2,
  dmCount: 3,
  file: 'cahier_textes_TCT_S2',
  defaultClasses: ['TCT1', 'TCT2'],
};

// =========================================================================
// TRONC COMMUN LETTRES & SCIENCES HUMAINES (TCLSH) — S1 (2h/semaine, 24h+6h=30h)
// =========================================================================
CURRICULA_1BAC_TC['TCLSH_S1'] = {
  key: 'TCLSH_S1',
  trackCode: 'TCLSH',
  semester: 1,
  name: 'جذع مشترك آداب وعلوم إنسانية — الأسدس الأول',
  nameFR: 'Tronc Commun Lettres & Sciences Humaines — Semestre I',
  short: 'TC LSH · S1',
  cover: 'الجذع المشترك للآداب والعلوم الإنسانية — السلك الثانوي التأهيلي',
  coverFR: 'Tronc Commun Lettres et Sciences Humaines',
  weeklyHours: 2,
  coefficient: 2,
  dsCount: 2,
  dsDurationHours: 1,
  dmCount: 2,
  file: 'cahier_textes_TCLSH_S1',
  defaultClasses: ['TCLSH1', 'TCLSH2'],
  diagnosticItems: [
    ...BASE_DIAG_COMMON,
    { id: 'D4', badge: 'دعم 1', ar: 'الحساب العددي: الكسور، القوى، والنسب المئوية والتناسبية', fr: 'Calcul numérique : fractions, puissances, proportionnalité et pourcentages' },
    { id: 'D5', badge: 'دعم 2', ar: 'المعادلات والمتراجحات من الدرجة الأولى بمجهول واحد (السلك الإعدادي)', fr: 'Équations et inéquations du 1er degré à une inconnue' },
  ],
  chapters: [
    {
      id: 'L1',
      ar: 'الحساب العددي والتناسبية',
      fr: 'Calcul Numérique et Proportionnalité',
      h: 6,
      w: '1 – 3',
      capacities: [
        'التمييز بين مجموعات الأعداد وإنجاز العمليات على القوى والمتطابقات الهامة',
        'توظيف التناسبية والنسب المئوية وسلم التصاميم في حل مسائل من الحياة اليومية والعلوم الإنسانية',
      ],
      capacitiesFR: [
        'Manipuler les ensembles de nombres, puissances et identités remarquables',
        'Utiliser la proportionnalité, les pourcentages et les échelles',
      ],
      sections: [
        {
          ar: 'I. مجموعات الأعداد والحساب الجبري',
          fr: 'I. Ensembles de nombres et calcul algébrique',
          items: [
            { badge: 'تذكير', ar: r`المجموعات $\mathbb{N}\subset\mathbb{Z}\subset\mathbb{D}\subset\mathbb{Q}\subset\mathbb{R}$ والعمليات في $\mathbb{R}$`, fr: r`Ensembles $\mathbb{N}\subset\mathbb{Z}\subset\mathbb{D}\subset\mathbb{Q}\subset\mathbb{R}$`, weight: 1.5 },
            { badge: 'خاصية', ar: 'القوى الصحيحة النسبية، الجذور المربعة، والمتطابقات الهامة والنشر والتعميل', fr: 'Puissances, racines carrées et identités remarquables', weight: 2 },
          ],
        },
        {
          ar: 'II. التناسبية والنسب المئوية',
          fr: 'II. Proportionnalité et pourcentages',
          items: [
            { badge: 'طريقة', ar: 'التناسبية الطردية والعكسية، سلم التصاميم والخرائط والسرعة المتوسطة', fr: 'Proportionnalité directe/inverse, échelles', weight: 1.5 },
            { badge: 'تطبيق', ar: 'حساب النسب المئوية (الزيادة والتخفيض وتطور المقادير الإحصائية)', fr: 'Calcul de pourcentages et taux d’évolution', weight: 1 },
          ],
        },
      ],
    },
    {
      id: 'L2',
      ar: 'الترتيب في ℝ والمجالات',
      fr: 'Ordre dans ℝ et Intervalles',
      h: 6,
      w: '4 – 8',
      capacities: [
        'مقارنة عددين حقيقيين وتأطير المجموع والفرق والجداء والخارج',
        'تمثيل المجالات في ℝ وتحديد تقاطعها واتحادها واستعمال القيم المقربة',
      ],
      capacitiesFR: [
        'Comparer et encadrer des nombres réels',
        'Représenter des intervalles, intersection, réunion et valeurs approchées',
      ],
      sections: [
        {
          ar: 'I. الترتيب والعمليات والتأطير',
          fr: 'I. Ordre, opérations et encadrements',
          items: [
            { badge: 'خاصية', ar: 'مقارنة عددين حقيقيين، والترتيب والجمع والضرب والمقلوب', fr: 'Comparaison, ordre et opérations', weight: 2 },
            { badge: 'طريقة', ar: 'التأطير والقيم المقربة (بتفريط وبإفراط) والدقة', fr: 'Encadrements et valeurs approchées', weight: 2 },
          ],
        },
        {
          ar: 'II. المجالات في ℝ والقيمة المطلقة',
          fr: 'II. Intervalles dans ℝ et valeur absolue',
          items: [
            { badge: 'تعريف', ar: 'المجالات المحدودة وغير المحدودة، التقاطع والاتحاد على المستقيم العددي', fr: 'Intervalles, intersection et réunion', weight: 2 },
          ],
        },
      ],
    },
    {
      id: 'L3',
      ar: 'المعادلات والمتراجحات والنظمات',
      fr: 'Équations, Inéquations et Systèmes',
      h: 6,
      w: '8 – 11',
      capacities: [
        'حل معادلات ومتراجحات من الدرجة الأولى والثانية بمجهول واحد ودراسة إشارة حدانية وثلاثية الحدود',
        'حل نظمات معادلتين من الدرجة الأولى بمجهولين جبريا وترييض مسائل',
      ],
      capacitiesFR: [
        'Résoudre équations/inéquations du 1er et 2nd degré et étudier le signe',
        'Résoudre des systèmes 2×2 et modéliser des problèmes',
      ],
      sections: [
        {
          ar: 'I. الدرجة الأولى والثانية بمجهول واحد',
          fr: 'I. 1er et 2nd degré à une inconnue',
          items: [
            { badge: 'طريقة', ar: 'المعادلات والمتراجحات من الدرجة الأولى وإشارة $ax+b$', fr: 'Équations/inéquations du 1er degré et signe de ax+b', weight: 1.5 },
            { badge: 'طريقة', ar: r`حل المعادلة $ax^2+bx+c=0$ باستعمال المميز $\Delta$ وإشارة ثلاثية الحدود`, fr: 'Équation du 2nd degré par discriminant Δ et signe', weight: 2.5 },
          ],
        },
        {
          ar: 'II. نظمات من الدرجة الأولى بمجهولين',
          fr: 'II. Systèmes du 1er degré à deux inconnues',
          items: [
            { badge: 'طريقة', ar: 'حل نظمة معادلتين بمجهولين (التعويض، التأليفة الخطية، والمحددة) وترييض وضعيات', fr: 'Résolution de systèmes 2×2 et mise en équation', weight: 2 },
          ],
        },
      ],
    },
    {
      id: 'L4',
      ar: 'الإحصاء',
      fr: 'Statistiques',
      h: 6,
      w: '12 – 15',
      capacities: [
        'تنظيم معطيات إحصائية في جداول (الحصيص، التردد، المتراكم) وتمثيلها بمخططات مناسبة',
        'حساب وتأويل مقاييس الوضع (المنوال، المعدل الحسابي، القيمة الوسطية) ومقاييس التشتت',
      ],
      capacitiesFR: [
        'Organiser des données statistiques et les représenter graphiquement',
        'Calculer et interpréter paramètres de position et de dispersion',
      ],
      sections: [
        {
          ar: 'I. السلاسل الإحصائية ومقاييس الوضع والتشتت',
          fr: 'I. Séries statistiques, position et dispersion',
          items: [
            { badge: 'تعريف', ar: 'الساكنة، الميزة، الحصيص والتردد (المتراكم)، التمثيل بالأشرطة والقطاعات', fr: 'Population, caractère, effectifs, fréquences et diagrammes', weight: 2 },
            { badge: 'خاصية', ar: 'مقاييس الوضع (المنوال، المعدل الحسابي، القيمة الوسطية)', fr: 'Paramètres de position : mode, moyenne, médiane', weight: 2 },
            { badge: 'خاصية', ar: 'مقاييس التشتت (الانحراف المتوسط، المغايرة، الانحراف الطرازي)', fr: 'Paramètres de dispersion : variance et écart-type', weight: 2 },
          ],
        },
      ],
    },
  ],
  weeks: [
    [['L1', 2]], [['L1', 2]], [['DM1g', 0], ['L1', 2]], [['L2', 2]], [['DM1c', 1], ['L2', 1]],
    [['DS1', 1], ['L2', 1]], [['DS1c', 1], ['L2', 1]], [['L2', 1], ['L3', 1]], [['DM2g', 0], ['L3', 2]], [['L3', 2]],
    [['DM2c', 1], ['L3', 1]], [['L4', 2]], [['L4', 2]], [['L4', 1], ['DS2', 1]], [['L4', 1], ['DS2c', 1]],
  ],
  evals: [
    { id: 'DM1', type: 'DM', n: 1, g: 'DM1g', c: 'DM1c', after: 'L1', ch: 'الحساب العددي والتناسبية', chFR: 'Calcul numérique & proportionnalité', durationHours: 1 },
    { id: 'DS1', type: 'DS', n: 1, g: 'DS1', c: 'DS1c', after: 'L2', ch: 'الحساب العددي + الترتيب في ℝ والمجالات', chFR: 'Calcul numérique & ordre dans ℝ', durationHours: 1, comp: [['الحساب العددي والتناسبية', 50], ['الترتيب في ℝ والمجالات', 50]] },
    { id: 'DM2', type: 'DM', n: 2, g: 'DM2g', c: 'DM2c', after: 'L3', ch: 'الترتيب في ℝ + المعادلات والمتراجحات والنظمات', chFR: 'Ordre, équations & systèmes', durationHours: 1 },
    { id: 'DS2', type: 'DS', n: 2, g: 'DS2', c: 'DS2c', after: 'L4', ch: 'المعادلات والنظمات + الإحصاء', chFR: 'Équations, systèmes & statistiques', durationHours: 1, comp: [['المعادلات والنظمات', 50], ['الإحصاء', 50]] },
  ],
};

// =========================================================================
// TRONC COMMUN LETTRES & SCIENCES HUMAINES (TCLSH) — S2 (2h/semaine, 22h+6h=28h)
// =========================================================================
CURRICULA_1BAC_TC['TCLSH_S2'] = {
  key: 'TCLSH_S2',
  trackCode: 'TCLSH',
  semester: 2,
  name: 'جذع مشترك آداب وعلوم إنسانية — الأسدس الثاني',
  nameFR: 'Tronc Commun Lettres & Sciences Humaines — Semestre II',
  short: 'TC LSH · S2',
  cover: 'الجذع المشترك للآداب والعلوم الإنسانية — السلك الثانوي التأهيلي',
  coverFR: 'Tronc Commun Lettres et Sciences Humaines',
  weeklyHours: 2,
  coefficient: 2,
  dsCount: 2,
  dsDurationHours: 1,
  dmCount: 2,
  file: 'cahier_textes_TCLSH_S2',
  defaultClasses: ['TCLSH1', 'TCLSH2'],
  diagnosticItems: [
    { id: 'D1', badge: 'تذكير', ar: 'مراجعة المعادلات والمتراجحات والإحصاء (الأسدس الأول)', fr: 'Bilan S1 : équations, inéquations et statistiques' },
  ],
  chapters: [
    {
      id: 'L1',
      ar: 'المعلم في المستوى ومعادلة مستقيم',
      fr: "Repère dans le Plan et Équation d'une Droite",
      h: 7,
      w: '1 – 4',
      capacities: [
        'تحديد إحداثيتي نقطة ومتجهة ومنتصف قطعة وحساب المسافة بين نقطتين في معلم متعامد ممنظم',
        'تحديد المعادلة الديكارتية والمختصرة لمستقيم وتوظيف التوازي والتعامد',
      ],
      capacitiesFR: [
        'Calculer coordonnées, milieu et distance dans un repère orthonormé',
        'Déterminer les équations de droites et étudier parallélisme et orthogonalité',
      ],
      sections: [
        {
          ar: 'I. المعلم والإحداثيات في المستوى',
          fr: 'I. Repère et coordonnées dans le plan',
          items: [
            { badge: 'تذكير', ar: 'إحداثيتا نقطة، إحداثيتا متجهة، منتصف قطعة، والمسافة بين نقطتين', fr: 'Coordonnées, milieu et distance entre deux points', weight: 2 },
            { badge: 'خاصية', ar: 'شرط استقامية متجهتين (المحددة) وتوازي مستقيمين', fr: 'Colinéarité de deux vecteurs et parallélisme', weight: 1.5 },
          ],
        },
        {
          ar: 'II. معادلة مستقيم وتقاطع مستقيمين',
          fr: "II. Équation d'une droite et intersection",
          items: [
            { badge: 'تعريف', ar: 'المعادلة الديكارتية والمعادلة المختصرة $y=mx+p$، المعامل الموجه والتعامد', fr: 'Équations cartésienne et réduite, pente et orthogonalité', weight: 2 },
            { badge: 'تطبيق', ar: 'تقاطع مستقيمين والتأويل الهندسي لحل نظمة معادلتين', fr: 'Intersection de droites et interprétation d’un système', weight: 1.5 },
          ],
        },
      ],
    },
    {
      id: 'L2',
      ar: 'عموميات حول الدوال العددية والدوال الاعتيادية',
      fr: 'Généralités sur les Fonctions Numériques',
      h: 9,
      w: '5 – 10',
      capacities: [
        'تحديد مجموعة تعريف دالة عددية ودراسة زوجيتها ورتابتها انطلاقا من صيغتها أو منحناها',
        'تمثيل ودراسة الدالتين $x \\mapsto ax^2$ و $x \\mapsto \\frac{a}{x}$ وتوظيف التمثيل المبياني لحل معادلات ومتراجحات',
      ],
      capacitiesFR: [
        'Déterminer domaine, parité et monotonie d’une fonction numérique',
        'Représenter $ax^2$ et $a/x$ et résoudre graphiquement équations/inéquations',
      ],
      sections: [
        {
          ar: 'I. التعريف، الزوجية، الرتابة والمطاريف',
          fr: 'I. Définition, parité, monotonie et extremums',
          items: [
            { badge: 'تعريف', ar: 'مفهوم الدالة العددية، مجموعة التعريف، جدول القيم والمنحنى المبياني', fr: 'Fonction numérique, domaine et courbe représentative', weight: 2 },
            { badge: 'تعريف', ar: 'الدالة الزوجية والدالة الفردية وتناظر منحنييهما', fr: 'Fonctions paires/impaires et symétries de la courbe', weight: 2 },
            { badge: 'تعريف', ar: 'تغيرات دالة، التزايد والتناقص ومعدل التغير والقيم القصوى والدنيا', fr: 'Variations, taux de variation et extremums', weight: 2 },
          ],
        },
        {
          ar: 'II. الدوال المرجعية والحل المبياني',
          fr: 'II. Fonctions de référence et résolution graphique',
          items: [
            { badge: 'خاصية', ar: r`دراسة وتمثيل الدوال $x\mapsto ax^2$ (الشلجم) و$x\mapsto \frac{a}{x}$ (الهذلول)`, fr: 'Étude des fonctions x ↦ ax² et x ↦ a/x', weight: 3 },
          ],
        },
      ],
    },
    {
      id: 'L3',
      ar: 'الحل المبياني للمتراجحات والبرمجة الخطية',
      fr: 'Résolution Graphique et Programmation Linéaire',
      h: 6,
      w: '11 – 14',
      capacities: [
        'الحل المبياني لمتراجحات ونظمات متراجحات من الدرجة الأولى بمجهولين',
        'توظيف التمثيل المبياني والبرمجة الخطية في حل وضعيات اقتصادية واجتماعية مبسطة',
      ],
      capacitiesFR: [
        'Résoudre graphiquement des inéquations et systèmes à deux inconnues',
        'Appliquer la programmation linéaire à des situations concrètes',
      ],
      sections: [
        {
          ar: 'I. تجزيء المستوى والحل المبياني',
          fr: 'I. Régions du plan et résolution graphique',
          items: [
            { badge: 'طريقة', ar: 'تحديد نصفي المستوى المحددين بمستقيم والحل المبياني لمتراجحة $ax+by+c\\le 0$', fr: 'Demi-plans et résolution graphique de ax+by+c≤0', weight: 3 },
            { badge: 'تطبيق', ar: 'الحل المبياني لنظمة متراجحات وتطبيقات في البرمجة الخطية', fr: 'Systèmes d’inéquations et initiation à la programmation linéaire', weight: 3 },
          ],
        },
      ],
    },
  ],
  weeks: [
    [['L1', 2]], [['L1', 2]], [['DM1g', 0], ['L1', 2]], [['L1', 1], ['DM1c', 1]],
    [['L2', 2]], [['L2', 1], ['DS1', 1]], [['DS1c', 1], ['L2', 1]], [['L2', 2]],
    [['DM2g', 0], ['L2', 2]], [['L2', 1], ['DM2c', 1]], [['L3', 2]], [['L3', 2]],
    [['L3', 1], ['DS2', 1]], [['L3', 1], ['DS2c', 1]],
  ],
  evals: [
    { id: 'DM1', type: 'DM', n: 1, g: 'DM1g', c: 'DM1c', after: 'L1', ch: 'المعلم في المستوى ومعادلة مستقيم', chFR: 'Repère & équation de droite', durationHours: 1 },
    { id: 'DS1', type: 'DS', n: 1, g: 'DS1', c: 'DS1c', after: 'L1', ch: 'المعلم ومعادلة مستقيم + بداية الدوال', chFR: 'Droite dans le plan & début fonctions', durationHours: 1, comp: [['المعلم في المستوى ومعادلة مستقيم', 70], ['مقدمة الدوال', 30]] },
    { id: 'DM2', type: 'DM', n: 2, g: 'DM2g', c: 'DM2c', after: 'L2', ch: 'عموميات حول الدوال العددية والدوال المرجعية', chFR: 'Généralités sur les fonctions', durationHours: 1 },
    { id: 'DS2', type: 'DS', n: 2, g: 'DS2', c: 'DS2c', after: 'L3', ch: 'الدوال العددية + الحل المبياني والبرمجة الخطية', chFR: 'Fonctions & programmation linéaire', durationHours: 1, comp: [['الدوال العددية', 55], ['الحل المبياني والبرمجة الخطية', 45]] },
  ],
};

// =========================================================================
// 1BAC LETTRES & SCIENCES HUMAINES (1BLSH) — S1 (2h/semaine, 24h+6h=30h)
// المرجع: التوجيهات التربوية والأطر المرجعية للامتحان الجهوي الموحد — 1BAC LSH
// =========================================================================
CURRICULA_1BAC_TC['1BLSH_S1'] = {
  key: '1BLSH_S1',
  trackCode: '1BLSH',
  semester: 1,
  name: 'الأولى باكالوريا آداب وعلوم إنسانية — الأسدس الأول',
  nameFR: '1ère Bac Lettres & Sciences Humaines — Semestre I',
  short: '1BAC LSH · S1',
  cover: 'السنة الأولى من سلك الباكالوريا — شعبة الآداب والعلوم الإنسانية (امتحان جهوي)',
  coverFR: r`1\textsuperscript{ère} Bac Lettres et Sciences Humaines`,
  weeklyHours: 2,
  coefficient: 2,
  dsCount: 2,
  dsDurationHours: 1,
  dmCount: 2,
  file: 'cahier_textes_1BAC_LSH_S1',
  defaultClasses: ['1BAC LSH1', '1BAC LSH2'],
  diagnosticItems: [
    ...BASE_DIAG_COMMON,
    { id: 'D4', badge: 'دعم 1', ar: 'النسب المئوية، التناسبية والمعادلات من الدرجة الأولى والثانية', fr: 'Pourcentages, proportionnalité et équations 1er/2nd degré' },
    { id: 'D5', badge: 'دعم 2', ar: 'عموميات حول الدوال العددية والنظمات (الجذع المشترك)', fr: 'Généralités sur les fonctions et systèmes 2×2 (TC)' },
  ],
  chapters: [
    {
      id: 'L1',
      ar: 'مبادئ في المنطق',
      fr: 'Notions de Logique',
      h: 6,
      w: '1 – 3',
      capacities: [
        'التعرف على العبارة الرياضية وتحديد قيمة حقيقتها وبناء نفي عبارة وعبارات مركبة باستعمال الروابط المنطقية',
        'استعمال المكممين الكوني $\\forall$ والوجودي $\\exists$ في صياغة عبارات بسيطة ونفيها',
        'توظيف أنماط الاستدلال البسيط (المثال المضاد، فصل الحالات، التكافؤات المتتالية) في براهين ملائمة',
      ],
      capacitiesFR: [
        'Identifier une proposition, déterminer sa valeur de vérité et utiliser les connecteurs logiques',
        'Utiliser les quantificateurs $\\forall$ et $\\exists$ et exprimer la négation d’une proposition',
        'Employer le contre-exemple, la disjonction des cas et les équivalences successives',
      ],
      sections: [
        {
          ar: 'I. العبارات والعمليات المنطقية وجداول الحقيقة',
          fr: 'I. Propositions, connecteurs logiques et tables de vérité',
          items: [
            { badge: 'نشاط بنائي', ar: 'أنشطة تمهيدية حول العبارة الرياضية وقيمة الحقيقة والنفي $\\overline{P}$', fr: 'Activité : proposition, valeur de vérité et négation', weight: 1.5 },
            { badge: 'تعريف', ar: 'العمليات المنطقية: العطف ($P \\land Q$)، الفصل ($P \\lor Q$)، الاستلزام ($P \\Rightarrow Q$) والتكافؤ ($P \\Leftrightarrow Q$)', fr: 'Connecteurs : conjonction, disjonction, implication et équivalence', weight: 2 },
          ],
        },
        {
          ar: 'II. الدوال العبارية والمكممات وأنماط الاستدلال',
          fr: 'II. Quantificateurs et modes de raisonnement',
          items: [
            { badge: 'تعريف', ar: r`الدالة العبارية، المكمم الكوني $\forall$ والمكمم الوجودي $\exists$ ونفي عبارة مكممة`, fr: r`Fonction propositionnelle, quantificateurs $\forall, \exists$ et négation`, weight: 1.5 },
            { badge: 'طريقة', ar: 'أنماط الاستدلال البسيط: المثال المضاد، فصل الحالات، والاستلزام المضاد للعكس', fr: 'Contre-exemple, disjonction des cas et contraposée', weight: 1 },
          ],
        },
      ],
    },
    {
      id: 'L2',
      ar: 'الحساب العددي: التناسبية، المعادلات والمتراجحات والنظمات',
      fr: 'Calcul Numérique : Proportionnalité, Équations, Inéquations et Systèmes',
      h: 10,
      w: '4 – 10',
      capacities: [
        'حل مسائل تؤول إلى التناسبية وحساب النسب المئوية (الزيادة، التخفيض، السلم)',
        'حل معادلات ومتراجحات من الدرجة الثانية بمجهول واحد باستعمال المميز $\\Delta$ ودراسة إشارة ثلاثية الحدود',
        'حل نظمات معادلتين من الدرجة الأولى بمجهولين جبريا ومبيانيا وتوظيفها في ترييض مسائل',
      ],
      capacitiesFR: [
        'Résoudre des problèmes de proportionnalité, pourcentages (hausse, baisse) et échelles',
        'Résoudre équations et inéquations du 2nd degré par $\\Delta$ et étudier le signe d’un trinôme',
        'Résoudre des systèmes 2×2 algébriquement et graphiquement et modéliser des problèmes',
      ],
      sections: [
        {
          ar: 'I. التناسبية والنسب المئوية وسلم التصاميم',
          fr: 'I. Proportionnalité, pourcentages et échelles',
          items: [
            { badge: 'نشاط بنائي', ar: 'جدول التناسبية، معامل التناسبية، الرابع المتناسب وتطبيقات في الحياة اليومية', fr: 'Tableau de proportionnalité, coefficient et quatrième proportionnelle', weight: 1.5 },
            { badge: 'خاصية', ar: 'النسب المئوية: حساب نسبة مئوية، نسبة الزيادة ونسبة التخفيض ($1\\pm \\frac{t}{100}$) والسلم', fr: 'Pourcentages : hausse, baisse $(1\\pm t/100)$ et échelle', weight: 2 },
          ],
        },
        {
          ar: 'II. المعادلات والمتراجحات من الدرجة الثانية بمجهول واحد',
          fr: 'II. Équations et inéquations du second degré à une inconnue',
          items: [
            { badge: 'طريقة', ar: r`حل المعادلة $ax^2+bx+c=0$ بالمميز $\Delta=b^2-4ac$ وتعميل ثلاثية الحدود`, fr: r`Résolution de $ax^2+bx+c=0$ par $\Delta$ et factorisation`, weight: 2 },
            { badge: 'خاصية', ar: r`إشارة ثلاثية الحدود $ax^2+bx+c$ وحل متراجحات من الدرجة الثانية (ومعادلات تؤول إليها)`, fr: r`Signe du trinôme $ax^2+bx+c$ et inéquations du 2nd degré`, weight: 2 },
          ],
        },
        {
          ar: 'III. نظمات معادلتين من الدرجة الأولى بمجهولين',
          fr: 'III. Systèmes de deux équations du 1er degré à deux inconnues',
          items: [
            { badge: 'طريقة', ar: 'حل نظمة معادلتين بمجهولين: التعويض، التأليفة الخطية وطريقة المحددة', fr: 'Résolution de systèmes 2×2 : substitution, combinaison et déterminant', weight: 1.5 },
            { badge: 'تطبيق', ar: 'ترييض وحل مسائل اقتصادية واجتماعية باستعمال المعادلات والنظمات', fr: 'Mise en équation et résolution de problèmes concrets', weight: 1 },
          ],
        },
      ],
    },
    {
      id: 'L3',
      ar: 'عموميات حول الدوال العددية',
      fr: 'Généralités sur les Fonctions Numériques',
      h: 8,
      w: '10 – 15',
      capacities: [
        'تحديد مجموعة تعريف دالة عددية ودراسة زوجيتها وفرديتها وتأويل ذلك مبيانيا',
        'تحديد رتابة دالة ومطاريفها ومقارنة دالتين انطلاقا من صيغتيهما أو من تمثيلهما المبياني',
        'استعمال التمثيل المبياني لحل معادلات $f(x)=k$ و $f(x)=g(x)$ ومتراجحات مرتبطة بها',
      ],
      capacitiesFR: [
        'Déterminer le domaine de définition et étudier la parité d’une fonction',
        'Étudier monotonie, extremums et comparer deux fonctions algébriquement et graphiquement',
        'Résoudre graphiquement des équations $f(x)=k$, $f(x)=g(x)$ et inéquations associées',
      ],
      sections: [
        {
          ar: 'I. مجموعة التعريف، الزوجية، الرتابة والمطاريف',
          fr: 'I. Domaine, parité, monotonie et extremums',
          items: [
            { badge: 'تذكير', ar: 'مجموعة تعريف دالة حدودية أو جذرية، وصورة وسوابق عدد، ومنحنى دالة', fr: 'Domaine de définition, images, antécédents et courbe', weight: 2 },
            { badge: 'تعريف', ar: 'الدالة الزوجية والدالة الفردية وعناصر التماثل في معلم متعامد', fr: 'Fonctions paires/impaires et symétries de la courbe', weight: 2 },
            { badge: 'خاصية', ar: 'معدل التغير، رتابة دالة على مجال، جدول التغيرات والقيم القصوى والدنيا', fr: 'Taux de variation, monotonie, tableau de variations et extremums', weight: 2 },
          ],
        },
        {
          ar: 'II. الدوال المحدودة ومقارنة دالتين والحل المبياني',
          fr: 'II. Fonctions bornées, comparaison et résolution graphique',
          items: [
            { badge: 'تعريف', ar: 'الدالة المكبورة، المصغورة، المحدودة ومقارنة دالتين (الوضع النسبي لمنحنيين)', fr: 'Fonctions majorées, minorées, bornées et position relative', weight: 1 },
            { badge: 'تطبيق', ar: 'الحل المبياني لمعادلات ومتراجحات $f(x)=k$ و $f(x)\\le g(x)$ (أنشطة تطبيقية)', fr: 'Résolution graphique de $f(x)=k$ et $f(x)\\le g(x)$', weight: 1 },
          ],
        },
      ],
    },
  ],
  weeks: [
    [['L1', 2]], [['L1', 2]], [['DM1g', 0], ['L1', 2]], [['L2', 2]], [['DM1c', 1], ['L2', 1]],
    [['DS1', 1], ['L2', 1]], [['DS1c', 1], ['L2', 1]], [['L2', 2]], [['DM2g', 0], ['L2', 2]], [['L2', 1], ['L3', 1]],
    [['DM2c', 1], ['L3', 1]], [['L3', 2]], [['L3', 2]], [['L3', 1], ['DS2', 1]], [['L3', 1], ['DS2c', 1]],
  ],
  evals: [
    { id: 'DM1', type: 'DM', n: 1, g: 'DM1g', c: 'DM1c', after: 'L1', ch: 'مبادئ في المنطق + بداية التناسبية', chFR: 'Notions de logique & proportionnalité', durationHours: 1 },
    { id: 'DS1', type: 'DS', n: 1, g: 'DS1', c: 'DS1c', after: 'L1', ch: 'مبادئ في المنطق + التناسبية والنسب المئوية', chFR: 'Logique & proportionnalité/pourcentages', durationHours: 1, comp: [['مبادئ في المنطق', 55], ['التناسبية والنسب المئوية', 45]] },
    { id: 'DM2', type: 'DM', n: 2, g: 'DM2g', c: 'DM2c', after: 'L2', ch: 'المعادلات والمتراجحات من الدرجة 2 والنظمات', chFR: 'Équations/inéquations 2nd degré & systèmes', durationHours: 1 },
    { id: 'DS2', type: 'DS', n: 2, g: 'DS2', c: 'DS2c', after: 'L3', ch: 'المعادلات والنظمات + عموميات حول الدوال العددية', chFR: 'Équations/systèmes & généralités sur les fonctions', durationHours: 1, comp: [['المعادلات والمتراجحات والنظمات', 50], ['عموميات حول الدوال العددية', 50]] },
  ],
};

// =========================================================================
// 1BAC LETTRES & SCIENCES HUMAINES (1BLSH) — S2 (2h/semaine, 24h+6h=30h)
// تحضير للامتحان الجهوي الموحد (المتتاليات، التعداد، النهايات، الاشتقاق ودراسة الدوال)
// =========================================================================
CURRICULA_1BAC_TC['1BLSH_S2'] = {
  key: '1BLSH_S2',
  trackCode: '1BLSH',
  semester: 2,
  name: 'الأولى باكالوريا آداب وعلوم إنسانية — الأسدس الثاني',
  nameFR: '1ère Bac Lettres & Sciences Humaines — Semestre II',
  short: '1BAC LSH · S2',
  cover: 'السنة الأولى من سلك الباكالوريا — شعبة الآداب والعلوم الإنسانية (تحضير للامتحان الجهوي)',
  coverFR: r`1\textsuperscript{ère} Bac Lettres et Sciences Humaines`,
  weeklyHours: 2,
  coefficient: 2,
  dsCount: 2,
  dsDurationHours: 1,
  dmCount: 2,
  file: 'cahier_textes_1BAC_LSH_S2',
  defaultClasses: ['1BAC LSH1', '1BAC LSH2'],
  diagnosticItems: [
    { id: 'D1', badge: 'تذكير', ar: 'مراجعة المعادلات من الدرجة الثانية، إشارة ثلاثية الحدود وعموميات الدوال (الأسدس الأول)', fr: 'Bilan S1 : équations 2nd degré, signe et généralités sur les fonctions' },
  ],
  chapters: [
    {
      id: 'L1',
      ar: 'المتتاليات العددية',
      fr: 'Suites Numériques',
      h: 8,
      w: '1 – 4',
      capacities: [
        'حساب حدود متتالية معرفة بصيغة صريحة أو بعلاقة ترجعية وتحديد رتابتها',
        'التعرف على متتالية حسابية أو هندسية وتحديد أساسها وحدها العام ومجموع حدود متتابعة منها',
        'استعمال المتتاليات الحسابية والهندسية في حل مسائل وتدريبات الامتحان الجهوي',
      ],
      capacitiesFR: [
        'Calculer des termes d’une suite explicite ou récurrente et étudier sa monotonie',
        'Reconnaître une suite arithmétique ou géométrique, exprimer le terme général et la somme',
        'Résoudre des problèmes de l’examen régional à l’aide des suites',
      ],
      sections: [
        {
          ar: 'I. عموميات حول المتتاليات العددية',
          fr: 'I. Généralités sur les suites numériques',
          items: [
            { badge: 'تعريف', ar: 'مفهوم المتتالية العددية، التوليد بصيغة صريحة وبعلاقة ترجعية، وحساب الحدود الأولى', fr: 'Définition, suite explicite/récurrente et calcul des termes', weight: 1.5 },
            { badge: 'خاصية', ar: 'رتابة متتالية عددية (دراسة إشارة $u_{n+1}-u_n$)', fr: 'Monotonie d’une suite par le signe de $u_{n+1}-u_n$', weight: 1 },
          ],
        },
        {
          ar: 'II. المتتالية الحسابية',
          fr: 'II. Suite arithmétique',
          items: [
            { badge: 'تعريف', ar: 'تعريف المتتالية الحسابية، الأساس $r$، والحد العام $u_n=u_p+(n-p)r$', fr: 'Suite arithmétique, raison $r$ et terme général $u_n=u_p+(n-p)r$', weight: 1.5 },
            { badge: 'خاصية', ar: r`مجموع حدود متتابعة من متتالية حسابية $S=\frac{n-p+1}{2}(u_p+u_n)$ وتطبيقات`, fr: r`Somme de termes consécutifs d’une suite arithmétique`, weight: 1.5 },
          ],
        },
        {
          ar: 'III. المتتالية الهندسية',
          fr: 'III. Suite géométrique',
          items: [
            { badge: 'تعريف', ar: 'تعريف المتتالية الهندسية، الأساس $q$، والحد العام $u_n=u_p \\cdot q^{n-p}$', fr: 'Suite géométrique, raison $q$ et terme général $u_n=u_p q^{n-p}$', weight: 1.5 },
            { badge: 'خاصية', ar: r`مجموع حدود متتابعة من متتالية هندسية $S=u_p\frac{1-q^{n-p+1}}{1-q}$ ($q\neq 1$) وتطبيقات جهوية`, fr: r`Somme de termes d’une suite géométrique et applications`, weight: 1 },
          ],
        },
      ],
    },
    {
      id: 'L2',
      ar: 'التعداد',
      fr: 'Dénombrement',
      h: 6,
      w: '5 – 9',
      capacities: [
        'استعمال المبدأ الأساسي للتعداد وشجرة الاختيارات لتحديد عدد الإمكانيات في وضعيات ملموسة',
        'توظيف الترتيبات بتكرار $n^p$، الترتيبات بدون تكرار $A_n^p$، التبديلات $n!$، والتأليفات $C_n^p$',
        'تمييز ونمذجة وضعيات السحب (تأنيا، بالتتابع وبإحلال، بالتتابع وبدون إحلال) وحل تمارين جهوية',
      ],
      capacitiesFR: [
        'Appliquer le principe fondamental du dénombrement et les arbres de choix',
        'Utiliser $n^p$, $A_n^p$, $n!$ et $C_n^p$ et leurs propriétés',
        'Modéliser les tirages (simultané, successif avec ou sans remise)',
      ],
      sections: [
        {
          ar: 'I. المبدأ الأساسي للتعداد وشجرة الاختيارات',
          fr: 'I. Principe fondamental du dénombrement et arbres',
          items: [
            { badge: 'نشاط بنائي', ar: 'شجرة الاختيارات، المبدأ الأساسي للتعداد (مبدأ الجداء) ورئيسي مجموعة منتهية', fr: 'Arbre de choix, principe fondamental et cardinal', weight: 1.5 },
          ],
        },
        {
          ar: 'II. الترتيبات، التبديلات والتأليفات',
          fr: 'II. Arrangements, permutations et combinaisons',
          items: [
            { badge: 'تعريف', ar: 'الترتيبات بتكرار $n^p$، الترتيبات بدون تكرار $A_n^p$ والتبديلات $n!$', fr: 'Arrangements avec/sans répétition ($n^p$, $A_n^p$) et permutations ($n!$)', weight: 2 },
            { badge: 'تعريف', ar: 'التأليفات $C_n^p=\\frac{A_n^p}{p!}$ وخاصياتها ($C_n^p=C_n^{n-p}$)', fr: 'Combinaisons $C_n^p$ et propriétés', weight: 1.5 },
            { badge: 'تطبيق', ar: 'وضعيات السحب (في آن واحد، بالتتابع وبإحلال، بالتتابع وبدون إحلال) وتمارين الامتحان الجهوي', fr: 'Modélisation des tirages et exercices type examen régional', weight: 1 },
          ],
        },
      ],
    },
    {
      id: 'L3',
      ar: 'نهايات الدوال العددية',
      fr: "Limites d'une Fonction Numérique",
      h: 4,
      w: '9 – 11',
      capacities: [
        'حساب نهايات الدوال الحدودية والدوال الجذرية عند عدد حقيقي $x_0$ وعند $+\\infty$ و $-\\infty$',
        'حساب النهاية على اليمين واليسار في نقطة وإزالة الأشكال غير المحددة البسيطة بالتعميل',
      ],
      capacitiesFR: [
        'Calculer les limites de fonctions polynômes et rationnelles en $x_0$ et en $\\pm\\infty$',
        'Calculer les limites à droite/à gauche et lever les formes indéterminées simples',
      ],
      sections: [
        {
          ar: 'I. النهايات الاعتيادية والعمليات على النهايات',
          fr: 'I. Limites usuelles et opérations sur les limites',
          items: [
            { badge: 'تعريف', ar: 'النهاية عند نقطة $x_0$، النهاية على اليمين وعلى اليسار، والنهاية عند $\\pm\\infty$', fr: 'Limite en $x_0$, limites à droite/gauche et limites en $\\pm\\infty$', weight: 2 },
            { badge: 'خاصية', ar: 'نهايات الدوال الحدودية والجذرية عند $\\pm\\infty$ وإزالة الشكل غير المحدد $\\frac{0}{0}$ بالتعميل', fr: 'Limites des polynômes/rationnelles et levée de FI $0/0$', weight: 2 },
          ],
        },
      ],
    },
    {
      id: 'L4',
      ar: 'الاشتقاق ودراسة الدوال وتمثيلها',
      fr: 'Dérivation et Étude de Fonctions',
      h: 6,
      w: '12 – 15',
      capacities: [
        'حساب العدد المشتق $f\'(x_0)$ وتحديد معادلة المماس لمنحنى دالة في نقطة منه',
        'حساب الدالة المشتقة لدوال حدودية وجذرية باستعمال قواعد الاشتقاق والعمليات',
        'ربط إشارة $f\'(x)$ برتابة الدالة ومطاريفها، ودراسة وتمثيل دوال حدودية (درجة 2 و3) ودوال متخاطة',
      ],
      capacitiesFR: [
        'Calculer le nombre dérivé $f\'(x_0)$ et déterminer l’équation de la tangente',
        'Dériver fonctions polynômes et rationnelles à l’aide des règles de dérivation',
        'Relier signe de $f\'$ et variations, étudier et tracer des fonctions polynômes et homographiques',
      ],
      sections: [
        {
          ar: 'I. العدد المشتق، المماس والدالة المشتقة',
          fr: 'I. Nombre dérivé, tangente et fonction dérivée',
          items: [
            { badge: 'تعريف', ar: 'قابلية الاشتقاق في نقطة $x_0$، العدد المشتق $f\'(x_0)$ ومعادلة المماس $y=f\'(x_0)(x-x_0)+f(x_0)$', fr: 'Nombre dérivé $f\'(x_0)$ et équation de la tangente', weight: 1.5 },
            { badge: 'خاصية', ar: 'مشتقات الدوال الاعتيادية والعمليات على الدوال المشتقة ($u+v$, $ku$, $u\\cdot v$, $u/v$)', fr: 'Dérivées usuelles et opérations sur les fonctions dérivées', weight: 1.5 },
          ],
        },
        {
          ar: 'II. تطبيقات الاشتقاق ودراسة وتمثيل الدوال',
          fr: 'II. Applications de la dérivation et représentation graphique',
          items: [
            { badge: 'مبرهنة', ar: 'العلاقة بين إشارة $f\'(x)$ ورتابة الدالة $f$ والمطاريف (جدول التغيرات)', fr: 'Signe de $f\'$, monotonie, extremums et tableau de variations', weight: 1.5 },
            { badge: 'تطبيق', ar: 'دراسة وتمثيل دوال حدودية من الدرجة 2 و3 ودوال متخاطة $\\frac{ax+b}{cx+d}$ (تحضير للجهوي)', fr: 'Étude et tracé de polynômes (deg 2, 3) et fonctions homographiques', weight: 1.5 },
          ],
        },
      ],
    },
  ],
  weeks: [
    [['L1', 2]], [['L1', 2]], [['DM1g', 0], ['L1', 2]], [['L1', 2]], [['DM1c', 1], ['L2', 1]],
    [['DS1', 1], ['L2', 1]], [['DS1c', 1], ['L2', 1]], [['L2', 2]], [['DM2g', 0], ['L2', 1], ['L3', 1]], [['L3', 2]],
    [['DM2c', 1], ['L3', 1]], [['L4', 2]], [['L4', 2]], [['L4', 1], ['DS2', 1]], [['L4', 1], ['DS2c', 1]],
  ],
  evals: [
    { id: 'DM1', type: 'DM', n: 1, g: 'DM1g', c: 'DM1c', after: 'L1', ch: 'المتتاليات العددية (الحسابية والهندسية)', chFR: 'Suites numériques (arithmétiques & géométriques)', durationHours: 1 },
    { id: 'DS1', type: 'DS', n: 1, g: 'DS1', c: 'DS1c', after: 'L1', ch: 'المتتاليات العددية + مبادئ التعداد', chFR: 'Suites numériques & début dénombrement', durationHours: 1, comp: [['المتتاليات العددية', 70], ['مبادئ التعداد', 30]] },
    { id: 'DM2', type: 'DM', n: 2, g: 'DM2g', c: 'DM2c', after: 'L2', ch: 'التعداد + نهايات الدوال العددية', chFR: 'Dénombrement & limites de fonctions', durationHours: 1 },
    { id: 'DS2', type: 'DS', n: 2, g: 'DS2', c: 'DS2c', after: 'L4', ch: 'النهايات + الاشتقاق ودراسة الدوال (نموذج جهوي)', chFR: 'Limites, dérivation & étude de fonctions (type régional)', durationHours: 1, comp: [['التعداد والنهايات', 40], ['الاشتقاق ودراسة الدوال', 60]] },
  ],
};

