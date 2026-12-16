import type { LevelCurriculum } from '../types';
import { BASE_DIAG_COMMON } from './curricula_2bac';

const r = String.raw;

export const CURRICULA_EXTRA: Record<string, LevelCurriculum> = {
  // =========================================================================
  // الثانية باكالوريا آداب وعلوم إنسانية (2BLSH) — الأسدس الأول (2 س/أسبوع)
  // =========================================================================
  '2BLSH_S1': {
    key: '2BLSH_S1',
    trackCode: '2BLSH',
    semester: 1,
    name: 'الثانية باكالوريا آداب وعلوم إنسانية — الأسدس الأول',
    nameFR: '2ème Bac Lettres & Sciences Humaines — Semestre I',
    short: '2BAC LSH · S1',
    cover: 'السنة الثانية من سلك الباكالوريا — شعبة الآداب والعلوم الإنسانية',
    coverFR: r`2\textsuperscript{ème} Bac Lettres et Sciences Humaines`,
    weeklyHours: 2,
    coefficient: 1,
    dsCount: 2,
    dsDurationHours: 1,
    dmCount: 2,
    file: 'cahier_textes_2BAC_LSH_S1',
    defaultClasses: ['2BAC LSH1', '2BAC LSH2'],
    diagnosticItems: [
      ...BASE_DIAG_COMMON,
      {
        id: 'D4',
        badge: 'دعم 1',
        ar: 'المتتاليات الحسابية والهندسية (الحد العام والمجموع)',
        fr: 'Suites arithmétiques et géométriques',
      },
      {
        id: 'D5',
        badge: 'دعم 2',
        ar: 'مبادئ التعداد الأساسي: الترتيبات والتبديلات والتأليفات',
        fr: 'Dénombrement ($A_n^p$, $n!$, $C_n^p$)',
      },
      {
        id: 'D6',
        badge: 'دعم 3',
        ar: 'الاشتقاق وتغيرات الدوال الحدودية والمتخاطة (الأولى باك)',
        fr: 'Dérivation et variations des fonctions',
      },
    ],
    chapters: [
      {
        id: 'L1',
        ar: 'المتتاليات العددية ونهاية متتالية',
        fr: "Suites numériques et limite d'une suite",
        h: 12,
        w: '1 – 7',
        capacities: [
          'استعمال الاستدلال بالترجع ومراجعة خصائص المتتاليات الحسابية والهندسية',
          'تحديد نهاية متتالية باستعمال النهايات المرجعية ($n$, $n^2$, $\\frac{1}{n}$, $q^n$) والعمليات على النهايات',
          'دراسة متتالية من نوع $u_{n+1}=au_n+b$ عبر متتالية هندسية مساعدة وحساب نهايتها',
        ],
        capacitiesFR: [
          'Rappeler les suites arithmétiques/géométriques et utiliser des exemples récurrents',
          'Calculer la limite d’une suite à partir des limites usuelles ($n^p$, $1/n$, $q^n$) et des opérations',
          'Étudier une suite $u_{n+1}=au_n+b$ à l’aide d’une suite auxiliaire géométrique',
        ],
        sections: [
          {
            ar: 'I. تذكير بالمتتاليات العددية والترجع',
            fr: 'I. Rappels sur les suites numériques',
            items: [
              {
                badge: 'تذكير',
                ar: 'المتتاليات الحسابية والهندسية: الحد العام، الرتابة ومجموع حدود متتابعة',
                fr: 'Suites arithmétiques et géométriques : terme général, monotonie et somme',
                weight: 2,
              },
              {
                badge: 'طريقة',
                ar: 'أمثلة للمتتاليات الترجعية من نوع $u_{n+1}=au_n+b$ والمتتالية المساعدة',
                fr: 'Suites récurrentes $u_{n+1}=au_n+b$ et suite auxiliaire',
                weight: 2,
              },
            ],
          },
          {
            ar: 'II. نهاية متتالية عددية وتقاربها',
            fr: "II. Limite et convergence d'une suite",
            items: [
              {
                badge: 'تعريف',
                ar: 'المتتالية المتقاربة والمتباعدة ونهايات المتتاليات المرجعية ($n^p$، $\\frac{1}{n^p}$، $q^n$)',
                fr: 'Convergence et limites de référence ($n^p$, $1/n^p$, $q^n$)',
                weight: 3,
              },
              {
                badge: 'خاصية',
                ar: 'العمليات على النهايات ومصاديق التقارب والمقارنة البسيطة',
                fr: 'Opérations sur les limites et critères simples de convergence',
                weight: 2.5,
              },
              {
                badge: 'تطبيق',
                ar: 'تحديد نهاية متتالية هندسية ومتتالية ترجعية في وضعيات عددية واقتصادية',
                fr: 'Calcul de limites et applications numériques',
                weight: 2.5,
              },
            ],
          },
        ],
      },
      {
        id: 'L2',
        ar: 'حساب الاحتمالات',
        fr: 'Calcul des probabilités',
        h: 12,
        w: '8 – 14',
        capacities: [
          'توظيف التعداد (السحب تآنيا، بالتتابع وبإحلال أو بدون إحلال) لتحديد رئيسي كون الإمكانيات',
          'حساب احتمال حدث وفرضية تساوي الاحتمالات، واحتمال الاتحاد والتقاطع والحدث المضاد',
          'توظيف الاحتمال الشرطي البسيط وشجرة الاحتمالات واستقلالية حدثين في وضعيات مألوفة',
        ],
        capacitiesFR: [
          'Utiliser le dénombrement (tirages) pour déterminer le cardinal de l’univers $\\Omega$',
          'Calculer $P(A)$, $P(\\overline{A})$ et $P(A\\cup B)=P(A)+P(B)-P(A\\cap B)$ en équiprobabilité',
          'Utiliser les arbres pondérés, la probabilité conditionnelle simple et l’indépendance',
        ],
        sections: [
          {
            ar: 'I. التجربة العشوائية وفرضية تساوي الاحتمالات',
            fr: 'I. Expérience aléatoire et équiprobabilité',
            items: [
              {
                badge: 'تذكير',
                ar: 'مراجعة التعداد: المبدأ الأساسي، الترتيبات $A_n^p$ و$n^p$، والتأليفات $C_n^p$',
                fr: 'Rappels de dénombrement ($n^p$, $A_n^p$, $C_n^p$)',
                weight: 2,
              },
              {
                badge: 'تعريف',
                ar: 'التجربة العشوائية، كون الإمكانيات $\\Omega$، الأحداث، والاحتمال في حالة تساوي الاحتمالات $P(A)=\\frac{\\mathrm{Card}(A)}{\\mathrm{Card}(\\Omega)}$',
                fr: 'Univers $\\Omega$, événements et loi d’équiprobabilité',
                weight: 3,
              },
              {
                badge: 'خاصية',
                ar: 'احتمال الحدث المضاد $P(\\overline{A})=1-P(A)$ وصيغة الاتحاد $P(A\\cup B)$',
                fr: 'Événement contraire et probabilité de la réunion',
                weight: 2,
              },
            ],
          },
          {
            ar: 'II. الاحتمال الشرطي والاستقلالية وتطبيقات',
            fr: 'II. Probabilité conditionnelle et indépendance',
            items: [
              {
                badge: 'نشاط بنائي',
                ar: 'توظيف شجرة الإمكانيات والاحتمال الشرطي $P_A(B)$ في وضعيات سحب متتابع',
                fr: 'Arbres pondérés et probabilité conditionnelle $P_A(B)$',
                weight: 2.5,
              },
              {
                badge: 'تطبيق',
                ar: 'استقلالية حدثين ومسائل تطبيقية متنوعة في السحب والألعاب',
                fr: 'Indépendance de deux événements et exercices de synthèse',
                weight: 2.5,
              },
            ],
          },
        ],
      },
    ],
    weeks: [
      [['L1', 2]], [['L1', 2]], [['DM1g', 0], ['L1', 2]], [['L1', 2]], [['DM1c', 1], ['L1', 1]],
      [['L1', 2]], [['L1', 1], ['DS1', 1]], [['DS1c', 1], ['L2', 1]], [['L2', 2]], [['DM2g', 0], ['L2', 2]],
      [['L2', 2]], [['DM2c', 1], ['L2', 1]], [['L2', 2]], [['L2', 1], ['DS2', 1]], [['L2', 1], ['DS2c', 1]],
    ],
    evals: [
      { id: 'DM1', type: 'DM', n: 1, g: 'DM1g', c: 'DM1c', after: 'L1', ch: 'المتتاليات الترجعية والمرجعية', chFR: 'Suites numériques' },
      { id: 'DS1', type: 'DS', n: 1, g: 'DS1', c: 'DS1c', after: 'L1', ch: 'المتتاليات العددية ونهاية متتالية', chFR: 'Suites numériques et limites', durationHours: 1, comp: [['المتتاليات المرجعية', 45], ['نهاية متتالية', 55]] },
      { id: 'DM2', type: 'DM', n: 2, g: 'DM2g', c: 'DM2c', after: 'L2', ch: 'حساب الاحتمالات', chFR: 'Calcul des probabilités' },
      { id: 'DS2', type: 'DS', n: 2, g: 'DS2', c: 'DS2c', after: 'L2', ch: 'حساب الاحتمالات (التعداد والاحتمال)', chFR: 'Probabilités', durationHours: 1, comp: [['تساوي الاحتمالات', 60], ['الشرطي والاستقلالية', 40]] },
    ],
  },

  // =========================================================================
  // الثانية باكالوريا آداب وعلوم إنسانية (2BLSH) — الأسدس الثاني (2 س/أسبوع)
  // =========================================================================
  '2BLSH_S2': {
    key: '2BLSH_S2',
    trackCode: '2BLSH',
    semester: 2,
    name: 'الثانية باكالوريا آداب وعلوم إنسانية — الأسدس الثاني',
    nameFR: '2ème Bac Lettres & Sciences Humaines — Semestre II',
    short: '2BAC LSH · S2',
    cover: 'السنة الثانية من سلك الباكالوريا — شعبة الآداب والعلوم الإنسانية',
    coverFR: r`2\textsuperscript{ème} Bac Lettres et Sciences Humaines`,
    weeklyHours: 2,
    coefficient: 1,
    dsCount: 2,
    dsDurationHours: 1,
    dmCount: 2,
    file: 'cahier_textes_2BAC_LSH_S2',
    defaultClasses: ['2BAC LSH1', '2BAC LSH2'],
    diagnosticItems: [
      { id: 'D1', badge: 'تذكير', ar: 'النهايات الاعتيادية للدوال الحدودية والجذرية والعمليات عليها', fr: 'Limites usuelles (1ère Bac)' },
    ],
    chapters: [
      {
        id: 'L1',
        ar: 'الاشتقاق ودراسة الدوال وتمثيلها',
        fr: 'Dérivation et étude de fonctions',
        h: 10,
        w: '1 – 6',
        capacities: [
          'حساب مشتقات الدوال الحدودية والمتخاطة وتحديد معادلة المماس عند نقطة',
          'الربط بين إشارة المشتقة الأولى ورتابة الدالة وتحديد المطاريف',
          'دراسة وتثبيت التمثيل المبياني لدوال حدودية من الدرجة 2 و3 ودوال متخاطة وحل معادلات مبيانياً',
        ],
        capacitiesFR: [
          'Calculer la dérivée de fonctions polynômes et homographiques et déterminer la tangente',
          'Relier signe de $f\'$ et variations (extremums et tableau de variations)',
          'Tracer la courbe représentative et résoudre graphiquement $f(x)=m$',
        ],
        sections: [
          {
            ar: 'I. الدالة المشتقة والتغيرات',
            fr: 'I. Dérivée et sens de variation',
            items: [
              {
                badge: 'تذكير',
                ar: 'قابلية الاشتقاق، العدد المشتق، معادلة المماس وجدول المشتقات الاعتيادية',
                fr: 'Nombre dérivé, tangente et dérivées usuelles',
                weight: 2.5,
              },
              {
                badge: 'خاصية',
                ar: 'إشارة $f\'(x)$، جدول التغيرات، والمطاريف المحلية والمطلقة',
                fr: 'Signe de $f\'$, tableau de variations et extremums',
                weight: 2.5,
              },
            ],
          },
          {
            ar: 'II. دراسة وتمثيل دوال حدودية ومتخاطة',
            fr: 'II. Étude et représentation graphique',
            items: [
              {
                badge: 'طريقة',
                ar: 'الفروع اللانهائية البسيطة والمقاربات الأفقية والعمودية لدالة متخاطة $\\frac{ax+b}{cx+d}$',
                fr: 'Asymptotes horizontales et verticales d’une fonction homographique',
                weight: 2.5,
              },
              {
                badge: 'TICE',
                ar: 'التمثيل المبياني والقراءة المبيانية لحلول المعادلة $f(x)=k$ (استثمار GeoGebra)',
                fr: 'Représentation graphique et résolution graphique (GeoGebra)',
                weight: 2.5,
              },
            ],
          },
        ],
      },
      {
        id: 'L2',
        ar: 'الدوال اللوغاريتمية والأسية',
        fr: 'Fonctions logarithmique et exponentielle',
        h: 12,
        w: '7 – 13',
        capacities: [
          'تعرف الدالة $\\ln$ وخاصياتها الجبرية ($\\ln(ab)$، $\\ln(a/b)$، $\\ln(a^n)$) وحل معادلات ومتراجحات بسيطة',
          'استعمال النهايات الأساسية ومشتقة $\\ln$ في دراسة دوال لوغاريتمية مبسطة وتمثيلها',
          'تعرف الدالة الأسية النيبيرية $\\exp$ كدالة عكسية لـ $\\ln$ وخاصياتها الأساسية ودراسة أمثلة مبسطة',
        ],
        capacitiesFR: [
          'Connaître la fonction $\\ln$, ses propriétés algébriques et résoudre des équations simples',
          'Utiliser limites usuelles et dérivée de $\\ln$ dans l’étude de fonctions simples',
          'Découvrir la fonction exponentielle $e^x$, ses propriétés algébriques et sa dérivée',
        ],
        sections: [
          {
            ar: 'I. الدالة اللوغاريتمية النيبيرية',
            fr: 'I. Fonction logarithme népérien',
            items: [
              {
                badge: 'تعريف',
                ar: 'تعريف الدالة $\\ln$ على $]0,+\\infty[$ وخاصياتها الجبرية الأساسية',
                fr: 'Définition de $\\ln$ sur $]0,+\\infty[$ et propriétés algébriques',
                weight: 2.5,
              },
              {
                badge: 'طريقة',
                ar: 'حل معادلات ومتراجحات تتضمن $\\ln$ وتوظيفها في مسائل النمو',
                fr: 'Équations et inéquations logarithmiques simples',
                weight: 2,
              },
              {
                badge: 'خاصية',
                ar: 'النهايات المرجعية لـ $\\ln$، مشتقة $\\ln(x)$ ودراسة أمثلة دوال لوغاريتمية',
                fr: 'Limites usuelles, dérivée et étude de fonctions logarithmiques simples',
                weight: 2.5,
              },
            ],
          },
          {
            ar: 'II. الدالة الأسية النيبيرية',
            fr: 'II. Fonction exponentielle népérienne',
            items: [
              {
                badge: 'تعريف',
                ar: 'تقديم الدالة الأسية $x\\mapsto e^x$ وخاصياتها الجبرية وحل معادلات أسية بسيطة',
                fr: 'Définition de $e^x$, propriétés algébriques et équations simples',
                weight: 2.5,
              },
              {
                badge: 'تطبيق',
                ar: 'مشتقة $e^x$ والنهايات الأساسية ودراسة دوال أسية مبسطة',
                fr: 'Dérivée, limites usuelles et étude de fonctions exponentielles simples',
                weight: 2.5,
              },
            ],
          },
        ],
      },
    ],
    weeks: [
      [['L1', 2]], [['L1', 2]], [['DM1g', 0], ['L1', 2]], [['L1', 2]], [['DM1c', 1], ['L1', 1]],
      [['L1', 1], ['DS1', 1]], [['DS1c', 1], ['L2', 1]], [['L2', 2]], [['DM2g', 0], ['L2', 2]], [['L2', 2]],
      [['DM2c', 1], ['L2', 1]], [['L2', 2]], [['L2', 1], ['DS2', 1]], [['L2', 1], ['DS2c', 1]],
    ],
    evals: [
      { id: 'DM1', type: 'DM', n: 1, g: 'DM1g', c: 'DM1c', after: 'L1', ch: 'الاشتقاق ودراسة الدوال', chFR: 'Dérivation et fonctions' },
      { id: 'DS1', type: 'DS', n: 1, g: 'DS1', c: 'DS1c', after: 'L1', ch: 'الاشتقاق ودراسة الدوال وتمثيلها', chFR: 'Dérivation et étude de fonctions', durationHours: 1, comp: [['الاشتقاق والمماس', 40], ['دراسة وتمثيل دالة', 60]] },
      { id: 'DM2', type: 'DM', n: 2, g: 'DM2g', c: 'DM2c', after: 'L2', ch: 'الدالة اللوغاريتمية والأسية', chFR: 'Logarithme et exponentielle' },
      { id: 'DS2', type: 'DS', n: 2, g: 'DS2', c: 'DS2c', after: 'L2', ch: 'الدالة اللوغاريتمية والأسية', chFR: 'Logarithme et exponentielle', durationHours: 1, comp: [['الدالة اللوغاريتمية', 55], ['الدالة الأسية', 45]] },
    ],
  },

  // =========================================================================
  // الأولى باكالوريا علوم اقتصادية والتدبير (1BECO) — الأسدس الأول (4 س/أسبوع)
  // =========================================================================
  '1BECO_S1': {
    key: '1BECO_S1',
    trackCode: '1BECO',
    semester: 1,
    name: 'الأولى باكالوريا علوم اقتصادية والتدبير — الأسدس الأول',
    nameFR: '1ère Bac Sciences Économiques & Gestion — Semestre I',
    short: '1BAC ÉCO · S1',
    cover: 'السنة الأولى من سلك الباكالوريا — شعبة العلوم الاقتصادية والتدبير',
    coverFR: r`1\textsuperscript{ère} Bac Sciences Économiques et Gestion`,
    weeklyHours: 4,
    coefficient: 4,
    dsCount: 3,
    dsDurationHours: 2,
    dmCount: 3,
    file: 'cahier_textes_1BAC_ECO_S1',
    defaultClasses: ['1BAC ÉCO1', '1BAC ÉCO2'],
    diagnosticItems: [
      ...BASE_DIAG_COMMON,
      { id: 'D4', badge: 'دعم 1', ar: 'المعادلات والمتراجحات والنظمات من الدرجتين 1 و2', fr: 'Équations, inéquations et systèmes' },
      { id: 'D5', badge: 'دعم 2', ar: 'معادلة مستقيم والحل المبياني لمتراجحة خطية بمجهولين', fr: 'Équation de droite et régionnement' },
      { id: 'D6', badge: 'دعم 3', ar: 'الدوال المرجعية وقراءة التمثيلات المبيانية', fr: 'Fonctions de référence' },
      { id: 'D7', badge: 'دعم 4', ar: 'النسب المئوية والتناسبية وتطبيقاتها المالية', fr: 'Pourcentages et proportionnalité' },
    ],
    chapters: [
      {
        id: 'L1',
        ar: 'مبادئ في المنطق',
        fr: 'Notions de logique',
        h: 6,
        w: '1 – 2',
        capacities: [
          'التمييز بين العبارة والدالة العبارية واستعمال المكممات ($\\forall, \\exists$) والروابط المنطقية',
          'صياغة نفي عبارة مكممة واستعمال الاستدلال المناسب (المباشر، الخلف، المضاد للعكس، المثال المضاد، الترجع)',
        ],
        capacitiesFR: [
          'Utiliser propositions, fonctions propositionnelles, quantificateurs et connecteurs logiques',
          'Choisir le mode de raisonnement adapté (direct, absurde, contraposée, récurrence)',
        ],
        sections: [
          {
            ar: 'I. العبارات، المكممات والعمليات المنطقية',
            fr: 'I. Propositions, quantificateurs et connecteurs',
            items: [
              { badge: 'تعريف', ar: 'العبارة، الدالة العبارية، المكممان $\\forall$ و$\\exists$ والنفي', fr: 'Proposition, quantificateurs et négation', weight: 1.5 },
              { badge: 'تعريف', ar: 'العطف والفصل المنطقيان، الاستلزام والتكافؤ المنطقي', fr: 'Conjonction, disjonction, implication et équivalence', weight: 2 },
            ],
          },
          {
            ar: 'II. أنماط الاستدلال الرياضي',
            fr: 'II. Modes de raisonnement',
            items: [
              { badge: 'طريقة', ar: 'الاستدلال بالمثال المضاد، بالخلف، بفصل الحالات، وبالاستلزام المضاد للعكس', fr: 'Contre-exemple, absurde, disjonction des cas et contraposée', weight: 1.5 },
              { badge: 'مبرهنة', ar: 'مبدأ الاستدلال بالترجع وتطبيقاته العددية', fr: 'Raisonnement par récurrence', weight: 1 },
            ],
          },
        ],
      },
      {
        id: 'L2',
        ar: 'المعادلات والمتراجحات والنظمات والبرمجة الخطية',
        fr: 'Équations, inéquations, systèmes et programmation linéaire',
        h: 11,
        w: '2 – 5',
        capacities: [
          'حل معادلات ومتراجحات من الدرجة الثانية أو تؤول إليها وتوظيف إشارة ثلاثية الحدود',
          'حل نظمات خطية بمجهولين أو ثلاثة مجاهيل وترييض وضعيات اقتصادية وتدبيرية',
          'تحديد منطقة الحلول لنظمة متراجحات خطية بمجهولين وحل مسائل البرمجة الخطية (تعظيم الربح / تدنية الكلفة)',
        ],
        capacitiesFR: [
          'Résoudre équations et inéquations du 2nd degré et étudier le signe d’un trinôme',
          'Résoudre des systèmes linéaires et modéliser des situations économiques',
          'Résoudre graphiquement des problèmes de programmation linéaire (optimisation)',
        ],
        sections: [
          {
            ar: 'I. المعادلات والمتراجحات من الدرجة الثانية',
            fr: 'I. Équations et inéquations du 2nd degré',
            items: [
              { badge: 'تذكير', ar: 'المميز $\\Delta$، التعميل، إشارة ثلاثية الحدود وحل معادلات ومتراجحات تؤول للدرجة الثانية', fr: 'Discriminant, signe du trinôme et équations/inéquations', weight: 3 },
              { badge: 'طريقة', ar: 'مجموع وجداء جذري معادلة من الدرجة الثانية وتطبيقات', fr: 'Somme et produit des racines', weight: 2 },
            ],
          },
          {
            ar: 'II. النظمات والبرمجة الخطية',
            fr: 'II. Systèmes et programmation linéaire',
            items: [
              { badge: 'طريقة', ar: 'حل نظمات معادلات خطية ($2\\times 2$ و$3\\times 3$) بطريقة غوص', fr: 'Résolution de systèmes linéaires (pivot de Gauss)', weight: 2.5 },
              { badge: 'نشاط بنائي', ar: 'تجزئة المستوى إلى نصفي مستوى والحل المبياني لنظمة متراجحات خطية', fr: 'Régionnement du plan et résolution graphique de systèmes d’inéquations', weight: 2 },
              { badge: 'TICE', ar: 'البرمجة الخطية: تعظيم دالة هدف اقتصادية أو تدنية كلفة الإنتاج', fr: 'Programmation linéaire : optimisation économique', weight: 1.5 },
            ],
          },
        ],
      },
      {
        id: 'L3',
        ar: 'عموميات حول الدوال العددية',
        fr: 'Généralités sur les fonctions numériques',
        h: 10,
        w: '6 – 8',
        capacities: [
          'تحديد مجموعة تعريف دالة عددية ودراسة زوجيتها ومقارنتها مع دوال مرجعية',
          'تحديد رتابة دالة من خلال معدل التغير وإنشاء جدول تغيراتها ومطاريفها',
          'تمثيل دوال مرجعية ودوال مركبة بسيطة وقراءة معادلات ومتراجحات مبيانياً (التوازن الاقتصادي)',
        ],
        capacitiesFR: [
          'Déterminer l’ensemble de définition, la parité et comparer deux fonctions',
          'Étudier monotonie et extremums via le taux de variation',
          'Représenter des fonctions usuelles et exploiter le graphique (équilibre de marché)',
        ],
        sections: [
          {
            ar: 'I. مفاهيم أساسية والرتابة والمطاريف',
            fr: 'I. Définitions, monotonie et extremums',
            items: [
              { badge: 'تعريف', ar: 'مجموعة التعريف، التساوي، الزوجية والتماثل المبياني', fr: 'Domaine, parité et symétries graphiques', weight: 2.5 },
              { badge: 'خاصية', ar: 'الدالة المكبورة، المصغورة والمحدودة؛ الرتابة ومعدل التغير والمطاريف', fr: 'Fonctions majorées/minorées, taux de variation et extremums', weight: 3 },
            ],
          },
          {
            ar: 'II. مركب دالتين والدوال المرجعية',
            fr: 'II. Composée et fonctions de référence',
            items: [
              { badge: 'تعريف', ar: 'مركب دالتين $g\\circ f$ ورتابته', fr: 'Composée $g\\circ f$ et sens de variation', weight: 2 },
              { badge: 'تطبيق', ar: 'دراسة وتمثيل $ax^2+bx+c$ و$\\frac{ax+b}{cx+d}$ و$\\sqrt{x+a}$ في وضعيات اقتصادية', fr: 'Étude des fonctions usuelles et applications économiques', weight: 2.5 },
            ],
          },
        ],
      },
      {
        id: 'L4',
        ar: 'المتتاليات العددية',
        fr: 'Suites numériques',
        h: 10,
        w: '9 – 12',
        capacities: [
          'التعرف على متتالية معرفة بصيغة صريحة أو ترجعية ودراسة رتابتها ومحدوديتها',
          'استعمال خاصيات المتتاليات الحسابية والهندسية في حساب الحد العام والمجموع',
          'نمذجة الفوائد البسيطة والفوائد المركبة والدفعات الاقتصادية بالمتتاليات العددية',
        ],
        capacitiesFR: [
          'Étudier le sens de variation et le bornage d’une suite explicite ou récurrente',
          'Maîtriser suites arithmétiques et géométriques (terme général et somme)',
          'Modéliser intérêts simples, intérêts composés et annuités',
        ],
        sections: [
          {
            ar: 'I. عموميات حول المتتاليات',
            fr: 'I. Généralités sur les suites',
            items: [
              { badge: 'تعريف', ar: 'طرق توليد متتالية (صيغة صريحة وترجعية) والرتابة والمحدودية', fr: 'Génération, monotonie et suites bornées', weight: 2.5 },
            ],
          },
          {
            ar: 'II. المتتاليات الحسابية والهندسية والرياضيات المالية',
            fr: 'II. Suites arithmétiques, géométriques et mathématiques financières',
            items: [
              { badge: 'خاصية', ar: 'المتتالية الحسابية: الحد العام، مجموع حدود متتابعة والوسط الحسابي', fr: 'Suite arithmétique : terme général et somme', weight: 2.5 },
              { badge: 'خاصية', ar: 'المتتالية الهندسية: الحد العام ومجموع حدود متتابعة', fr: 'Suite géométrique : terme général et somme', weight: 2.5 },
              { badge: 'تطبيق', ar: 'تطبيقات مالية: الفائدة البسيطة والمركبة، القيمة المكتسبة والنمو الديموغرافي/الاقتصادي', fr: 'Intérêts simples/composés et modélisation économique', weight: 2.5 },
            ],
          },
        ],
      },
      {
        id: 'L5',
        ar: 'التعداد',
        fr: 'Dénombrement',
        h: 8,
        w: '12 – 14',
        capacities: [
          'استعمال شجرة الاختيارات والمبدأ الأساسي للتعداد وخاصيات رئيسي اتحاد مجموعتين',
          'حساب وتوظيف $n^p$ و$A_n^p$ و$n!$ و$C_n^p$ في نمذجة السحب والتوزيع',
        ],
        capacitiesFR: [
          'Appliquer arbres de choix, principe fondamental et cardinal d’une réunion',
          'Utiliser $n^p$, $A_n^p$, $n!$ et $C_n^p$ pour modéliser des tirages',
        ],
        sections: [
          {
            ar: 'I. المبدأ الأساسي للتعداد ورئيسي مجموعة منتهية',
            fr: 'I. Principe fondamental et cardinal',
            items: [
              { badge: 'نشاط بنائي', ar: 'رئيسي مجموعة منتهية، مبدأ الجمع ومبدأ الجداء وشجرة الاختيارات', fr: 'Cardinal d’un ensemble fini et principe multiplicatif', weight: 2.5 },
            ],
          },
          {
            ar: 'II. الترتيبات، التبديلات والتأليفات',
            fr: 'II. Arrangements, permutations et combinaisons',
            items: [
              { badge: 'تعريف', ar: 'الترتيبات بتكرار $n^p$، الترتيبات بدون تكرار $A_n^p$، والتبديلات $n!$', fr: 'Arrangements avec/sans répétition et permutations', weight: 2.5 },
              { badge: 'تطبيق', ar: 'التأليفات $C_n^p$ وخواصها وتمارين السحب واللجان', fr: 'Combinaisons $C_n^p$ et modélisation des tirages', weight: 3 },
            ],
          },
        ],
      },
    ],
    weeks: [
      [['L1', 4]], [['L1', 2], ['L2', 2]], [['DM1g', 0], ['L2', 4]], [['DM1c', 1], ['L2', 3]], [['L2', 2], ['DS1', 2]],
      [['DS1c', 2], ['L3', 2]], [['DM2g', 0], ['L3', 4]], [['L3', 4]], [['DM2c', 1], ['L4', 3]], [['L4', 2], ['DS2', 2]],
      [['DS2c', 2], ['L4', 2]], [['L4', 3], ['L5', 1]], [['DM3g', 0], ['L5', 4]], [['DM3c', 1], ['L5', 1], ['DS3', 2]], [['L5', 2], ['DS3c', 2]],
    ],
    evals: [
      { id: 'DM1', type: 'DM', n: 1, g: 'DM1g', c: 'DM1c', after: 'L2', ch: 'المنطق + المعادلات والمتراجحات', chFR: 'Logique & équations' },
      { id: 'DS1', type: 'DS', n: 1, g: 'DS1', c: 'DS1c', after: 'L2', ch: 'المنطق + المعادلات والنظمات والبرمجة الخطية', chFR: 'Logique, systèmes & programmation linéaire', comp: [['المنطق', 30], ['المعادلات والبرمجة الخطية', 70]] },
      { id: 'DM2', type: 'DM', n: 2, g: 'DM2g', c: 'DM2c', after: 'L3', ch: 'عموميات حول الدوال العددية', chFR: 'Généralités sur les fonctions' },
      { id: 'DS2', type: 'DS', n: 2, g: 'DS2', c: 'DS2c', after: 'L4', ch: 'عموميات الدوال + المتتاليات العددية', chFR: 'Fonctions & suites', comp: [['عموميات الدوال', 50], ['المتتاليات العددية', 50]] },
      { id: 'DM3', type: 'DM', n: 3, g: 'DM3g', c: 'DM3c', after: 'L5', ch: 'المتتاليات العددية + التعداد', chFR: 'Suites & dénombrement' },
      { id: 'DS3', type: 'DS', n: 3, g: 'DS3', c: 'DS3c', after: 'L5', ch: 'المتتاليات العددية + التعداد', chFR: 'Suites & dénombrement', comp: [['المتتاليات وتطبيقاتها المالية', 45], ['التعداد', 55]] },
    ],
  },

  // =========================================================================
  // الأولى باكالوريا علوم اقتصادية والتدبير (1BECO) — الأسدس الثاني (4 س/أسبوع)
  // =========================================================================
  '1BECO_S2': {
    key: '1BECO_S2',
    trackCode: '1BECO',
    semester: 2,
    name: 'الأولى باكالوريا علوم اقتصادية والتدبير — الأسدس الثاني',
    nameFR: '1ère Bac Sciences Économiques & Gestion — Semestre II',
    short: '1BAC ÉCO · S2',
    cover: 'السنة الأولى من سلك الباكالوريا — شعبة العلوم الاقتصادية والتدبير',
    coverFR: r`1\textsuperscript{ère} Bac Sciences Économiques et Gestion`,
    weeklyHours: 4,
    coefficient: 4,
    dsCount: 3,
    dsDurationHours: 2,
    dmCount: 3,
    file: 'cahier_textes_1BAC_ECO_S2',
    defaultClasses: ['1BAC ÉCO1', '1BAC ÉCO2'],
    diagnosticItems: [
      { id: 'D1', badge: 'تذكير', ar: 'مراجعة النظمات الخطية وعموميات الدوال (الأسدس الأول)', fr: 'Bilan S1 : systèmes et fonctions' },
    ],
    chapters: [
      {
        id: 'L1',
        ar: 'المصفوفات والنظمات الخطية',
        fr: 'Matrices et systèmes linéaires',
        h: 10,
        w: '1 – 3',
        capacities: [
          'إجراء العمليات على المصفوفات (الجمع، الضرب في عدد، جداء مصفوفتين)',
          'حساب محددة مصفوفة مربعة من الرتبة 2 و3 وتحديد مقلوب مصفوفة قابلة للقلب',
          'حل النظمات الخطية باستعمال المصفوفة المقلوبة وصيغ كرامر في مسائل التدبير والاقتصاد',
        ],
        capacitiesFR: [
          'Effectuer des opérations sur les matrices (addition, produit par un scalaire, produit matriciel)',
          'Calculer le déterminant d’ordre 2 ou 3 et déterminer l’inverse d’une matrice inversible',
          'Résoudre des systèmes linéaires à l’aide de l’inverse matriciel ou de Cramer',
        ],
        sections: [
          {
            ar: 'I. العمليات على المصفوفات',
            fr: 'I. Opérations sur les matrices',
            items: [
              { badge: 'تعريف', ar: 'مصفوفة من البعد $n\\times p$، المصفوفة المربعة، المصفوفة الواحدية والمنقولة', fr: 'Définitions, matrice carrée, identité et transposée', weight: 2 },
              { badge: 'خاصية', ar: 'جمع مصفوفتين، الجداء بعدد حقيقي، وجداء مصفوفتين (عدم التبادلية)', fr: 'Opérations et produit matriciel (non commutativité)', weight: 3 },
            ],
          },
          {
            ar: 'II. المحددة، المقلوب وحل النظمات',
            fr: 'II. Déterminant, matrice inverse et systèmes',
            items: [
              { badge: 'طريقة', ar: 'حساب محددة مصفوفة من الرتبة 2 و3 ومقلوب مصفوفة مربعة', fr: 'Déterminant (ordre 2 et 3) et matrice inverse', weight: 2.5 },
              { badge: 'تطبيق', ar: 'الكتابة المصفوفية لنظمة $AX=B$ وحل وضعيات اقتصادية (جداول المدخلات والمخرجات)', fr: 'Systèmes $AX=B$ et applications économiques', weight: 2.5 },
            ],
          },
        ],
      },
      {
        id: 'L2',
        ar: 'اللوغاريتم العشري',
        fr: 'Logarithme décimal',
        h: 6,
        w: '3 – 5',
        capacities: [
          'تعرف دالة اللوغاريتم العشري $\\log$ من خلال الدالة $x\\mapsto 10^x$ وخصائصها الجبرية',
          'حل معادلات ومتراجحات من نوع $a^x=b$ وتوظيف $\\log$ في الرياضيات المالية (تحديد عدد الدفعات / المدة)',
        ],
        capacitiesFR: [
          'Connaître la fonction $\\log$ (logarithme décimal) et ses propriétés algébriques',
          'Résoudre des équations du type $a^x=b$ et déterminer une durée en mathématiques financières',
        ],
        sections: [
          {
            ar: 'I. تعريف وخاصيات اللوغاريتم العشري',
            fr: 'I. Définition et propriétés de log',
            items: [
              { badge: 'تعريف', ar: 'اللوغاريتم العشري $\\log$، الخاصيات الجبرية واستعمال الآلة الحاسبة', fr: 'Logarithme décimal, propriétés algébriques et calculatrice', weight: 3 },
              { badge: 'تطبيق', ar: 'حل معادلات من نوع $(1+t)^n=k$ وتطبيقات الفوائد المركبة والدفعات', fr: 'Résolution d’équations financières $(1+t)^n=k$', weight: 3 },
            ],
          },
        ],
      },
      {
        id: 'L3',
        ar: 'نهايات الدوال العددية',
        fr: "Limites d'une fonction numérique",
        h: 9,
        w: '5 – 8',
        capacities: [
          'حساب نهايات الدوال الحدودية والجذرية واللاجذرية البسيطة عند $x_0$ وعند $\\pm\\infty$',
          'حساب النهاية على اليمين واليسار ورفع الأشكال غير المحددة ($\\frac{0}{0}$، $\\frac{\\infty}{\\infty}$، $+\\infty-\\infty$)',
          'تأويل النهايات هندسياً (المقاربات العمودية والأفقية)',
        ],
        capacitiesFR: [
          'Calculer les limites en $x_0$ et en $\\pm\\infty$ des fonctions polynômes, rationnelles et irrationnelles simples',
          'Lever les formes indéterminées et interpréter asymptotes verticales et horizontales',
        ],
        sections: [
          {
            ar: 'I. النهايات الاعتيادية والعمليات',
            fr: 'I. Limites usuelles et opérations',
            items: [
              { badge: 'تعريف', ar: 'النهاية عند نقطة وعند $\\pm\\infty$، النهاية على اليمين وعلى اليسار', fr: 'Limite en $x_0$, à droite/à gauche et en $\\pm\\infty$', weight: 3 },
              { badge: 'خاصية', ar: 'العمليات على النهايات، نهايات الحدوديات والدوال الجذرية عند $\\pm\\infty$', fr: 'Opérations et limites des polynômes/rationnelles', weight: 3 },
              { badge: 'طريقة', ar: 'رفع الأشكال غير المحددة (التعميل، المرافق) والمقاربات الأفقية والعمودية', fr: 'Levée des formes indéterminées et asymptotes', weight: 3 },
            ],
          },
        ],
      },
      {
        id: 'L4',
        ar: 'الاشتقاق ودراسة الدوال وتمثيلها',
        fr: 'Dérivation et étude de fonctions',
        h: 16,
        w: '8 – 13',
        capacities: [
          'حساب العدد المشتق، معادلة المماس، الدالة المشتقة والعمليات على الدوال المشتقة',
          'دراسة تغيرات دالة، المطاريف، الفروع اللانهائية (المقارب المائل والاتجاهات المقاربة) والتمثيل المبياني',
          'تطبيق الاشتقاق في الاقتصاد: الكلفة الحدية، الإيراد الحدي، وتعظيم الربح أو تدنية الكلفة المتوسطة',
        ],
        capacitiesFR: [
          'Calculer le nombre dérivé, la tangente et la fonction dérivée',
          'Étudier les variations, extremums, branches infinies et tracer la courbe représentative',
          'Modéliser des problèmes économiques (coût marginal, coût moyen minimal, profit maximal)',
        ],
        sections: [
          {
            ar: 'I. قابلية الاشتقاق والدالة المشتقة',
            fr: 'I. Dérivabilité et fonction dérivée',
            items: [
              { badge: 'تعريف', ar: 'قابلية الاشتقاق في نقطة، العدد المشتق والتأويل الهندسي (المماس)', fr: 'Dérivabilité en $x_0$ et tangente', weight: 3 },
              { badge: 'خاصية', ar: 'مشتقات الدوال الاعتيادية والعمليات على المشتقات ($u+v$, $uv$, $u/v$, $u^n$, $\\sqrt{u}$)', fr: 'Dérivées usuelles et opérations', weight: 3.5 },
            ],
          },
          {
            ar: 'II. تطبيقات الاشتقاق ودراسة الدوال والاقتصاد',
            fr: 'II. Étude de fonctions et applications économiques',
            items: [
              { badge: 'مبرهنة', ar: 'إشارة $f\'(x)$ والرتابة والمطاريف وجدول التغيرات', fr: 'Signe de $f\'$, monotonie et extremums', weight: 3 },
              { badge: 'طريقة', ar: 'الفروع اللانهائية، المقارب المائل، ونقط الانعطاف (إشارة $f\'\'$)', fr: 'Branches infinies, asymptote oblique et inflexion', weight: 3 },
              { badge: 'تطبيق', ar: 'الدراسة الكاملة لدوال وتطبيقات اقتصادية (الكلفة الحدية وتعظيم الربح)', fr: 'Études complètes et optimisation économique (coût marginal)', weight: 3.5 },
            ],
          },
        ],
      },
    ],
    weeks: [
      [['L1', 4]], [['L1', 4]], [['DM1g', 0], ['L1', 2], ['L2', 2]], [['DM1c', 1], ['L2', 3]], [['L2', 1], ['DS1', 2], ['L3', 1]],
      [['DS1c', 2], ['L3', 2]], [['DM2g', 0], ['L3', 4]], [['L3', 2], ['L4', 2]], [['DM2c', 1], ['L4', 3]], [['L4', 2], ['DS2', 2]],
      [['DS2c', 2], ['L4', 2]], [['DM3g', 0], ['L4', 4]], [['DM3c', 1], ['L4', 1], ['DS3', 2]], [['L4', 2], ['DS3c', 2]],
    ],
    evals: [
      { id: 'DM1', type: 'DM', n: 1, g: 'DM1g', c: 'DM1c', after: 'L1', ch: 'المصفوفات والنظمات', chFR: 'Matrices & systèmes' },
      { id: 'DS1', type: 'DS', n: 1, g: 'DS1', c: 'DS1c', after: 'L2', ch: 'المصفوفات والنظمات + اللوغاريتم العشري', chFR: 'Matrices & logarithme décimal', comp: [['المصفوفات والنظمات', 65], ['اللوغاريتم العشري', 35]] },
      { id: 'DM2', type: 'DM', n: 2, g: 'DM2g', c: 'DM2c', after: 'L3', ch: 'نهايات الدوال العددية', chFR: 'Limites de fonctions' },
      { id: 'DS2', type: 'DS', n: 2, g: 'DS2', c: 'DS2c', after: 'L3', ch: 'نهايات الدوال + مدخل الاشتقاق', chFR: 'Limites & dérivation', comp: [['النهايات والمقاربات', 60], ['الاشتقاق والمماس', 40]] },
      { id: 'DM3', type: 'DM', n: 3, g: 'DM3g', c: 'DM3c', after: 'L4', ch: 'الاشتقاق ودراسة الدوال', chFR: 'Dérivation & étude de fonctions' },
      { id: 'DS3', type: 'DS', n: 3, g: 'DS3', c: 'DS3c', after: 'L4', ch: 'الاشتقاق ودراسة الدوال وتطبيقات اقتصادية', chFR: 'Étude complète de fonctions', comp: [['المشتقة والتغيرات', 45], ['دراسة شاملة واقتصاد', 55]] },
    ],
  },
};
