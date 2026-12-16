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
              { badge: 'تعريف', ar: 'نفي عبارة، نفي المكممات، العطف ($\\land$) والفصل ($\\lor$) وجداول الحقيقة', fr: 'Négation, conjonction, disjonction et tables de vérité', weight: 1.5 },
              { badge: 'خاصية', ar: 'الاستلزام والتكافؤ المنطقي وقانونا موركان والتكافؤ والاستلزام المضاد للعكس', fr: 'Implication, équivalence, lois de De Morgan et contraposée', weight: 1.5 },
              { badge: 'تطبيق', ar: 'التكافؤات المتتالية وتبرير العبارات المكممة', fr: 'Équivalences successives et propositions quantifiées', weight: 1.25 },
            ],
          },
          {
            ar: 'II. أنماط الاستدلال الرياضي',
            fr: 'II. Modes de raisonnement mathématique',
            items: [
              { badge: 'طريقة', ar: 'الاستدلال الاستنتاجي والاستدلال بالمثال المضاد', fr: 'Déduction et raisonnement par contre-exemple', weight: 1.25 },
              { badge: 'طريقة', ar: 'الاستدلال بفصل الحالات والاستدلال بالاستلزام المضاد للعكس', fr: 'Disjonction des cas et contraposée', weight: 1.25 },
              { badge: 'طريقة', ar: 'الاستدلال بالخلف وتطبيقاته الحسابية والهندسية', fr: "Raisonnement par l'absurde et applications", weight: 1.25 },
              { badge: 'طريقة', ar: 'مبدأ الاستدلال بالترجع (الترجع البسيط والترجع القوي) وتطبيقات', fr: 'Raisonnement par récurrence simple et forte', weight: 1.5 },
            ],
          },
        ],
      },
      {
        id: 'L2',
        ar: 'المجموعات والتطبيقات',
        fr: 'Ensembles et Applications',
        h: 16,
        w: '2 – 5',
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
              { badge: 'نشاط بنائي', ar: 'أنشطة للانتقال من الكتابة بالتفصيل إلى الكتابة بالإدراك ومخططات فن', fr: 'Activité : extension, compréhension et diagrammes de Venn', weight: 1 },
              { badge: 'تعريف', ar: r`التضمن والتساوي، ومجموعة الأجزاء $\mathcal{P}(E)$`, fr: r`Inclusion, égalité et ensemble des parties $\mathcal{P}(E)$`, weight: 1.25 },
              { badge: 'خاصية', ar: 'التقاطع والاتحاد والمتمم وقوانين موركان والتوزيعية', fr: 'Intersection, réunion, complémentaire et lois de De Morgan', weight: 1.5 },
              { badge: 'خاصية', ar: 'الفرق $A\\setminus B$ والفرق التماثلي $A\\Delta B$ والجداء الديكارتي $E\\times F$', fr: 'Différence, différence symétrique et produit cartésien', weight: 1.5 },
              { badge: 'تطبيق', ar: 'البراهين في نظرية المجموعات المعممة', fr: 'Démonstrations sur les familles d’ensembles', weight: 1.25 },
            ],
          },
          {
            ar: 'II. التطبيقات: التباين والشمول والتقابل',
            fr: 'II. Applications : injection, surjection, bijection',
            items: [
              { badge: 'تعريف', ar: 'التطبيق، التساوي، القصور والتمديد', fr: 'Application, égalité, restriction et prolongement', weight: 1.25 },
              { badge: 'تعريف', ar: 'الصورة المباشرة $f(A)$ والصورة العكسية $f^{-1}(B)$ وخواصهما', fr: 'Image directe $f(A)$ et image réciproque $f^{-1}(B)$', weight: 1.5 },
              { badge: 'تعريف', ar: 'التطبيق التبايني والتطبيق الشمولي وأمثلة', fr: 'Application injective et application surjective', weight: 1.5 },
              { badge: 'مبرهنة', ar: 'التطبيق التقابلي والتطبيق العكسي $f^{-1}$ والخاصية المميزة', fr: 'Bijection et application réciproque $f^{-1}$', weight: 1.5 },
              { badge: 'خاصية', ar: r`مركب تطبيقين $g\circ f$، وخاصيات التباين والشمول والتقابل مع التركيب`, fr: r`Composition $g\circ f$ et propriétés`, weight: 1.5 },
              { badge: 'تطبيق', ar: 'تطبيقات: إثبات التقابل وتحديد $f^{-1}$ وتطبيقات هندسية/عددية (1)', fr: 'Applications sur les bijections et $f^{-1}$ (1)', weight: 1.25 },
              { badge: 'تطبيق', ar: 'مسائل شاملة في المجموعات والتطبيقات (2)', fr: 'Problèmes de synthèse : ensembles et applications (2)', weight: 1 },
            ],
          },
        ],
      },
      {
        id: 'L3',
        ar: 'عموميات حول الدوال العددية',
        fr: 'Généralités sur les Fonctions Numériques',
        h: 16,
        w: '5 – 8',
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
              { badge: 'تذكير', ar: 'مجموعة التعريف، الزوجية، الفردية وعناصر التماثل لمبيان دالة', fr: 'Domaine, parité et éléments de symétrie', weight: 1.25 },
              { badge: 'نشاط بنائي', ar: 'مقاربة مبيانية للدوال المحدودة والدورية والجزء الصحيح', fr: 'Activité : fonctions bornées, périodiques et partie entière', weight: 1 },
              { badge: 'تعريف', ar: 'الدوال المكبورة، المصغورة، المحدودة — المطاريف المطلقة والنسبية', fr: 'Fonctions majorées, minorées, bornées et extremums', weight: 1.5 },
              { badge: 'تعريف', ar: 'الدالة الدورية وتقليص مجال الدراسة', fr: 'Périodicité et réduction du domaine d’étude', weight: 1.25 },
              { badge: 'تعريف', ar: 'دالة الجزء الصحيح $x\\mapsto E(x)$ وخاصياتها ومنحناها', fr: 'Fonction partie entière $E(x)$ : propriétés et courbe', weight: 1.5 },
              { badge: 'طريقة', ar: 'حل معادلات ومتراجحات تتضمن الجزء الصحيح $E(x)$', fr: 'Équations et inéquations avec $E(x)$', weight: 1.25 },
            ],
          },
          {
            ar: 'II. الرتابة ومركب دالتين والدوال المرجعية',
            fr: 'II. Monotonie, composition et fonctions usuelles',
            items: [
              { badge: 'خاصية', ar: 'تغيرات ورتابة $f+\\lambda$ و$\\lambda f$ ومقارنة دالتين', fr: 'Variations de $f+\\lambda$, $\\lambda f$ et comparaison', weight: 1.25 },
              { badge: 'خاصية', ar: 'رتابة مركب دالتين $g\\circ f$ ومجال تعريفه', fr: 'Sens de variation de la composée $g\\circ f$', weight: 1.5 },
              { badge: 'تطبيق', ar: r`دراسة وتمثيل $x\mapsto ax^3$ و $x\mapsto \sqrt{x+a}$`, fr: r`Étude et courbe de $ax^3$ et $\sqrt{x+a}$`, weight: 1.5 },
              { badge: 'تطبيق', ar: 'دراسة دوال مرتبطة بالجزء الصحيح والقيمة المطلقة', fr: 'Fonctions liées à la partie entière et la valeur absolue', weight: 1.5 },
              { badge: 'تطبيق', ar: 'صورة مجال بدالة وحل معادلات ومتراجحات بارامترية مبيانيا', fr: 'Image d’un intervalle et résolution graphique paramétrique', weight: 1.5 },
              { badge: 'TICE', ar: 'استغلال GeoGebra لاستكشاف صورة مجال والتقاطعات البارامترية', fr: 'Exploitation graphique dynamique avec GeoGebra', weight: 1 },
            ],
          },
        ],
      },
      {
        id: 'L4',
        ar: 'المرجح في المستوى',
        fr: 'Barycentre dans le Plan',
        h: 8,
        w: '8 – 9',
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
              { badge: 'نشاط بنائي', ar: 'وضعية فيزيائية (مركز الكتلة وتوازن رافعة) لتقديم المرجح', fr: 'Activité : équilibre et centre de masse', weight: 1 },
              { badge: 'تعريف', ar: 'مرجح نقطتين متزنتين — الوجود والوحدانية والخاصية المميزة', fr: 'Barycentre de 2 points : existence et caractérisation', weight: 1.25 },
              { badge: 'خاصية', ar: 'ثبات المرجح وإحداثيات المرجح في معلم في المستوى', fr: 'Homogénéité et coordonnées du barycentre', weight: 1.25 },
              { badge: 'تعريف', ar: 'مرجح $n$ نقطة ($n=3,4$) وخاصية التجميعية', fr: 'Barycentre de $n$ points et associativité', weight: 1.5 },
              { badge: 'تطبيق', ar: 'إثبات استقامية ثلاث نقط وتلاقي مستقيمات في المثلث', fr: 'Démonstrations d’alignement et de concours', weight: 1.5 },
              { badge: 'تطبيق', ar: 'تحديد مجموعات النقط الهندسية باستعمال المرجح', fr: 'Détermination de lieux géométriques par le barycentre', weight: 1.5 },
            ],
          },
        ],
      },
      {
        id: 'L5',
        ar: 'الجداء السلمي في المستوى وتطبيقاته',
        fr: 'Produit Scalaire dans le Plan',
        h: 16,
        w: '9 – 12',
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
              { badge: 'تذكير', ar: 'الجداء السلمي، مبرهنة الكاشي، مبرهنة المتوسط وقانون الجيوب', fr: 'Rappels : produit scalaire, Al-Kashi et médiane', weight: 1.25 },
              { badge: 'نشاط بنائي', ar: 'تعبير الجداء السلمي والمحددة بالإحداثيات في معلم متعامد ممنظم', fr: 'Activité : expression analytique et déterminant en repère orthonormé', weight: 1 },
              { badge: 'خاصية', ar: 'حساب $\\cos\\theta$ و$\\sin\\theta$ لزاوية موجهة ومساحة مثلث', fr: 'Calcul de $\\cos\\theta$, $\\sin\\theta$ et aire d’un triangle', weight: 1.5 },
              { badge: 'تعريف', ar: 'المتجهة المنظمية لمستقيم ومعادلة مستقيم بمتجهة منظمية', fr: 'Vecteur normal et équation cartésienne d’une droite', weight: 1.25 },
              { badge: 'خاصية', ar: 'تعامد وتوازي مستقيمين ومسافة نقطة عن مستقيم $d(A,(D))$', fr: 'Orthogonalité, parallélisme et distance point-droite', weight: 1.5 },
            ],
          },
          {
            ar: 'II. الدراسة التحليلية للدائرة',
            fr: 'II. Étude analytique du cercle',
            items: [
              { badge: 'تعريف', ar: 'معادلة ديكارتية لدائرة (بمركز وشعاع أو بقطر $[AB]$)', fr: 'Équation cartésienne du cercle (centre-rayon, diamètre)', weight: 1.5 },
              { badge: 'تعريف', ar: 'التمثيل البارامتري لدائرة في المستوى', fr: 'Représentation paramétrique du cercle', weight: 1.25 },
              { badge: 'طريقة', ar: r`دراسة طبيعة المجموعة $x^2+y^2+ax+by+c=0$ بالشكل القانوني`, fr: 'Identification de $x^2+y^2+ax+by+c=0$', weight: 1.5 },
              { badge: 'طريقة', ar: 'الأوضاع النسبية لدائرة ومستقيم تحليليا ومبيانيا', fr: 'Positions relatives droite-cercle', weight: 1.5 },
              { badge: 'خاصية', ar: 'معادلة المماس لدائرة في نقطة منها أو من نقطة خارجها', fr: 'Équation de la tangente au cercle', weight: 1.25 },
              { badge: 'تطبيق', ar: 'الحل المبياني لمتراجحات تحددها دائرة (القرص وداخل/خارج الدائرة)', fr: 'Résolution graphique d’inéquations liées au cercle', weight: 1.25 },
              { badge: 'تطبيق', ar: 'تمارين توليفية في الهندسة التحليلية للجداء السلمي والدائرة', fr: 'Problèmes de synthèse : analytique du cercle', weight: 1.25 },
            ],
          },
        ],
      },
      {
        id: 'L6',
        ar: 'الحساب المثلثي',
        fr: 'Calcul Trigonométrique',
        h: 10,
        w: '12 – 14',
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
              { badge: 'نشاط بنائي', ar: 'استنتاج صيغة $\\cos(a-b)$ باستعمال الجداء السلمي التحليلي', fr: 'Activité : démonstration de $\\cos(a-b)$ par produit scalaire', weight: 1 },
              { badge: 'خاصية', ar: 'صيغ الجمع $\\cos(a\\pm b)$، $\\sin(a\\pm b)$ و$\\tan(a\\pm b)$', fr: 'Formules d’addition pour cos, sin et tan', weight: 1.25 },
              { badge: 'خاصية', ar: 'صيغ ضعف الزاوية ونصف الزاوية وتطبيقاتها', fr: 'Formules de duplication et de l’arc moitié', weight: 1.25 },
              { badge: 'خاصية', ar: 'تحويل جداء إلى مجموع ومجموع إلى جداء', fr: 'Transformations produit ↔ somme', weight: 1.25 },
              { badge: 'خاصية', ar: r`تعبير $\cos x$, $\sin x$, $\tan x$ بدلالة $t=\tan\frac{x}{2}$`, fr: r`Expression en fonction de $t=\tan(x/2)$`, weight: 1.25 },
              { badge: 'طريقة', ar: r`تحويل $a\cos x+b\sin x$ وحل المعادلة $a\cos x+b\sin x=c$`, fr: 'Équations $a\\cos x + b\\sin x = c$', weight: 1.5 },
              { badge: 'تطبيق', ar: 'حل المتراجحات المثلثية في مجالات معطاة باستخدام الدائرة المثلثية', fr: 'Inéquations trigonométriques sur un intervalle', weight: 1.25 },
              { badge: 'تطبيق', ar: 'تمارين تطبيقية وتوليفية في الحساب المثلثي ع.ر', fr: 'Exercices de synthèse en trigonométrie (1BAC SM)', weight: 1.25 },
            ],
          },
        ],
      },
      {
        id: 'L7',
        ar: 'المتتاليات العددية',
        fr: 'Suites Numériques',
        h: 12,
        w: '14 – 16',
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
              { badge: 'نشاط بنائي', ar: 'نمذجة وضعيات عددية وهندسية بمتتاليات ترجعية', fr: 'Activité : modélisation par suites récurrentes', weight: 1 },
              { badge: 'تعريف', ar: 'طرق تعريف متتالية (صيغة صريحة، ترجعية) والرتابة', fr: 'Définition d’une suite et monotonie', weight: 1.25 },
              { badge: 'طريقة', ar: 'المحدودية وإثبات الرتابة والمحدودية بالاستدلال بالترجع', fr: 'Suites bornées et démonstration par récurrence', weight: 1.5 },
            ],
          },
          {
            ar: 'II. المتتاليات الحسابية والهندسية',
            fr: 'II. Suites arithmétiques et géométriques',
            items: [
              { badge: 'تعريف', ar: 'المتتالية الحسابية: الحد العام، خاصية الوسط ومجموع حدود متتابعة', fr: 'Suite arithmétique : terme général et somme', weight: 1.5 },
              { badge: 'تعريف', ar: 'المتتالية الهندسية: الحد العام، خاصية الوسط ومجموع حدود متتابعة', fr: 'Suite géométrique : terme général et somme', weight: 1.5 },
              { badge: 'طريقة', ar: 'دراسة المتتاليات التآلفية $u_{n+1}=au_n+b$ باستعمال متتالية مساعدة', fr: 'Suites arithmético-géométriques $u_{n+1}=au_n+b$', weight: 1.5 },
              { badge: 'طريقة', ar: r`دراسة المتتاليات المتجانسة $u_{n+1}=\frac{au_n+b}{cu_n+d}$ باستعمال متتالية مساعدة`, fr: 'Suites homographiques via suite auxiliaire', weight: 1.5 },
              { badge: 'تطبيق', ar: 'تمارين معمقة في المتتاليات (حسابية، هندسية، ترجعية)', fr: 'Exercices approfondis sur les suites numériques', weight: 1.25 },
              { badge: 'TICE', ar: 'تمثيل حدود متتالية وتخمين رتابتها عبر المجدول / GeoGebra', fr: 'Exploration numérique avec tableur / GeoGebra', weight: 1 },
            ],
          },
        ],
      },
    ],
    weeks: [
      [['L1', 7]], [['DM1g', 0], ['L1', 5], ['L2', 2]], [['DM1c', 1], ['L2', 6]], [['L2', 5], ['DS1', 2]], [['DS1c', 2], ['L2', 3], ['L3', 2]],
      [['DM2g', 0], ['L3', 7]], [['DM2c', 1], ['L3', 6]], [['L3', 1], ['L4', 4], ['DS2', 2]], [['DS2c', 2], ['L4', 4], ['L5', 1]], [['DM3g', 0], ['L5', 7]],
      [['DM3c', 1], ['L5', 6]], [['L5', 2], ['L6', 3], ['DS3', 2]], [['DS3c', 2], ['DM4g', 0], ['L6', 5]], [['DM4c', 1], ['L6', 2], ['L7', 4]], [['L7', 7]],
      [['L7', 1], ['RV', 2], ['DS4', 2]], [['DS4c', 2]],
    ],
    evals: [
      { id: 'DM1', type: 'DM', n: 1, g: 'DM1g', c: 'DM1c', after: 'L1', ch: 'مبادئ في المنطق', chFR: 'Logique' },
      { id: 'DS1', type: 'DS', n: 1, g: 'DS1', c: 'DS1c', after: 'L2', ch: 'مبادئ في المنطق + المجموعات والتطبيقات', chFR: 'Logique & Ensembles & applications', comp: [['مبادئ في المنطق', 50], ['المجموعات والتطبيقات', 50]] },
      { id: 'DM2', type: 'DM', n: 2, g: 'DM2g', c: 'DM2c', after: 'L2', ch: 'مبادئ في المنطق + المجموعات والتطبيقات', chFR: 'Logique & Ensembles & applications' },
      { id: 'DS2', type: 'DS', n: 2, g: 'DS2', c: 'DS2c', after: 'L4', ch: 'عموميات حول الدوال + المرجح', chFR: 'Généralités sur les fonctions & Barycentre', comp: [['عموميات حول الدوال', 80], ['المرجح', 20]] },
      { id: 'DM3', type: 'DM', n: 3, g: 'DM3g', c: 'DM3c', after: 'L4', ch: 'عموميات حول الدوال + المرجح', chFR: 'Généralités sur les fonctions & Barycentre' },
      { id: 'DS3', type: 'DS', n: 3, g: 'DS3', c: 'DS3c', after: 'L5', ch: 'المرجح + الجداء السلمي', chFR: 'Barycentre & Produit scalaire', comp: [['المرجح', 20], ['الجداء السلمي', 80]] },
      { id: 'DM4', type: 'DM', n: 4, g: 'DM4g', c: 'DM4c', after: 'L5', ch: 'الجداء السلمي', chFR: 'Produit scalaire' },
      { id: 'DS4', type: 'DS', n: 4, g: 'DS4', c: 'DS4c', after: 'L7', ch: 'الحساب المثلثي + المتتاليات العددية', chFR: 'Trigonométrie & Suites numériques', comp: [['الحساب المثلثي', 35], ['المتتاليات العددية', 65]] },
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
              { badge: 'نشاط بنائي', ar: 'مقاربة حدسية وبالكممات ($\\varepsilon, \\alpha$) لمفهوم النهاية عند نقطة وعند اللانهاية', fr: 'Activité : approche intuitive et formelle ($\\varepsilon, \\alpha$) des limites', weight: 1 },
              { badge: 'تعريف', ar: 'التعريف بالكممات للنهاية المنتهية واللامنتهية في نقطة وعند $\\pm\\infty$', fr: 'Définition formelle des limites finies et infinies', weight: 1.5 },
              { badge: 'تعريف', ar: 'النهاية على اليمين وعلى اليسار في نقطة وشرط وجود النهاية', fr: 'Limites à droite et à gauche en un point', weight: 1.25 },
              { badge: 'خاصية', ar: 'نهايات الدوال المرجعية والحدودية والجذرية والعمليات على النهايات', fr: 'Limites de référence et opérations sur les limites', weight: 1.5 },
              { badge: 'طريقة', ar: 'تقنيات إزالة الأشكال غير المحددة (التعميل، المرافق)', fr: 'Levée d’indétermination : factorisation et conjugué', weight: 1.5 },
              { badge: 'طريقة', ar: 'تقنية تغيير المتغير في حساب النهايات', fr: 'Changement de variable dans le calcul des limites', weight: 1.25 },
              { badge: 'مبرهنة', ar: 'النهاية والترتيب: مبرهنات المقارنة والتأطير (الدركيان)', fr: 'Limites et ordre : comparaison et encadrement', weight: 1.5 },
              { badge: 'خاصية', ar: r`النهايات المثلثية الاعتيادية ($\frac{\sin x}{x}$, $\frac{\tan x}{x}$, $\frac{1-\cos x}{x^2}$ عند $0$)`, fr: 'Limites trigonométriques usuelles en $0$', weight: 1.5 },
              { badge: 'تطبيق', ar: 'حساب نهايات مثلثية ولاجذرية باستعمال التأطير وتغيير المتغير (1)', fr: 'Exercices approfondis : limites trigonométriques et irrationnelles (1)', weight: 1.25 },
              { badge: 'تطبيق', ar: 'نهايات متقدمة وتمارين توليفية ع.ر (2)', fr: 'Problèmes avancés sur les limites (2)', weight: 1 },
              { badge: 'TICE', ar: 'استكشاف السلوك التقاربي والتحقق من النهايات عبر GeoGebra', fr: 'Vérification et exploration graphique avec GeoGebra', weight: 0.75 },
            ],
          },
        ],
      },
      {
        id: 'L2',
        ar: 'الدوران في المستوى',
        fr: 'La Rotation dans le Plan',
        h: 8,
        w: '3 – 4',
        capacities: [
          'التعرف على الدوران ومركب دورانات واستعماله في الإثبات الهندسي وإنشاء أشكال',
        ],
        capacitiesFR: ['Maîtriser la rotation, sa composée et ses applications géométriques'],
        sections: [
          {
            ar: 'I. الدوران وخاصياته المميزة',
            fr: 'I. Rotation et propriétés caractéristiques',
            items: [
              { badge: 'نشاط بنائي', ar: 'نشاط هندسي لتحديد الدوران عبر تقايس مثلثين والزاوية الموجهة', fr: 'Activité : découverte géométrique de la rotation et angle orienté', weight: 1 },
              { badge: 'تعريف', ar: 'الدوران ذو المركز والزاوية الموجهة والتقابل العكسي', fr: 'Définition de la rotation et rotation réciproque', weight: 1.25 },
              { badge: 'مبرهنة', ar: 'الخاصية المميزة للدوران: الحفاظ على المسافات وقياس الزوايا الموجهة', fr: 'Propriété caractéristique : distances et angles orientés', weight: 1.5 },
              { badge: 'خاصية', ar: 'الحفاظ على الاستقامية، التوازي، التعامد، المرجح والتماس', fr: 'Conservation du barycentre, alignement et contact', weight: 1.25 },
              { badge: 'خاصية', ar: 'صور الأشكال الاعتيادية ومركب دورانين (الحالات الخاصة)', fr: 'Images des figures usuelles et composée de deux rotations', weight: 1.5 },
              { badge: 'تطبيق', ar: 'استعمال الدوران ومركبه في حل مسائل هندسية (تقايس، تعامد، إنشاءات)', fr: 'Applications géométriques et exercices approfondis', weight: 1.5 },
            ],
          },
        ],
      },
      {
        id: 'L3',
        ar: 'الاشتقاق ودراسة الدوال وتمثيلها',
        fr: 'Dérivation et Étude des Fonctions',
        h: 22,
        w: '4 – 8',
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
              { badge: 'نشاط بنائي', ar: 'مقاربة العدد المشتق والتقريب التآلفي انطلاقا من منحنى وميل القاطع', fr: 'Activité : nombre dérivé et approximation affine', weight: 1 },
              { badge: 'تعريف', ar: 'الاشتقاق في نقطة، معادلة المماس والتقريب التآلفي', fr: 'Dérivabilité en un point, tangente et approximation affine', weight: 1.25 },
              { badge: 'تعريف', ar: 'الاشتقاق على اليمين واليسار — أنصاف المماس والنقط المزواة', fr: 'Dérivabilité à droite/gauche et demi-tangentes', weight: 1.5 },
              { badge: 'خاصية', ar: 'الدالة المشتقة ومشتقات الدوال الاعتيادية', fr: 'Fonction dérivée et tableau des dérivées usuelles', weight: 1.25 },
              { badge: 'خاصية', ar: 'العمليات على الدوال المشتقة ($u+v$, $ku$, $u\\cdot v$, $u/v$)', fr: 'Opérations sur les dérivées ($u+v$, $uv$, $u/v$)', weight: 1.5 },
              { badge: 'خاصية', ar: 'مشتقة مركب دالتين $g(ax+b)$ و $u^n$ و $\\sqrt{u}$', fr: 'Dérivées de $g(ax+b)$, $u^n$ et $\\sqrt{u}$', weight: 1.5 },
            ],
          },
          {
            ar: 'II. تطبيقات الاشتقاق والفروع اللانهائية',
            fr: 'II. Applications, branches infinies et courbes',
            items: [
              { badge: 'مبرهنة', ar: 'إشارة المشتقة الأولى، الرتابة والمطاريف المحلية والمطلقة', fr: 'Signe de $f\'$, monotonie et extremums', weight: 1.5 },
              { badge: 'خاصية', ar: 'المشتقة الثانية، التقعر والتحدب ونقط الانعطاف', fr: 'Dérivée seconde, concavité et points d’inflexion', weight: 1.5 },
              { badge: 'طريقة', ar: 'المقاربات الأفقية والعمودية والمائلة والوضع النسبي', fr: 'Asymptotes horizontales, verticales et obliques', weight: 1.5 },
              { badge: 'طريقة', ar: 'الاتجاهات المقاربة والفروع الشلجمية', fr: 'Branches paraboliques et directions asymptotiques', weight: 1.25 },
              { badge: 'خاصية', ar: 'عناصر التماثل لمنحنى: محور التماثل ومركز التماثل', fr: 'Axe et centre de symétrie d’une courbe', weight: 1.25 },
              { badge: 'تطبيق', ar: 'دراسة شاملة لدوال حدودية ومتخاطة وجذرية', fr: 'Étude complète de fonctions polynômes et rationnelles', weight: 1.5 },
              { badge: 'تطبيق', ar: 'دراسة شاملة لدوال لاجذرية (تتضمن $\\sqrt{u}$)', fr: 'Étude complète de fonctions irrationnelles', weight: 1.5 },
              { badge: 'تطبيق', ar: 'دراسة شاملة لدوال مثلثية (تقليص المجال بالدورية والتماثل)', fr: 'Étude complète de fonctions trigonométriques', weight: 1.5 },
              { badge: 'تطبيق', ar: 'الحل المبياني والبارامتري ومعادلات التماس المزدوج', fr: 'Résolutions graphiques, paramètres et tangentes', weight: 1.25 },
              { badge: 'تطبيق', ar: 'مسائل الاستمثال والربط بالمعادلات التفاضلية الأولية ($y\'\'+\\omega^2 y=0$)', fr: 'Optimisation et équation différentielle $y\'\'+\\omega^2 y=0$', weight: 1.25 },
              { badge: 'TICE', ar: 'التحقق من المنحنيات والفروع اللانهائية والانعطاف عبر GeoGebra', fr: 'Vérification graphique des courbes avec GeoGebra', weight: 1 },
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
              { badge: 'نشاط بنائي', ar: 'استكشاف قابلية القسمة وباقي القسمة الإقليدية في $\\mathbb{Z}$', fr: 'Activité : divisibilité et reste de division euclidienne dans $\\mathbb{Z}$', weight: 1 },
              { badge: 'تعريف', ar: r`قابلية القسمة في $\mathbb{Z}$ والقسمة الإقليدية في $\mathbb{Z}$`, fr: 'Divisibilité et division euclidienne dans $\\mathbb{Z}$', weight: 1.25 },
              { badge: 'تعريف', ar: 'الأعداد الأولية والتفكيك إلى جداء عوامل أولية في $\\mathbb{N}$', fr: 'Nombres premiers et décomposition en facteurs premiers', weight: 1.25 },
              { badge: 'خاصية', ar: 'القاسم المشترك الأكبر PGCD وخوارزمية إقليدس في $\\mathbb{Z}$', fr: 'PGCD et algorithme d’Euclide dans $\\mathbb{Z}$', weight: 1.5 },
              { badge: 'خاصية', ar: 'المضاعف المشترك الأصغر PPCM وخواص PGCD و PPCM', fr: 'PPCM et propriétés conjointes PGCD/PPCM', weight: 1.25 },
              { badge: 'تعريف', ar: r`الموافقة بترديد $n$ ($a\equiv b\,[n]$) وخواصها الحسابية`, fr: 'Congruence modulo $n$ et propriétés opératoires', weight: 1.5 },
              { badge: 'خاصية', ar: r`أقسام التكافؤ في $\mathbb{Z}/n\mathbb{Z}$ وعمليات الجمع والضرب`, fr: r`Classes d'équivalence dans $\mathbb{Z}/n\mathbb{Z}$`, weight: 1.5 },
              { badge: 'طريقة', ar: r`حل المعادلات والنظمات في $\mathbb{Z}/n\mathbb{Z}$ وتحديد بواقي القوى`, fr: r`Équations modulaires et restes de puissances dans $\mathbb{Z}/n\mathbb{Z}$`, weight: 1.5 },
              { badge: 'تطبيق', ar: 'تمارين تطبيقية وتوليفية في الحسابيات ع.ر', fr: 'Problèmes d’arithmétique (1BAC SM)', weight: 1.25 },
            ],
          },
        ],
      },
      {
        id: 'L5',
        ar: 'التعداد',
        fr: 'Dénombrement',
        h: 10,
        w: '10 – 11',
        capacities: [
          'تحديد رئيسي مجموعة منتهية وتطبيق المبدأ الأساسي للتعداد والترتيبات والتبديلات والتأليفات وصيغة الحدانية',
        ],
        capacitiesFR: ['Calculer cardinaux, arrangements, permutations, combinaisons et formule du binôme'],
        sections: [
          {
            ar: 'I. المجموعات المنتهية وصيغ التعداد',
            fr: 'I. Ensembles finis et formules de dénombrement',
            items: [
              { badge: 'نشاط بنائي', ar: 'وضعيات عد ملموسة ومبدأ الضم والاختزال لرئيسي اتحاد مجموعتين', fr: 'Activité : situations de comptage et formule du crible', weight: 1 },
              { badge: 'خاصية', ar: 'رئيسي مجموعة منتهية، الجداء الديكارتي، والمبدأ الأساسي للتعداد', fr: 'Cardinal d’un ensemble fini et principe multiplicatif', weight: 1.25 },
              { badge: 'تعريف', ar: 'عدد التطبيقات من مجموعة نحو أخرى والترتيبات بتكرار $n^p$', fr: 'Nombre d’applications et arrangements avec répétition ($n^p$)', weight: 1.25 },
              { badge: 'تعريف', ar: 'التطبيقات التباينية والترتيبات بدون تكرار $A_n^p$ والتبديلات $n!$', fr: 'Injections, arrangements sans répétition ($A_n^p$) et permutations ($n!$)', weight: 1.25 },
              { badge: 'تعريف', ar: r`التأليفات $C_n^p=\frac{A_n^p}{p!}$ وعدد أجزاء مجموعة`, fr: r`Combinaisons $C_n^p$ et cardinal de $\mathcal{P}(E)$`, weight: 1.25 },
              { badge: 'خاصية', ar: 'علاقة باسكال ومثلث باسكال وخواص $C_n^p$', fr: 'Relation de Pascal et triangle de Pascal', weight: 1.25 },
              { badge: 'مبرهنة', ar: 'صيغة الحدانية لنيوتن وتطبيقاتها في الحساب والمجاميع', fr: 'Formule du binôme de Newton et sommes binomiales', weight: 1.5 },
              { badge: 'تطبيق', ar: 'مسائل السحب والتوزيع وتطبيقات التعداد ع.ر', fr: 'Modélisation des tirages et exercices approfondis (1BAC SM)', weight: 1.25 },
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
              { badge: 'نشاط بنائي', ar: 'استكشاف الاستوائية والتمثيل في الفضاء انطلاقا من مجسم اعتيادي', fr: 'Activité : coplanarité et repérage dans un solide usuel', weight: 1 },
              { badge: 'تعريف', ar: 'الحساب المتجهي في الفضاء، استقامية متجهتين واستوائية ثلاث متجهات', fr: 'Vecteurs dans l’espace, colinéarité et coplanarité', weight: 1.25 },
              { badge: 'خاصية', ar: 'الأساس والمعلم في الفضاء، الإحداثيات، ومحددة ثلاث متجهات', fr: 'Base, repère, coordonnées et déterminant spatial', weight: 1.5 },
              { badge: 'تعريف', ar: 'التمثيل البارامتري لمستقيم والتمثيل البارامتري لمستوى', fr: 'Représentations paramétriques de droite et de plan', weight: 1.25 },
              { badge: 'خاصية', ar: 'المعادلة الديكارتية لمستوى والأوضاع النسبية لمستقيمين ومستويين', fr: 'Équation cartésienne de plan et intersections', weight: 1.5 },
              { badge: 'تطبيق', ar: 'تطبيقات تحليلية حول تقاطع المستقيمات والمستويات في الفضاء', fr: 'Exercices analytiques sur les intersections dans l’espace', weight: 1.25 },
            ],
          },
          {
            ar: 'II. الجداء السلمي في الفضاء',
            fr: 'II. Produit scalaire dans l’espace',
            items: [
              { badge: 'تعريف', ar: 'الجداء السلمي في الفضاء، الصيغة التحليلية، المنظم والمسافة', fr: 'Produit scalaire, expression analytique, norme et distance', weight: 1.5 },
              { badge: 'خاصية', ar: 'المتجهة المنظمية لمستوى وتعامد مستويين ومستقيم ومستوى', fr: 'Vecteur normal à un plan et orthogonalité', weight: 1.25 },
              { badge: 'خاصية', ar: 'مسافة نقطة عن مستوى $d(A,(P))$ وتطبيقاتها الهندسية', fr: 'Distance d’un point à un plan et applications', weight: 1.5 },
              { badge: 'تعريف', ar: 'تقديم الفلكة ومعادلتها الديكارتية (بمركز وشعاع وبقطر)', fr: 'Sphère : équation cartésienne (centre-rayon, diamètre)', weight: 1.25 },
              { badge: 'طريقة', ar: 'تقاطع فلكة ومستوى وتقاطع فلكة ومستقيم (المستوى المماس)', fr: 'Intersections sphère-plan et sphère-droite', weight: 1.5 },
              { badge: 'تطبيق', ar: 'مسائل شاملة في الهندسة الفضائية التحليلية ع.ر', fr: 'Problèmes de synthèse : géométrie analytique dans l’espace', weight: 1.25 },
              { badge: 'TICE', ar: 'تصور تقاطع فلكة ومستوى ومستقيم عبر GeoGebra 3D', fr: 'Visualisation 3D (GeoGebra 3D)', weight: 1 },
            ],
          },
        ],
      },
    ],
    weeks: [
      [['L1', 7]], [['DM1g', 0], ['L1', 7]], [['DM1c', 1], ['L2', 6]], [['L2', 2], ['L3', 3], ['DS1', 2]], [['DS1c', 2], ['L3', 5]],
      [['DM2g', 0], ['L3', 7]], [['DM2c', 1], ['L3', 6]], [['L3', 1], ['L4', 4], ['DS2', 2]], [['DS2c', 2], ['L4', 5]], [['DM3g', 0], ['L4', 3], ['L5', 4]],
      [['DM3c', 1], ['L5', 6]], [['L6', 5], ['DS3', 2]], [['DS3c', 2], ['L6', 5]], [['DM4g', 0], ['L6', 7]], [['DM4c', 1], ['RV', 2], ['DS4', 2]],
      [['DS4c', 2]],
    ],
    evals: [
      { id: 'DM1', type: 'DM', n: 1, g: 'DM1g', c: 'DM1c', after: 'L1', ch: 'النهايات', chFR: 'Limites' },
      { id: 'DS1', type: 'DS', n: 1, g: 'DS1', c: 'DS1c', after: 'L2', ch: 'النهايات + الدوران', chFR: 'Limites & Rotation', comp: [['النهايات', 65], ['الدوران', 35]] },
      { id: 'DM2', type: 'DM', n: 2, g: 'DM2g', c: 'DM2c', after: 'L3', ch: 'النهايات + الدوران + الاشتقاق ودراسة الدوال', chFR: 'Limites & Rotation & Dérivation & étude de fonctions' },
      { id: 'DS2', type: 'DS', n: 2, g: 'DS2', c: 'DS2c', after: 'L4', ch: 'الاشتقاق ودراسة الدوال + الحسابيات في ℤ', chFR: 'Dérivation & étude de fonctions & Arithmétique dans ℤ', comp: [['الاشتقاق ودراسة الدوال', 85], ['الحسابيات في ℤ', 15]] },
      { id: 'DM3', type: 'DM', n: 3, g: 'DM3g', c: 'DM3c', after: 'L4', ch: 'الاشتقاق ودراسة الدوال + الحسابيات في ℤ', chFR: 'Dérivation & étude de fonctions & Arithmétique dans ℤ' },
      { id: 'DS3', type: 'DS', n: 3, g: 'DS3', c: 'DS3c', after: 'L6', ch: 'الحسابيات في ℤ + التعداد + الهندسة الفضائية', chFR: 'Arithmétique dans ℤ & Dénombrement & Géométrie dans l\'espace', comp: [['الحسابيات في ℤ', 35], ['التعداد', 45], ['الهندسة الفضائية', 20]] },
      { id: 'DM4', type: 'DM', n: 4, g: 'DM4g', c: 'DM4c', after: 'L6', ch: 'التعداد + الهندسة الفضائية', chFR: 'Dénombrement & Géométrie dans l\'espace' },
      { id: 'DS4', type: 'DS', n: 4, g: 'DS4', c: 'DS4c', after: 'L6', ch: 'الهندسة الفضائية', chFR: 'Géométrie dans l\'espace', comp: [['الهندسة الفضائية', 100]] },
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
              { badge: 'تذكير', ar: 'مجموعة تعريف دالة، الزوجية والفردية والتأويل المبياني', fr: 'Domaine, parité et symétries', weight: 1.25 },
              { badge: 'نشاط بنائي', ar: 'نشاط تمهيدي: مقاربة مبيانية للدوال المحدودة والمطاريف انطلاقا من منحنى', fr: 'Activité : approche graphique des fonctions bornées et extremums', weight: 0.75 },
              { badge: 'تعريف', ar: 'الدالة المكبورة، المصغورة والمحدودة — المطاريف المطلقة والنسبية', fr: 'Fonctions majorées, minorées, bornées et extremums', weight: 1.25 },
              { badge: 'تعريف', ar: 'رتابة دالة ومعدل التغير على مجال', fr: 'Monotonie et taux de variation sur un intervalle', weight: 1.25 },
              { badge: 'طريقة', ar: 'مقارنة دالتين جبريا ومبيانيا والوضع النسبي لمنحنيين', fr: 'Comparaison algébrique/graphique de deux fonctions', weight: 1.25 },
              { badge: 'تعريف', ar: 'الدالة الدورية — دور دالة والتمثيل على مجال من سعة $T$', fr: "Fonction périodique — période d'une fonction", weight: 1 },
            ],
          },
          {
            ar: 'II. الدوال المرجعية ومركب دالتين',
            fr: 'II. Fonctions de référence et composée',
            items: [
              { badge: 'خاصية', ar: r`دراسة وتمثيل الدالتين $ax^2+bx+c$ و $\frac{ax+b}{cx+d}$ (تذكير وتعميق)`, fr: 'Fonctions trinôme et homographique : rappels et approfondissement', weight: 1.25 },
              { badge: 'خاصية', ar: r`دراسة وتمثيل الدالتين $x\mapsto\sqrt{x+a}$ و $x\mapsto ax^3$`, fr: r`Étude et courbe de $x\mapsto\sqrt{x+a}$ et $x\mapsto ax^3$`, weight: 1.5 },
              { badge: 'تعريف', ar: r`مركب دالتين $g\circ f$ ومجموعة تعريفه`, fr: r`Composée $g\circ f$ et domaine de définition`, weight: 1.25 },
              { badge: 'خاصية', ar: r`رتابة مركب دالتين $g\circ f$ حسب رتابة $f$ و $g$`, fr: r`Sens de variation de la composée $g\circ f$`, weight: 1.25 },
              { badge: 'تطبيق', ar: 'التمثيل المبياني لدوال مرتبطة بدالة مرجعية (إزاحة وانعكاس)', fr: 'Courbes déduites par translation/symétrie', weight: 1.25 },
              { badge: 'TICE', ar: 'استعمال GeoGebra للحل المبياني للمعادلات والمتراجحات $f(x)=k$ و $f(x)=g(x)$', fr: 'Résolution graphique avec GeoGebra', weight: 1.25 },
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
              { badge: 'تذكير', ar: 'تعريف الجداء السلمي وخاصياته والتعامد', fr: 'Produit scalaire, propriétés et orthogonalité', weight: 1 },
              { badge: 'نشاط بنائي', ar: 'نشاط استكشافي: تعميم فيتاغورس في مثلث (مدخل إلى مبرهنة الكاشي)', fr: 'Activité : généralisation de Pythagore (Al-Kashi)', weight: 0.75 },
              { badge: 'خاصية', ar: 'مبرهنة الكاشي، مبرهنة المتوسط وقانون الجيوب في مثلث', fr: 'Théorème d’Al-Kashi, médiane et loi des sinus', weight: 1.5 },
            ],
          },
          {
            ar: 'II. تحليلية الجداء السلمي والدائرة',
            fr: 'II. Étude analytique et cercle',
            items: [
              { badge: 'خاصية', ar: 'الصيغة التحليلية للجداء السلمي والمعايير والمسافة في معلم متعامد ممنظم', fr: 'Expression analytique du produit scalaire, norme et distance', weight: 1.25 },
              { badge: 'خاصية', ar: 'حساب $\\cos(\\vec{u},\\vec{v})$ و$\\sin(\\vec{u},\\vec{v})$ باستعمال $\\det(\\vec{u},\\vec{v})$ ومساحة مثلث', fr: 'Calcul de cos, sin d’un angle orienté et aire d’un triangle', weight: 1.25 },
              { badge: 'تعريف', ar: 'المتجهة المنظمية لمستقيم ومعادلة مستقيم بمتجهة منظمية ونقطة', fr: 'Vecteur normal et équation cartésienne d’une droite', weight: 1.25 },
              { badge: 'خاصية', ar: 'حساب مسافة نقطة عن مستقيم وتعامد مستقيمين', fr: 'Distance point-droite et orthogonalité de droites', weight: 1.25 },
              { badge: 'تعريف', ar: 'معادلة ديكارتية لدائرة (بمركز وشعاع أو بقطر) وتمثيلها البارامتري', fr: 'Équations cartésienne et paramétrique du cercle', weight: 1.5 },
              { badge: 'طريقة', ar: r`دراسة طبيعة المجموعة $x^2+y^2+ax+by+c=0$ بالكتابة القانونية`, fr: 'Identification d’un cercle par forme canonique', weight: 1.25 },
              { badge: 'طريقة', ar: 'الوضع النسبي لمستقيم ودائرة (المسافة بين المركز والمستقيم)', fr: 'Positions relatives droite-cercle', weight: 1.5 },
              { badge: 'تطبيق', ar: 'معادلة المماس لدائرة والحل المبياني لمتراجحات تحددها دائرة', fr: 'Tangente au cercle et régions du plan', weight: 1.5 },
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
            ar: 'I. عموميات والرتابة والمحدودية',
            fr: 'I. Généralités, monotonie et bornes',
            items: [
              { badge: 'نشاط بنائي', ar: 'أنشطة تمهيدية للنمذجة بمتتالية صريحة ومتتالية ترجعية', fr: 'Activité : modélisation par suite explicite et récurrente', weight: 0.75 },
              { badge: 'تعريف', ar: 'طرق تعريف متتالية عددية (الحد العام، العلاقة الترجعية)', fr: 'Modes de génération d’une suite numérique', weight: 1 },
              { badge: 'تعريف', ar: 'المتتالية المكبورة والمصغورة والمحدودة، ورتابة متتالية', fr: 'Suites majorées, minorées, bornées et monotonie', weight: 1.25 },
              { badge: 'طريقة', ar: 'توظيف الاستدلال بالترجع في إثبات المحدودية والرتابة', fr: 'Utilisation de la récurrence pour bornes et monotonie', weight: 1.25 },
            ],
          },
          {
            ar: 'II. المتتاليات الحسابية والهندسية',
            fr: 'II. Suites arithmétiques et géométriques',
            items: [
              { badge: 'تعريف', ar: 'المتتالية الحسابية: الحد العام، خاصية الوسط ومجموع حدود متتابعة', fr: 'Suite arithmétique : terme général et somme de termes', weight: 1.5 },
              { badge: 'تعريف', ar: 'المتتالية الهندسية: الحد العام، خاصية الوسط ومجموع حدود متتابعة', fr: 'Suite géométrique : terme général et somme de termes', weight: 1.5 },
              { badge: 'تطبيق', ar: r`دراسة متتاليات من نوع $u_{n+1}=au_n+b$ باستعمال متتالية مساعدة`, fr: r`Suites $u_{n+1}=au_n+b$ via suite auxiliaire`, weight: 1.5 },
              { badge: 'TICE', ar: 'تمثيل حدود متتالية عددية واستكشاف سلوكها بالمجدول / GeoGebra', fr: 'Exploration numérique des suites (tableur/GeoGebra)', weight: 1.25 },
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
            ar: 'I. صيغ التحويل المثلثية',
            fr: 'I. Formules de transformation trigonométriques',
            items: [
              { badge: 'نشاط بنائي', ar: r`استنتاج $\cos(a-b)$ انطلاقا من الجداء السلمي على الدائرة المثلثية`, fr: r`Activité : démonstration de $\cos(a-b)$ par produit scalaire`, weight: 0.75 },
              { badge: 'خاصية', ar: 'صيغ الجمع $\\cos(a\\pm b)$ و$\\sin(a\\pm b)$ و$\\tan(a\\pm b)$', fr: 'Formules d’addition pour cos, sin et tan', weight: 1.25 },
              { badge: 'خاصية', ar: 'صيغ ضعف الزاوية ونصف الزاوية وتطبيقات في الحساب المثلثي', fr: 'Formules de duplication et de l’arc moitié', weight: 1 },
              { badge: 'خاصية', ar: 'تحويل مجموع إلى جداء وجداء إلى مجموع', fr: 'Transformations somme ↔ produit', weight: 1.25 },
            ],
          },
          {
            ar: 'II. المعادلات والمتراجحات المثلثية',
            fr: 'II. Équations et inéquations trigonométriques',
            items: [
              { badge: 'طريقة', ar: r`تحويل التعبير $a\cos x+b\sin x$ باستعمال $\sqrt{a^2+b^2}$`, fr: r`Transformation de $a\cos x+b\sin x$`, weight: 1.25 },
              { badge: 'تطبيق', ar: 'حل المعادلات المثلثية في $\\mathbb{R}$ وفي مجال معلوم', fr: 'Résolution d’équations trigonométriques sur $\\mathbb{R}$ et sur un intervalle', weight: 1.25 },
              { badge: 'تطبيق', ar: 'حل المتراجحات المثلثية باستعمال الدائرة المثلثية', fr: 'Résolution d’inéquations à l’aide du cercle trigonométrique', weight: 1.25 },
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
              { badge: 'نشاط بنائي', ar: 'نشاط عددي ومبياني حول سلوك دالة بجوار نقطة أو عند اللانهاية', fr: 'Activité : comportement d’une fonction près d’un point/infini', weight: 0.75 },
              { badge: 'تعريف', ar: 'النهاية المنتهية واللامنتهية في نقطة $x_0$ والنهاية على اليمين واليسار', fr: 'Limites finies/infinies en $x_0$, à droite et à gauche', weight: 1.25 },
              { badge: 'تعريف', ar: 'النهاية المنتهية واللامنتهية عند $+\\infty$ و $-\\infty$', fr: 'Limites finies et infinies en $+\\infty$ et $-\\infty$', weight: 1 },
              { badge: 'خاصية', ar: 'النهايات الاعتيادية للدوال المرجعية والعمليات الجبرية على النهايات', fr: 'Limites usuelles et opérations algébriques sur les limites', weight: 1.25 },
            ],
          },
          {
            ar: 'II. تقنيات حساب النهايات والمقارنة',
            fr: 'II. Techniques de calcul et comparaison',
            items: [
              { badge: 'خاصية', ar: 'نهايات الدوال الحدودية والجذرية عند $\\pm\\infty$', fr: 'Limites des fonctions polynômes et rationnelles à l’infini', weight: 1 },
              { badge: 'طريقة', ar: 'إزالة الأشكال غير المحددة بالتعميل والاختزال', fr: 'Levée d’indétermination par factorisation', weight: 1.25 },
              { badge: 'طريقة', ar: 'إزالة الأشكال غير المحددة بالضرب في المرافق', fr: 'Levée d’indétermination par expression conjuguée', weight: 1.25 },
              { badge: 'خاصية', ar: r`النهايات المثلثية الأساسية ($\frac{\sin x}{x}$, $\frac{\tan x}{x}$, $\frac{1-\cos x}{x^2}$ عند $0$)`, fr: 'Limites trigonométriques usuelles en 0', weight: 1.25 },
              { badge: 'خاصية', ar: 'مصاديق النهاية والترتيب (المقارنة والتأطير)', fr: 'Théorèmes de comparaison et d’encadrement', weight: 1 },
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
              { badge: 'نشاط بنائي', ar: 'نشاط هندسي استكشافي للتعرف على الدوران وتحديد عناصره المميزة', fr: 'Activité : découverte géométrique de la rotation', weight: 0.75 },
              { badge: 'تعريف', ar: 'الدوران ذو المركز والزاوية الموجهة وتحديد صورة نقطة', fr: 'Définition de la rotation et image d’un point', weight: 1 },
              { badge: 'خاصية', ar: 'الخاصية المميزة للدوران والتقابل العكسي', fr: 'Propriété caractéristique de la rotation et réciproque', weight: 1 },
              { badge: 'خاصية', ar: 'الحفاظ على المسافة، قياس الزوايا الموجهة، الاستقامية والمرجح', fr: 'Conservation des distances, angles orientés et barycentre', weight: 1 },
              { badge: 'خاصية', ar: 'صور الأشكال الاعتيادية بدوران (قطعة، مستقيم، دائرة)', fr: 'Images des figures usuelles par une rotation', weight: 1 },
              { badge: 'تطبيق', ar: 'توظيف الدوران في حل مسائل هندسية (تقايس، تعامد، نقط متداورة)', fr: 'Applications géométriques et exercices de synthèse', weight: 1.25 },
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
              { badge: 'نشاط بنائي', ar: 'نشاط مقاربة لمعدل التغير وميل القاطع نحو ميل المماس (السرعة اللحظية)', fr: 'Activité : taux de variation, sécante et tangente', weight: 0.75 },
              { badge: 'تعريف', ar: 'قابلية الاشتقاق في نقطة والعدد المشتق $f\'(x_0)$', fr: 'Dérivabilité en un point et nombre dérivé $f\'(x_0)$', weight: 1.25 },
              { badge: 'خاصية', ar: 'التأويل الهندسي: معادلة المماس والتقريب التآلفي لدالة', fr: 'Équation de la tangente et approximation affine', weight: 1.25 },
              { badge: 'تعريف', ar: 'الاشتقاق على اليمين وعلى اليسار — أنصاف المماس والنقط المزواة', fr: 'Dérivabilité à droite/gauche et demi-tangentes', weight: 1.5 },
              { badge: 'خاصية', ar: 'الدالة المشتقة ومشتقات الدوال الاعتيادية', fr: 'Fonction dérivée et tableau des dérivées usuelles', weight: 1.25 },
              { badge: 'خاصية', ar: 'العمليات على الدوال المشتقة ($u+v$, $\\lambda u$, $u\\cdot v$, $u/v$)', fr: 'Opérations sur les fonctions dérivées', weight: 1.5 },
              { badge: 'خاصية', ar: r`مشتقة الدوال من الشكل $f(ax+b)$ و $u^n$ و $\sqrt{u}$`, fr: r`Dérivées de $f(ax+b)$, $u^n$ et $\sqrt{u}$`, weight: 1.5 },
            ],
          },
          {
            ar: 'II. تطبيقات الاشتقاق',
            fr: 'II. Applications de la dérivation',
            items: [
              { badge: 'مبرهنة', ar: 'العلاقة بين إشارة المشتقة الأولى ورتابة دالة على مجال', fr: 'Signe de la dérivée et sens de variation', weight: 1.5 },
              { badge: 'خاصية', ar: 'المطاريف المحلية والمطلقة لدالة قابلة للاشتقاق', fr: 'Extremums locaux et globaux d’une fonction dérivable', weight: 1.25 },
              { badge: 'تعريف', ar: 'المشتقة الثانية والمشتقات المتتالية وتوظيفاتها الأولية', fr: 'Dérivée seconde et applications', weight: 1 },
              { badge: 'تطبيق', ar: 'مسائل الاستمثال (Optimisation) باستعمال المشتقة', fr: "Problèmes d'optimisation et modélisation", weight: 1.25 },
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
            ar: 'I. الفروع اللانهائية وعناصر التماثل',
            fr: 'I. Branches infinies et éléments de symétrie',
            items: [
              { badge: 'نشاط بنائي', ar: 'نشاط مبياني لاستكشاف السلوك المقارب لمنحنى عند اللانهاية وبجوار نقطة', fr: 'Activité : observation graphique du comportement asymptotique', weight: 0.75 },
              { badge: 'طريقة', ar: 'المقاربات الأفقية والعمودية وتأويل النهايات هندسيا', fr: 'Asymptotes horizontales et verticales', weight: 1 },
              { badge: 'طريقة', ar: 'المقارب المائل والوضع النسبي للمنحنى والمستقيم المقارب', fr: 'Asymptote oblique et position relative', weight: 1.25 },
              { badge: 'طريقة', ar: 'الاتجاهات المقاربة والفروع الشلجمية في اتجاه المحورين أو مستقيم $y=ax$', fr: 'Branches paraboliques et directions asymptotiques', weight: 1.25 },
              { badge: 'خاصية', ar: 'عناصر التماثل لمنحنى: محور التماثل ومركز التماثل', fr: 'Axe et centre de symétrie d’une courbe', weight: 1.25 },
              { badge: 'خاصية', ar: 'مقاربة التقعر ونقطة الانعطاف عبر إشارة $f\'\'$ (تمهيد للثانية باك)', fr: 'Approche de la concavité et point d’inflexion via $f\'\'$', weight: 1 },
            ],
          },
          {
            ar: 'II. دراسة دوال وتمثيلها المبياني',
            fr: 'II. Étude et représentation graphique',
            items: [
              { badge: 'تطبيق', ar: 'دراسة شاملة لدوال حدودية وتمثيلها المبياني', fr: 'Étude complète de fonctions polynômes', weight: 1.25 },
              { badge: 'تطبيق', ar: 'دراسة شاملة لدوال متخاطة وجذرية وتمثيلها المبياني', fr: 'Étude complète de fonctions homographiques et rationnelles', weight: 1.5 },
              { badge: 'تطبيق', ar: 'دراسة دوال لاجذرية ومثلثية بسيطة وتمثيلها المبياني', fr: 'Étude de fonctions irrationnelles et trigonométriques simples', weight: 1.5 },
              { badge: 'TICE', ar: 'التحقق المبياني والحلول البارامترية باستعمال GeoGebra', fr: 'Vérification et exploration graphique avec GeoGebra', weight: 1.25 },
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
            ar: 'I. المتجهات في الفضاء',
            fr: 'I. Vecteurs dans l’espace',
            items: [
              { badge: 'نشاط بنائي', ar: 'نشاط استكشافي حول الإزاحة والمتجهات في مجسمات اعتيادية', fr: 'Activité : vecteurs et translations dans un solide usuel', weight: 0.75 },
              { badge: 'تعريف', ar: 'المتجهات في الفضاء، العمليات، واستقامية متجهتين واستقامية ثلاث نقط', fr: 'Vecteurs de l’espace, opérations et colinéarité', weight: 1.25 },
              { badge: 'تعريف', ar: 'المتجهات المستوائية وتعبير متجهة بدلالة متجهتين غير مستقيميتين', fr: 'Coplanarité de trois vecteurs', weight: 1.25 },
              { badge: 'خاصية', ar: 'الأساس والمعلم في الفضاء، الإحداثيات، والشرط التحليلي للاستوائية (المحددة)', fr: 'Base, repère, coordonnées et déterminant de coplanarité', weight: 1.5 },
            ],
          },
          {
            ar: 'II. التحليلية في الفضاء',
            fr: 'II. Géométrie analytique dans l’espace',
            items: [
              { badge: 'خاصية', ar: 'التمثيل البارامتري لمستقيم في الفضاء معرف بنقطة ومتجهة موجهة', fr: 'Représentation paramétrique d’une droite dans l’espace', weight: 1.25 },
              { badge: 'خاصية', ar: 'التمثيل البارامتري لمستوى معرف بنقطة ومتجهتين غير مستقيميتين', fr: 'Représentation paramétrique d’un plan', weight: 1.25 },
              { badge: 'خاصية', ar: 'المعادلة الديكارتية لمستوى في الفضاء', fr: 'Équation cartésienne d’un plan', weight: 1.5 },
              { badge: 'طريقة', ar: 'الأوضاع النسبية لمستقيمين في الفضاء تحليليا (التوازي، التقاطع، عدم الاستوائية)', fr: 'Positions relatives de deux droites dans l’espace', weight: 1.25 },
              { badge: 'طريقة', ar: 'الأوضاع النسبية لمستقيم ومستوى ولمستويين في الفضاء', fr: 'Intersections droite-plan et plan-plan', weight: 1.5 },
              { badge: 'TICE', ar: 'تصور الأوضاع النسبية والتقاطعات في الفضاء عبر GeoGebra 3D', fr: 'Visualisation 3D avec GeoGebra 3D', weight: 1.5 },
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
              { badge: 'نشاط بنائي', ar: 'نشاط استكشافي حول الأعداد الزوجية والفردية وقابلية القسمة في $\\mathbb{N}$', fr: 'Activité : découverte de la parité et de la divisibilité dans $\\mathbb{N}$', weight: 0.75 },
              { badge: 'تعريف', ar: r`المجموعة $\mathbb{N}$، الأعداد الزوجية والأعداد الفردية وخاصياتها`, fr: r`Ensemble $\mathbb{N}$, nombres pairs et impairs`, weight: 1 },
              { badge: 'خاصية', ar: 'مضاعفات وقواسم عدد صحيح طبيعي ومصاديق قابلية القسمة (على 2، 3، 4، 5، 9)', fr: 'Multiples, diviseurs et critères de divisibilité', weight: 1 },
              { badge: 'تعريف', ar: 'الأعداد الأولية وطريقة التعرف على عدد أولي (التقسيم المتتالي)', fr: 'Nombres premiers et test de primalité', weight: 1 },
              { badge: 'مبرهنة', ar: 'التفكيك إلى جداء عوامل أولية وتوظيفه لتحديد عدد القواسم', fr: 'Décomposition en facteurs premiers', weight: 1.25 },
              { badge: 'خاصية', ar: 'القاسم المشترك الأكبر PGCD والمضاعف المشترك الأصغر PPCM', fr: 'PGCD et PPCM de deux entiers naturels', weight: 1 },
              { badge: 'تطبيق', ar: 'تطبيقات حسابية: الاستدلال بالزوجية وفصل الحالات وتبسيط الكسور والجذور', fr: 'Applications arithmétiques et raisonnements sur la parité', weight: 1 },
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
              { badge: 'نشاط بنائي', ar: 'وضعية تمهيدية لتوظيف المتجهات والإزاحة في إنشاءات هندسية', fr: 'Activité : vecteurs et translations dans des configurations planes', weight: 0.75 },
              { badge: 'تذكير', ar: 'المتجهة، مجموع متجهتين وعلاقة شال، وتساوي متجهتين', fr: 'Vecteur, somme et relation de Chasles', weight: 1 },
              { badge: 'تعريف', ar: 'ضرب متجهة في عدد حقيقي وخاصياته الجبرية والهندسية', fr: 'Multiplication d’un vecteur par un réel et propriétés', weight: 1 },
              { badge: 'خاصية', ar: 'استقامية متجهتين، استقامية ثلاث نقط، وخاصية منتصف قطعة', fr: 'Colinéarité, alignement et milieu d’un segment', weight: 1.25 },
              { badge: 'تطبيق', ar: 'إنشاء نقط وإثبات التوازي والاستقامية باستعمال الحساب المتجهي', fr: 'Constructions et démonstrations vectorielles', weight: 1 },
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
              { badge: 'نشاط بنائي', ar: 'نشاط هندسي لاستكشاف الإسقاط على مستقيم بتواز مع مستقيم وتوظيف GeoGebra', fr: 'Activité : découverte géométrique de la projection sur une droite', weight: 0.75 },
              { badge: 'تعريف', ar: 'الإسقاط على مستقيم بتواز مع مستقيم، والإسقاط العمودي، والنقط الصامدة', fr: 'Projection parallèlement à une droite et projection orthogonale', weight: 1 },
              { badge: 'مبرهنة', ar: 'مبرهنة طاليس المباشرة والعكسية باستعمال الإسقاط', fr: 'Théorème de Thalès direct et réciproque', weight: 1.25 },
              { badge: 'خاصية', ar: 'الحفاظ على معامل استقامية متجهتين وإسقاط منتصف قطعة', fr: 'Conservation du coefficient de colinéarité et milieu', weight: 1 },
              { badge: 'تطبيق', ar: 'تطبيقات في الإنشاء الهندسي (تقسيم قطعة) وإثبات التوازي', fr: 'Applications aux constructions et démonstrations', weight: 1 },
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
            ar: 'I. المجموعات والعمليات في $\\mathbb{R}$',
            fr: 'I. Ensembles et calculs dans $\\mathbb{R}$',
            items: [
              { badge: 'نشاط بنائي', ar: r`نشاط للتمييز بين الأعداد الجذرية واللاجذرية (مقاربة $\sqrt{2}$ هندسيا وعددا)`, fr: r`Activité : nombres rationnels et irrationnels ($\sqrt{2}$)`, weight: 0.75 },
              { badge: 'تعريف', ar: r`المجموعات $\mathbb{N}\subset\mathbb{Z}\subset\mathbb{D}\subset\mathbb{Q}\subset\mathbb{R}$ والتمييز بينها`, fr: r`Ensembles $\mathbb{N}\subset\mathbb{Z}\subset\mathbb{D}\subset\mathbb{Q}\subset\mathbb{R}$`, weight: 1 },
              { badge: 'خاصية', ar: 'المتطابقات الهامة من الدرجة 2 و 3 والنشر والتعميل في $\\mathbb{R}$', fr: 'Identités remarquables de degrés 2 et 3 et factorisation', weight: 1.25 },
              { badge: 'طريقة', ar: 'القوى الصحيحة النسبية، الكتابة العلمية ورتبة القدر', fr: 'Puissances, écriture scientifique et ordre de grandeur', weight: 1 },
              { badge: 'تطبيق', ar: 'الحساب على الجذور المربعة وتبسيط التعابير الجبرية وإزالة الجذر من المقام', fr: 'Calculs sur les racines carrées et simplifications', weight: 1 },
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
              { badge: 'نشاط بنائي', ar: 'مقارنة أعداد وتمثيل متراجحات بسيطة على المستقيم المدرج', fr: 'Activité : comparaison et représentation sur la droite réelle', weight: 0.75 },
              { badge: 'خاصية', ar: 'المقارنة والترتيب والعمليات في $\\mathbb{R}$ (الجمع، الضرب، المقلوب، المربع والجذر)', fr: 'Ordre et opérations dans $\\mathbb{R}$', weight: 1.25 },
              { badge: 'تعريف', ar: 'المجالات في $\\mathbb{R}$ (المحدودة وغير المحدودة)، التقاطع والاتحاد', fr: 'Intervalles, intersection et réunion', weight: 1 },
              { badge: 'تعريف', ar: r`القيمة المطلقة، المسافة على المستقيم، وخاصياتها ($|x-a|\le r$)`, fr: 'Valeur absolue, distance sur la droite et propriétés', weight: 1 },
              { badge: 'طريقة', ar: r`حل معادلات ومتراجحات تتضمن $|x-a|=r$ و $|x-a|\le r$`, fr: 'Équations et inéquations avec valeur absolue', weight: 1 },
              { badge: 'طريقة', ar: 'التأطير والقيم المقربة (بتفريط وبإفراط) والتقريب العشري والدقة', fr: 'Encadrements, valeurs approchées et précision', weight: 1 },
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
              { badge: 'نشاط بنائي', ar: 'ربط استقامية متجهتين بإحداثياتهما في معلم (مدخل إلى المحددة)', fr: 'Activité : colinéarité en repère et déterminant', weight: 0.75 },
              { badge: 'تعريف', ar: 'المعلم، إحداثيات نقطة ومتجهة (تذكير)، وتعريف محددة متجهتين $\\det(\\vec{u},\\vec{v})$', fr: 'Repère, coordonnées et déterminant de deux vecteurs', weight: 1 },
              { badge: 'تعريف', ar: 'المتجهة الموجهة، والتمثيل البارامتري لمستقيم في المستوى', fr: 'Vecteur directeur et représentation paramétrique d’une droite', weight: 1.25 },
              { badge: 'خاصية', ar: 'المعادلة الديكارتية لمستقيم والمعامل الموجه والانتقال بين التمثيلين', fr: 'Équation cartésienne, coefficient directeur et conversions', weight: 1 },
              { badge: 'خاصية', ar: 'توازي وتقاطع مستقيمين تحليليا (الأوضاع النسبية)', fr: 'Parallélisme et intersection de deux droites', weight: 1 },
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
              { badge: 'نشاط بنائي', ar: 'وضعيات هندسية وعددية تقود إلى تعابير حدودية من درجات مختلفة', fr: 'Activité : introduction aux expressions polynomiales', weight: 0.75 },
              { badge: 'تعريف', ar: 'تعريف حدودية، درجتها، تساوي حدوديتين والعمليات على الحدوديات', fr: 'Polynôme, degré, égalité et opérations', weight: 1 },
              { badge: 'خاصية', ar: r`جذر حدودية وقابلية القسمة على $x-a$`, fr: r`Racine d'un polynôme et divisibilité par $x-a$`, weight: 1 },
              { badge: 'طريقة', ar: 'القسمة الإقليدية وخوارزمية هورنر وتعميل حدودية لحل معادلات', fr: 'Division euclidienne, méthode de Horner et factorisation', weight: 1.25 },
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
              { badge: 'نشاط بنائي', ar: 'وضعية ترييضية (مساحة مستطيل أو مسار) تؤول إلى معادلة من الدرجة الثانية', fr: 'Activité : mise en équation du second degré', weight: 0.75 },
              { badge: 'تعريف', ar: 'الشكل القانوني لثلاثية الحدود والمميز $\\Delta=b^2-4ac$', fr: 'Forme canonique d’un trinôme et discriminant $\\Delta$', weight: 1 },
              { badge: 'طريقة', ar: 'حل المعادلة $ax^2+bx+c=0$ ومجموع وجداء الجذرين', fr: 'Résolution de $ax^2+bx+c=0$, somme et produit des racines', weight: 1.25 },
              { badge: 'خاصية', ar: 'تعميل ثلاثية الحدود وإشارة ثلاثية الحدود (جدول الإشارة)', fr: 'Factorisation et signe du trinôme', weight: 1 },
              { badge: 'طريقة', ar: 'حل المتراجحات من الدرجة الثانية ومعادلات تؤول إليها (الجداء، الخارج، تغيير المتغير)', fr: 'Inéquations du 2nd degré et équations s’y ramenant', weight: 1 },
            ],
          },
          {
            ar: 'II. النظمات والحل المبياني للمتراجحات',
            fr: 'II. Systèmes 2×2 et régions du plan',
            items: [
              { badge: 'طريقة', ar: 'حل نظمة معادلتين من الدرجة الأولى بمجهولين بطريقة المحددة (كرامر)', fr: 'Résolution de systèmes 2×2 par la méthode du déterminant', weight: 1 },
              { badge: 'تطبيق', ar: 'الحل المبياني لنظمة متراجحات من الدرجة 1 بمجهولين (نصف المستوى)', fr: 'Résolution graphique d’un système d’inéquations (régions du plan)', weight: 1 },
              { badge: 'تطبيق', ar: 'ترييض وحل مسائل باستعمال المعادلات والمتراجحات والنظمات', fr: 'Modélisation et résolution de problèmes concrets', weight: 1 },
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
        capacities: ['تحديد الأفصول المنحني الرئيسي والزوايا الموجهة وحساب النسب المثلثية وتبسيط تعابير مثلثية'],
        capacitiesFR: ['Abscisse curviligne principale, angles orientés et rapports trigonométriques'],
        sections: [
          {
            ar: 'I. الدائرة المثلثية والأفاصيل المنحنية',
            fr: 'I. Cercle trigonométrique et abscisses curvilignes',
            items: [
              { badge: 'نشاط بنائي', ar: 'لفّ المستقيم العددي على الدائرة المثلثية لتقديم الراديان والأفصول المنحني', fr: 'Activité : enroulement de la droite réelle et introduction du radian', weight: 1 },
              { badge: 'تعريف', ar: 'وحدات قياس الزوايا (الدرجة، الغراد، الراديان) والتحويل بينها', fr: 'Unités d’angles (degré, grade, radian) et conversions', weight: 1 },
              { badge: 'تعريف', ar: 'الدائرة المثلثية والأفصول المنحني والأفصول المنحني الرئيسي لزاوية', fr: 'Cercle trigonométrique et abscisse curviligne principale', weight: 1.5 },
              { badge: 'تعريف', ar: 'الزوايا الموجهة لمتجهتين وخاصية شال', fr: 'Angles orientés de deux vecteurs et relation de Chasles', weight: 1.25 },
            ],
          },
          {
            ar: 'II. النسب المثلثية والزوايا المرتبطة',
            fr: 'II. Rapports trigonométriques et angles associés',
            items: [
              { badge: 'تعريف', ar: r`جيب التمام $\cos x$ والجيب $\sin x$ والظل $\tan x$ وإشارتها حسب الأرباع`, fr: 'Cosinus, sinus, tangente et signe selon les quadrants', weight: 1.5 },
              { badge: 'خاصية', ar: r`العلاقات الأساسية ($\cos^2 x+\sin^2 x=1$) والنسب المثلثية للزوايا الاعتيادية`, fr: 'Relations fondamentales et valeurs remarquables', weight: 1.25 },
              { badge: 'خاصية', ar: r`النسب المثلثية للزوايا المرتبطة ($-x$, $\pi\pm x$, $\frac{\pi}{2}\pm x$)`, fr: 'Rapports trigonométriques des angles associés', weight: 1.5 },
              { badge: 'تطبيق', ar: 'تطبيقات في التبسيط وإثبات متساويات مثلثية وتمثيل النقط على الدائرة', fr: 'Simplifications trigonométriques et repérage sur le cercle', weight: 1 },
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
              { badge: 'نشاط بنائي', ar: 'تنظيم معطيات واقعية من القسم في جداول إحصائية (متقطعة ومتصلة)', fr: 'Activité : organisation de données réelles en tableaux statistiques', weight: 0.75 },
              { badge: 'تذكير', ar: 'الساكنة، الميزة، الحصيص والتردد والمخططات الإحصائية الملائمة', fr: 'Population, caractère, effectifs, fréquences et diagrammes', weight: 1 },
              { badge: 'تعريف', ar: 'مقاييس الوضع: المنوال، المعدل الحسابي، والقيمة الوسطية (في الحالتين المتقطعة والمتصلة)', fr: 'Paramètres de position (mode, moyenne, médiane)', weight: 1.25 },
              { badge: 'تعريف', ar: 'مقاييس التشتت: الانحراف المتوسط، المغايرة، والانحراف الطرازي', fr: 'Paramètres de dispersion (écart moyen, variance, écart-type)', weight: 1.25 },
              { badge: 'TICE', ar: 'استثمار المجدول (Excel/Calc) لحساب المقاييس وتمثيل المتسلسلات الإحصائية', fr: 'Exploitation d’un tableur pour séries statistiques', weight: 0.75 },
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
        capacities: ['حل المعادلات والمتراجحات المثلثية باستعمال الدائرة المثلثية وتطبيق قانون الجيوب وصيغة المساحة في مثلث'],
        capacitiesFR: ['Résoudre équations/inéquations trigonométriques et appliquer loi des sinus et aire'],
        sections: [
          {
            ar: 'I. المعادلات والمتراجحات المثلثية',
            fr: 'I. Équations et inéquations trigonométriques',
            items: [
              { badge: 'تذكير', ar: 'تذكير بالدائرة المثلثية والزوايا المرتبطة والنسب المثلثية الاعتيادية', fr: 'Rappels : cercle trigonométrique et angles associés', weight: 0.75 },
              { badge: 'نشاط بنائي', ar: 'تحديد نقط الدائرة المثلثية الموافقة لشرط $\\cos x=a$ أو $\\sin x=b$ مبيانيا', fr: 'Activité : lecture sur le cercle trigonométrique de $\\cos x=a$ et $\\sin x=b$', weight: 0.75 },
              { badge: 'طريقة', ar: r`حل المعادلات $\cos x=a$ و $\sin x=b$ في $\mathbb{R}$ وفي المجالات $[-\pi,\pi]$ و $[0,2\pi]$`, fr: 'Résolution de $\\cos x=a$ et $\\sin x=b$ sur $\\mathbb{R}$ et sur un intervalle', weight: 1.5 },
              { badge: 'طريقة', ar: r`حل المعادلات $\tan x=c$ ومعادلات تؤول إلى الجداء المنعدم`, fr: 'Résolution de $\\tan x=c$ et équations se ramenant à un produit nul', weight: 1.25 },
              { badge: 'طريقة', ar: 'حل المتراجحات المثلثية الأساسية باستعمال الدائرة المثلثية', fr: 'Résolution d’inéquations trigonométriques sur le cercle', weight: 1.5 },
            ],
          },
          {
            ar: 'II. العلاقات المترية في المثلث',
            fr: 'II. Relations trigonométriques dans un triangle',
            items: [
              { badge: 'خاصية', ar: r`صيغة مساحة مثلث $S=\frac{1}{2}bc\sin\hat{A}$ وقانون الجيوب $\frac{a}{\sin\hat{A}}=\frac{b}{\sin\hat{B}}=\frac{c}{\sin\hat{C}}=2R$`, fr: 'Aire d’un triangle et loi des sinus', weight: 1.25 },
              { badge: 'تطبيق', ar: 'تطبيقات مثلثية في حل المثلثات ومسائل الطبوغرافيا', fr: 'Applications trigonométriques à la résolution de triangles', weight: 1 },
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
          'دراسة وتمثيل الشلجم ax²+bx+c والهذلول (ax+b)/(cx+d) والحل المبياني للمعادلات والمتراجحات',
        ],
        capacitiesFR: [
          'Déterminer domaine, parité, monotonie et extremums',
          'Étudier parabole, hyperbole et résoudre graphiquement',
        ],
        sections: [
          {
            ar: 'I. مفاهيم أساسية والرتابة والمطاريف',
            fr: 'I. Notions de base, monotonie et extremums',
            items: [
              { badge: 'نشاط بنائي', ar: 'أنشطة للربط بين الصيغة الجبرية والجدول والمنحنى المبياني', fr: 'Activité : expression algébrique, tableau et courbe', weight: 1 },
              { badge: 'تعريف', ar: 'مجموعة تعريف دالة وتساوي دالتين', fr: 'Domaine de définition et égalité de deux fonctions', weight: 1.25 },
              { badge: 'تعريف', ar: 'التمثيل المبياني لدالة، الصورة والسوابق', fr: 'Représentation graphique, images et antécédents', weight: 1.25 },
              { badge: 'تعريف', ar: 'الدالة الزوجية والدالة الفردية وتأويلهما المبياني (التماثل)', fr: 'Fonctions paires/impaires et symétries de la courbe', weight: 1.5 },
              { badge: 'تعريف', ar: 'رتابة دالة ومعدل التغير على مجال', fr: 'Sens de variation et taux de variation sur un intervalle', weight: 1.5 },
              { badge: 'خاصية', ar: 'جدول التغيرات والقيم القصوى والدنيا (المطاريف)', fr: 'Tableau de variations et extremums d’une fonction', weight: 1.5 },
            ],
          },
          {
            ar: 'II. دراسة الدوال المرجعية والحل المبياني',
            fr: 'II. Fonctions de référence et résolution graphique',
            items: [
              { badge: 'خاصية', ar: r`دراسة وتمثيل الدالة $x\mapsto ax^2$`, fr: r`Étude de la fonction $x\mapsto ax^2$`, weight: 1.25 },
              { badge: 'خاصية', ar: r`دراسة الدالة $x\mapsto ax^2+bx+c$ (الشكل القانوني، رأس الشلجم ومحور التماثل)`, fr: 'Étude de la parabole $ax^2+bx+c$', weight: 1.5 },
              { badge: 'خاصية', ar: r`دراسة وتمثيل الدالة $x\mapsto \frac{a}{x}$`, fr: r`Étude de la fonction $x\mapsto \frac{a}{x}$`, weight: 1.25 },
              { badge: 'خاصية', ar: r`دراسة الدالة المتخاطة $\frac{ax+b}{cx+d}$ (الهذلول ومركز التماثل والمقاربان)`, fr: 'Étude de la fonction homographique (hyperbole)', weight: 1.5 },
              { badge: 'طريقة', ar: 'الحل المبياني للمعادلات $f(x)=k$ و $f(x)=g(x)$ والمتراجحات المرتبطة بها', fr: 'Résolution graphique d’équations et d’inéquations', weight: 1.25 },
              { badge: 'TICE', ar: 'التحقق المبياني واستكشاف تقاطع منحنيين عبر GeoGebra', fr: 'Vérification et exploration graphique avec GeoGebra', weight: 1.25 },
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
              { badge: 'نشاط بنائي', ar: 'نشاط هندسي لاستكشاف التكبير والتصغير (مدخل إلى التحاكي)', fr: 'Activité : agrandissement, réduction et introduction de l’homothétie', weight: 0.75 },
              { badge: 'تذكير', ar: 'التماثل المركزي والتماثل المحوري: التعاريف والخاصيات المميزة', fr: 'Symétrie centrale et symétrie axiale : propriétés', weight: 1 },
              { badge: 'تذكير', ar: 'الإزاحة: التعريف المتجهي والخاصية المميزة', fr: 'Translation : définition vectorielle et caractérisation', weight: 1 },
              { badge: 'تعريف', ar: 'التحاكي ذو المركز والنسبة: التعريف المتجهي وإنشاء صورة نقطة', fr: 'Homothétie : définition vectorielle et construction', weight: 1.25 },
              { badge: 'خاصية', ar: 'الخاصية المميزة للتحاكي وتأثيره على الأطوال والمساحات', fr: 'Propriété caractéristique de l’homothétie, longueurs et aires', weight: 1.25 },
              { badge: 'خاصية', ar: 'الحفاظ على استقامية النقط، التوازي، الزوايا، وصور الأشكال الاعتيادية', fr: 'Conservation et images des figures usuelles', weight: 1.5 },
              { badge: 'تطبيق', ar: 'توظيف التحويلات الاعتيادية في مسائل الإنشاء والبرهان الهندسي', fr: 'Problèmes de construction et de démonstration géométrique', weight: 1.25 },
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
              { badge: 'نشاط بنائي', ar: 'مقاربة فيزيائية وهندسية للجداء السلمي (شغل قوة والإسقاط العمودي)', fr: 'Activité : travail d’une force et projection orthogonale', weight: 0.75 },
              { badge: 'تعريف', ar: 'الصيغة المثلثية للجداء السلمي في المستوى وإشارة الجداء السلمي', fr: 'Expression trigonométrique du produit scalaire et signe', weight: 1.25 },
              { badge: 'خاصية', ar: 'صيغة الإسقاط العمودي للجداء السلمي', fr: 'Expression du produit scalaire par projection orthogonale', weight: 1.25 },
              { badge: 'خاصية', ar: 'الخاصيات الجبرية للجداء السلمي (التماثل، الخطانية، المتطابقات الهامة) والتعامد', fr: 'Propriétés algébriques du produit scalaire et orthogonalité', weight: 1.5 },
              { badge: 'مبرهنة', ar: 'مبرهنة الكاشي في مثلث كيفي وحساب الزوايا والأطوال', fr: 'Théorème d’Al-Kashi dans un triangle quelconque', weight: 1.5 },
              { badge: 'مبرهنة', ar: 'مبرهنة المتوسط في مثلث كيفي وتحديد مجموعات نقط بسيطة', fr: 'Théorème de la médiane et lieux géométriques', weight: 1.25 },
              { badge: 'خاصية', ar: 'العلاقات المترية في المثلث القائم (الارتفاع، الوتر والإسقاط العمودي)', fr: 'Relations métriques dans le triangle rectangle', weight: 1.25 },
              { badge: 'تطبيق', ar: 'تمارين تطبيقية وتوليفية في الهندسة المستوية والمثلثات', fr: 'Applications métriques dans les figures planes', weight: 1.25 },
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
            ar: 'I. الأوضاع النسبية والتوازي في الفضاء',
            fr: 'I. Positions relatives et parallélisme dans l’espace',
            items: [
              { badge: 'نشاط بنائي', ar: 'ملاحظة مجسمات اعتيادية والتمثيل بالمنظور المتساوي القياس', fr: 'Activité : observation de solides et perspective cavalière', weight: 1 },
              { badge: 'تعريف', ar: 'الموضوعات الأولية وطرق تحديد مستوى في الفضاء', fr: 'Axiomes d’incidence et détermination d’un plan', weight: 1.25 },
              { badge: 'خاصية', ar: 'الأوضاع النسبية لمستقيمين في الفضاء (متقاطعان، متوازيان، غير مستوائيين)', fr: 'Positions relatives de deux droites dans l’espace', weight: 1.25 },
              { badge: 'خاصية', ar: 'الأوضاع النسبية لمستقيم ومستوى ولمستويين في الفضاء', fr: 'Positions relatives droite-plan et plan-plan', weight: 1.25 },
              { badge: 'خاصية', ar: 'التوازي في الفضاء: توازي مستقيم ومستوى وتوازي مستويين', fr: 'Parallélisme droite-plan et de deux plans', weight: 1.5 },
              { badge: 'مبرهنة', ar: 'مبرهنة السقف وتحديد مقاطع مجسمات اعتيادية بمستوى', fr: 'Théorème du toit et sections planes de solides', weight: 1.25 },
            ],
          },
          {
            ar: 'II. التعامد والمساحات والحجوم',
            fr: 'II. Orthogonalité, aires et volumes',
            items: [
              { badge: 'تعريف', ar: 'التعامد في الفضاء: تعامد مستقيمين وتعامد مستقيم مع مستوى', fr: 'Orthogonalité de deux droites et d’une droite et un plan', weight: 1.5 },
              { badge: 'خاصية', ar: 'تعامد مستويين والإسقاط العمودي على مستوى', fr: 'Plans perpendiculaires et projection orthogonale', weight: 1.25 },
              { badge: 'تطبيق', ar: 'حساب المساحات والحجوم للمجسمات الاعتيادية (الهرم، المخروط، الموشور، الفلكة)', fr: 'Aires et volumes des solides usuels', weight: 1.5 },
              { badge: 'TICE', ar: 'تصور الأوضاع النسبية والمقاطع ثلاثية الأبعاد عبر GeoGebra 3D', fr: 'Visualisation 3D des intersections avec GeoGebra 3D', weight: 1.25 },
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

// TCLSH_S1 معرَّفة في src/data/curricula_lsh.ts وفق التوزيع الدوري الرسمي (5 دروس، معامل 2)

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
            { badge: 'نشاط بنائي', ar: 'تحديد مواقع نقط على مخطط وتقديم الإحداثيات في معلم', fr: 'Activité : repérage sur un plan et introduction des coordonnées', weight: 0.75 },
            { badge: 'تذكير', ar: 'إحداثيتا نقطة، إحداثيتا متجهة، منتصف قطعة، والمسافة بين نقطتين', fr: 'Coordonnées, milieu et distance entre deux points', weight: 1.25 },
            { badge: 'خاصية', ar: 'شرط استقامية متجهتين (المحددة) وتوازي مستقيمين', fr: 'Colinéarité de deux vecteurs et parallélisme', weight: 1.25 },
          ],
        },
        {
          ar: 'II. معادلة مستقيم وتقاطع مستقيمين',
          fr: "II. Équation d'une droite et intersection",
          items: [
            { badge: 'تعريف', ar: 'المعادلة الديكارتية لمستقيم والمعادلة المختصرة $y=mx+p$', fr: 'Équations cartésienne et réduite d’une droite', weight: 1.25 },
            { badge: 'خاصية', ar: 'المعامل الموجه، شرط التوازي وشرط التعامد لمستقيمين', fr: 'Coefficient directeur, parallélisme et orthogonalité', weight: 1.25 },
            { badge: 'تطبيق', ar: 'تقاطع مستقيمين والتأويل الهندسي لحل نظمة معادلتين', fr: 'Intersection de droites et interprétation graphique d’un système', weight: 1.25 },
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
            { badge: 'نشاط بنائي', ar: 'قراءة مبيانية لجدول قيم ومنحنى وتحديد الصور والسوابق', fr: 'Activité : lecture graphique de courbe, images et antécédents', weight: 1 },
            { badge: 'تعريف', ar: 'مفهوم الدالة العددية ومجموعة التعريف والتمثيل المبياني', fr: 'Fonction numérique, domaine et courbe représentative', weight: 0.75 },
          { badge: 'تذكير', ar: r`تذكير بالدوال الخطية والتآلفية $x\mapsto ax+b$ وتمثيلها المبياني (مستقيم)`, fr: r`Rappel : fonctions linéaires et affines $x\mapsto ax+b$ et leur représentation`, weight: 0.5 },
            { badge: 'تعريف', ar: 'الدالة الزوجية والدالة الفردية وتناظر منحنييهما', fr: 'Fonctions paires/impaires et symétries de la courbe', weight: 1.25 },
            { badge: 'تعريف', ar: 'تغيرات دالة، التزايد والتناقص ومعدل التغير', fr: 'Sens de variation et taux de variation', weight: 1.25 },
            { badge: 'خاصية', ar: 'جدول التغيرات والقيم القصوى والدنيا (المطاريف)', fr: 'Tableau de variations et extremums', weight: 1 },
          ],
        },
        {
          ar: 'II. الدوال المرجعية والحل المبياني',
          fr: 'II. Fonctions de référence et résolution graphique',
          items: [
            { badge: 'خاصية', ar: r`دراسة وتمثيل الدالة $x\mapsto ax^2$ (الشلجم ومحور التماثل)`, fr: r`Étude de la fonction carrée $x\mapsto ax^2$ (parabole)`, weight: 1.25 },
            { badge: 'خاصية', ar: r`دراسة وتمثيل الدالة $x\mapsto \frac{a}{x}$ (الهذلول ومركز التماثل)`, fr: r`Étude de la fonction inverse $x\mapsto a/x$ (hyperbole)`, weight: 1.25 },
            { badge: 'تطبيق', ar: 'الحل المبياني لمعادلات $f(x)=k$ ومتراجحات بسيطة', fr: 'Résolution graphique d’équations et d’inéquations', weight: 0.75 },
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
            { badge: 'نشاط بنائي', ar: 'استكشاف نصفي المستوى المحددين بمستقيم باستعمال نقطة اختبار', fr: 'Activité : régionnement du plan par une droite et point test', weight: 1 },
            { badge: 'طريقة', ar: 'الحل المبياني لمتراجحة خطية بمجهولين $ax+by+c\\le 0$', fr: 'Résolution graphique d’une inéquation $ax+by+c\\le 0$', weight: 1.25 },
            { badge: 'طريقة', ar: 'الحل المبياني لنظمة متراجحات من الدرجة الأولى بمجهولين', fr: 'Résolution graphique d’un système d’inéquations linéaires', weight: 1.25 },
            { badge: 'تطبيق', ar: 'ترييض وضعيات مبسطة في البرمجة الخطية وتحديد الحل الأمثل مبيانيا', fr: 'Initiation à la programmation linéaire et optimisation graphique', weight: 1.5 },
            { badge: 'TICE', ar: 'تمثيل منطقة الحلول والتحقق من الأمثلية باستعمال GeoGebra', fr: 'Visualisation du domaine des contraintes avec GeoGebra', weight: 1 },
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
// 1BLSH_S1 معرَّفة في src/data/curricula_lsh.ts وفق التوزيع الدوري الرسمي (4 دروس، معامل 1)
// المرجع: التوجيهات التربوية والأطر المرجعية للامتحان الجهوي الموحد — 1BAC LSH

// =========================================================================
// 1BAC LETTRES & SCIENCES HUMAINES (1BLSH) — S2 (2h/semaine, 24h+6h=30h)
// تحضير للامتحان الجهوي الموحد (التعداد، النهايات، الاشتقاق ودراسة الدوال)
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
  coefficient: 1,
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
      id: 'L2',
      ar: 'التعداد',
      fr: 'Dénombrement',
      h: 6,
      w: '1 – 3',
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
            { badge: 'نشاط بنائي', ar: 'أنشطة ملموسة وشجرة الاختيارات لاكتشاف المبدأ الأساسي للتعداد', fr: 'Activité : situations concrètes et arbre de choix', weight: 0.75 },
            { badge: 'تعريف', ar: 'المبدأ الأساسي للتعداد (مبدأ الجداء) ورئيسي مجموعة منتهية', fr: 'Principe fondamental du dénombrement et cardinal d’un ensemble fini', weight: 1 },
          ],
        },
        {
          ar: 'II. الترتيبات، التبديلات والتأليفات ونمذجة السحبات',
          fr: 'II. Arrangements, permutations, combinaisons et tirages',
          items: [
            { badge: 'تعريف', ar: 'الترتيبات بتكرار $n^p$ والترتيبات بدون تكرار $A_n^p$', fr: 'Arrangements avec répétition ($n^p$) et sans répétition ($A_n^p$)', weight: 1 },
            { badge: 'تعريف', ar: 'التبديلات $n!$ والتأليفات $C_n^p=\\frac{A_n^p}{p!}$ وخاصياتها ($C_n^p=C_n^{n-p}$)', fr: 'Permutations ($n!$) et combinaisons ($C_n^p$)', weight: 1.25 },
            { badge: 'طريقة', ar: 'نمذجة وضعيات السحب (تآنيا، بالتتابع وبإحلال، بالتتابع وبدون إحلال)', fr: 'Modélisation des tirages (simultané, successif avec/sans remise)', weight: 1 },
            { badge: 'تطبيق', ar: 'تطبيقات وتمارين نموذجية من الامتحان الجهوي الموحد', fr: 'Exercices d’application type Examen Régional', weight: 1 },
          ],
        },
      ],
    },
    {
      id: 'L3',
      ar: 'نهايات الدوال العددية',
      fr: "Limites d'une Fonction Numérique",
      h: 5,
      w: '4 – 6',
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
          ar: 'I. مقاربة مفهوم النهاية والنهايات الاعتيادية',
          fr: 'I. Approche de la notion de limite et limites usuelles',
          items: [
            { badge: 'نشاط بنائي', ar: 'مقاربة حدسية ومبيانية لسلوك دالة بجوار نقطة وعند اللانهاية', fr: 'Activité : approche intuitive et graphique des limites', weight: 0.75 },
            { badge: 'تعريف', ar: 'النهاية عند نقطة $x_0$، النهاية على اليمين وعلى اليسار، والنهاية عند $\\pm\\infty$', fr: 'Limite en $x_0$, limites à droite/à gauche et limites en $\\pm\\infty$', weight: 1 },
            { badge: 'خاصية', ar: 'النهايات الاعتيادية والعمليات الجبرية على النهايات', fr: 'Limites usuelles et opérations sur les limites', weight: 1 },
          ],
        },
        {
          ar: 'II. نهايات الدوال الحدودية والجذرية وإزالة الأشكال غير المحددة',
          fr: 'II. Limites des polynômes/rationnelles et formes indéterminées',
          items: [
            { badge: 'خاصية', ar: 'نهايات الدوال الحدودية والدوال الجذرية عند $+\\infty$ و $-\\infty$', fr: 'Limites des fonctions polynômes et rationnelles en $\\pm\\infty$', weight: 1 },
            { badge: 'طريقة', ar: 'إزالة الشكل غير المحدد $\\frac{0}{0}$ بالتعميل + تمارين من الامتحان الجهوي', fr: 'Levée de l’indétermination $0/0$ par factorisation (type Régional)', weight: 1.25 },
          ],
        },
      ],
    },
    {
      id: 'L4',
      ar: 'الاشتقاق ودراسة الدوال وتمثيلها',
      fr: 'Dérivation et Étude de Fonctions',
      h: 11,
      w: '7 – 14',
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
            { badge: 'نشاط بنائي', ar: 'مقاربة مبيانية للعدد المشتق انطلاقا من ميل القاطع نحو ميل المماس', fr: 'Activité : du coefficient directeur de la sécante au nombre dérivé', weight: 0.75 },
            { badge: 'تعريف', ar: 'قابلية الاشتقاق في نقطة $x_0$ والعدد المشتق $f\'(x_0)$', fr: 'Dérivabilité en un point $x_0$ et nombre dérivé $f\'(x_0)$', weight: 1 },
            { badge: 'خاصية', ar: 'التأويل الهندسي للعدد المشتق: معادلة المماس $y=f\'(x_0)(x-x_0)+f(x_0)$', fr: 'Interprétation géométrique et équation de la tangente', weight: 1 },
            { badge: 'خاصية', ar: 'الدالة المشتقة ومشتقات الدوال الاعتيادية ($c$, $ax+b$, $x^n$, $\\frac{1}{x}$)', fr: 'Fonction dérivée et dérivées des fonctions usuelles', weight: 1 },
            { badge: 'خاصية', ar: 'العمليات على الدوال المشتقة ($u+v$, $ku$, $u\\cdot v$, $u/v$)', fr: 'Opérations sur les fonctions dérivées ($u+v$, $ku$, $uv$, $u/v$)', weight: 1.25 },
          ],
        },
        {
          ar: 'II. تطبيقات الاشتقاق ودراسة وتمثيل الدوال',
          fr: 'II. Applications de la dérivation et représentation graphique',
          items: [
            { badge: 'مبرهنة', ar: 'العلاقة بين إشارة $f\'(x)$ ورتابة الدالة $f$ على مجال', fr: 'Signe de $f\'$ et sens de variation sur un intervalle', weight: 1 },
            { badge: 'خاصية', ar: 'المطاريف (القيم القصوى والدنيا) وإنشاء جدول التغيرات', fr: 'Extremums et construction du tableau de variations', weight: 1 },
            { badge: 'تطبيق', ar: 'دراسة شاملة وتمثيل دوال حدودية من الدرجة 2 و 3', fr: 'Étude et courbe de fonctions polynômes de degré 2 et 3', weight: 1.5 },
            { badge: 'تطبيق', ar: 'دراسة شاملة وتمثيل دوال متخاطة $\\frac{ax+b}{cx+d}$ (المقاربات وجدول التغيرات)', fr: 'Étude et courbe de fonctions homographiques $\\frac{ax+b}{cx+d}$', weight: 1.25 },
            { badge: 'تطبيق', ar: 'القراءة والحل المبياني للمعادلات والمتراجحات + مواضيع الامتحان الجهوي', fr: 'Résolutions graphiques et sujets de l’Examen Régional Unifié', weight: 1.25 },
          ],
        },
      ],
    },
  ],
  // التوزيع الدوري الرسمي (الأولى باكالوريا آداب عصرية، الدورة الثانية): المتتاليات تُدرَّس في الأسدس الأول
  weeks: [
    [['L2', 2]], [['L2', 2]], [['DM1g', 0], ['L2', 2]],
    [['L3', 2]], [['DM1c', 1], ['L3', 1]], [['L3', 2]],
    [['DS1', 1], ['L4', 1]], [['DS1c', 1], ['L4', 1]], [['L4', 2]], [['DM2g', 0], ['L4', 2]],
    [['L4', 2]], [['DM2c', 1], ['L4', 1]], [['L4', 1], ['DS2', 1]], [['L4', 1], ['DS2c', 1]],
  ],
  evals: [
    { id: 'DM1', type: 'DM', n: 1, g: 'DM1g', c: 'DM1c', after: 'L2', ch: 'التعداد', chFR: 'Dénombrement', durationHours: 1 },
    { id: 'DS1', type: 'DS', n: 1, g: 'DS1', c: 'DS1c', after: 'L3', ch: 'التعداد + نهاية دالة عددية', chFR: 'Dénombrement & limites de fonctions', durationHours: 1, comp: [['التعداد', 50], ['نهاية دالة عددية', 50]] },
    { id: 'DM2', type: 'DM', n: 2, g: 'DM2g', c: 'DM2c', after: 'L3', ch: 'نهاية دالة عددية + الاشتقاق', chFR: 'Limites & dérivation', durationHours: 1 },
    { id: 'DS2', type: 'DS', n: 2, g: 'DS2', c: 'DS2c', after: 'L4', ch: 'الاشتقاق ودراسة الدوال وتمثيلها', chFR: 'Dérivation & étude de fonctions', durationHours: 1, comp: [['الاشتقاق', 50], ['دراسة الدوال وتمثيلها', 50]] },
  ],
};

