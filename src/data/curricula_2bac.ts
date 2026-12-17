import type { DiagnosticItemRaw, LevelCurriculum } from '../types';

const r = String.raw;

export const BASE_DIAG_COMMON: DiagnosticItemRaw[] = [
  {
    id: 'D1',
    badge: 'استقبال',
    ar: 'تعارف، تقديم المنهاج السنوي، وميثاق القسم والتقويم',
    fr: "Prise de contact, présentation du programme et modalités d'évaluation",
  },
  {
    id: 'D2',
    badge: 'رائز',
    ar: 'تمرير رائز التقويم التشخيصي للمكتسبات القبلية',
    fr: 'Passation du test diagnostique des prérequis',
  },
  {
    id: 'D3',
    badge: 'تصحيح',
    ar: 'تصحيح جماعي للرائز وتفييء المتعلمين حسب التعثرات',
    fr: 'Correction collective et catégorisation des difficultés',
  },
];

export const CURRICULA_2BAC: Record<string, LevelCurriculum> = {
  // =========================================================================
  // 2BAC SCIENCES EXPÉRIMENTALES — SEMESTRE 1 (60h + 15h = 75h, 15 semaines)
  // =========================================================================
  '2BSE_S1': {
    key: '2BSE_S1',
    legacyKey: 'cdt-2bacse-s1-v1',
    trackCode: '2BSE',
    semester: 1,
    name: 'الثانية باكالوريا علوم تجريبية — الأسدس الأول',
    nameFR: '2ème Bac Sciences Expérimentales — Semestre I',
    short: '2BAC SE · S1',
    cover: 'السنة الثانية من سلك الباكالوريا — مسلك العلوم التجريبية',
    coverFR: r`2\textsuperscript{ème} Bac Sc. Exp.`,
    weeklyHours: 5,
    file: 'cahier_textes_2BAC_SE_S1',
    defaultClasses: ['2BAC PC1', '2BAC SVT2'],
    diagnosticItems: [
      ...BASE_DIAG_COMMON,
      { id: 'D4', badge: 'دعم 1', ar: 'الحساب الجبري، التعميل، وحل المعادلات والمتراجحات', fr: 'Calcul algébrique, factorisation, équations et inéquations' },
      { id: 'D5', badge: 'دعم 2', ar: 'عموميات حول الدوال العددية، النهايات والاشتقاق (السنة الأولى)', fr: 'Généralités sur les fonctions, limites et dérivation (1ère année)' },
      { id: 'D6', badge: 'دعم 3', ar: 'المتتاليات العددية، الاستدلال بالترجع، والحساب المثلثي', fr: 'Suites numériques, raisonnement par récurrence et trigonométrie' },
      { id: 'D7', badge: 'دعم 4', ar: 'الحساب المتجهي والهندسة التحليلية في المستوى (تمهيدا للأعداد العقدية)', fr: 'Calcul vectoriel et géométrie analytique du plan' },
    ],
    chapters: [
      {
        id: 'L1',
        ar: 'النهايات والاتصال',
        fr: 'Limites et Continuité',
        h: 15,
        w: '1 – 3',
        capacities: [
          'دراسة اتصال دالة في نقطة وعلى مجال باستعمال حساب النهايات والعمليات والتركيب',
          'تحديد صورة قطعة أو مجال بدالة متصلة أو بدالة متصلة ورتيبة قطعا',
          'تطبيق مبرهنة القيم الوسيطية لإثبات وجود ووحدانية حل معادلة وتأطيره بالتفرع الثنائي',
          'تحديد الدالة العكسية لدالة متصلة ورتيبة قطعا وحساب نهايات وحل معادلات تتضمن جذورا من الرتبة n',
        ],
        capacitiesFR: [
          'Étudier la continuité en un point et sur un intervalle (opérations et composition)',
          "Déterminer l'image d'un segment ou intervalle par une fonction continue",
          'Appliquer le T.V.I. et la méthode de dichotomie pour encadrer une solution',
          'Déterminer la bijection réciproque et calculer des limites avec racines n-ièmes',
        ],
        sections: [
          {
            ar: 'I. الاتصال في نقطة والاتصال على مجال',
            fr: 'I. Continuité en un point et sur un intervalle',
            items: [
              { badge: 'تذكير', ar: 'تذكير حول حساب النهايات (النهايات الاعتيادية، الأشكال غير المحددة والعمليات)', fr: 'Rappels sur les limites usuelles, formes indéterminées et opérations', weight: 1.5 },
              { badge: 'نشاط بنائي', ar: 'نشاط تمهيدي: مقاربة مبيانية لمفهوم الاتصال في نقطة', fr: 'Activité : approche graphique de la continuité en un point', weight: 0.5 },
              { badge: 'تعريف', ar: r`الاتصال في نقطة $x_0$ : $\lim_{x\to x_0} f(x)=f(x_0)$ — أمثلة وأمثلة مضادة`, fr: r`Continuité en $x_0$ — exemples et contre-exemples`, weight: 1 },
              { badge: 'خاصية', ar: 'الاتصال على اليمين وعلى اليسار في نقطة', fr: r`Continuité à droite et à gauche en $x_0$`, weight: 1 },
              { badge: 'تطبيق', ar: 'دراسة اتصال دالة معرفة بأجزاء عند نقطة الربط', fr: 'Application : fonction définie par morceaux', weight: 1 },
              { badge: 'تعريف', ar: 'الاتصال على مجال — قصور دالة — اتصال الدوال الاعتيادية', fr: 'Continuité sur un intervalle, restriction, fonctions usuelles', weight: 1 },
              { badge: 'خاصية', ar: 'العمليات على الدوال المتصلة', fr: r`Opérations : $f+g$, $fg$, $\frac{f}{g}$, $|f|$`, weight: 1 },
              { badge: 'خاصية', ar: 'اتصال مركب دالتين ونهاية مركب دالتين', fr: r`Continuité et limite de $g\circ f$`, weight: 1 },
            ],
          },
          {
            ar: 'II. صورة مجال ومبرهنة القيم الوسيطية',
            fr: "II. Image d'un intervalle et T.V.I.",
            items: [
              { badge: 'خاصية', ar: 'صورة قطعة ومجال بدالة متصلة، وبدالة متصلة ورتيبة قطعا', fr: "Image d'un segment / intervalle par une fonction continue", weight: 1.5 },
              { badge: 'مبرهنة', ar: r`مبرهنة القيم الوسيطية ونتائجها على المعادلة $f(x)=0$ (الوجود والوحدانية)`, fr: r`T.V.I. : existence et unicité d'une solution de $f(x)=0$`, weight: 1.5 },
              { badge: 'طريقة', ar: 'طريقة التفرع الثنائي لتأطير حل معادلة وتوظيف الحاسبة/المجدول', fr: r`Méthode de dichotomie pour encadrer $\alpha$`, weight: 1 },
            ],
          },
          {
            ar: r`III. الدالة العكسية ودالة الجذر من الرتبة $n$`,
            fr: r`III. Fonction réciproque et racine $n$-ième`,
            items: [
              { badge: 'مبرهنة', ar: 'الدالة العكسية لدالة متصلة ورتيبة قطعا: اتصالها، رتابتها، والتماثل المبياني', fr: r`Bijection réciproque $f^{-1}$ : continuité, monotonie, symétrie`, weight: 1.5 },
              { badge: 'تعريف', ar: r`دالة الجذر من الرتبة $n$ وخاصياتها، والعمليات على الجذور`, fr: r`Fonction $\sqrt[n]{x}$, propriétés et opérations`, weight: 1 },
              { badge: 'خاصية', ar: r`اتصال ونهاية الدالة $x\mapsto\sqrt[n]{u(x)}$`, fr: r`Continuité et limite de $\sqrt[n]{u}$`, weight: 1 },
              { badge: 'تعريف', ar: 'القوة الجذرية لعدد حقيقي موجب قطعا وخاصياتها', fr: "Puissances rationnelles d'un réel strictement positif", weight: 0.75 },
              { badge: 'تطبيق', ar: r`حساب نهايات وحل معادلات ومتراجحات تتضمن جذورا من الرتبة $n$`, fr: 'Applications : limites, équations et inéquations', weight: 1.75 },
            ],
          },
        ],
      },
      {
        id: 'L2',
        ar: 'الاشتقاق',
        fr: 'Dérivation',
        h: 7,
        w: '4 – 5',
        capacities: [
          'دراسة قابلية اشتقاق دالة في نقطة وعلى اليمين واليسار وتأويلها هندسيا (مماس، نصف مماس، نقطة مزواة)',
          'حساب مشتقة مركب دالتين ومشتقة الدالة العكسية ومشتقات الجذور النونية والقوى الجذرية',
        ],
        capacitiesFR: [
          'Étudier la dérivabilité en un point et interpréter géométriquement (tangentes, demi-tangentes)',
          "Calculer la dérivée d'une composée, d'une réciproque et des puissances rationnelles",
        ],
        sections: [
          {
            ar: 'I. الاشتقاق في نقطة',
            fr: 'I. Dérivabilité en un point',
            items: [
              { badge: 'نشاط بنائي', ar: 'نشاط تمهيدي: مقاربة عددية وهندسية لمفهوم العدد المشتق والمماس', fr: 'Activité : approche numérique et géométrique du nombre dérivé et de la tangente', weight: 0.5 },
              { badge: 'تذكير', ar: 'الاشتقاق في نقطة والتأويل الهندسي: معادلة المماس والتقريب التآلفي', fr: r`Dérivabilité en $x_0$, tangente et approximation affine`, weight: 1 },
              { badge: 'تعريف', ar: 'الاشتقاق على اليمين وعلى اليسار — نصف المماس (الأفقي، المائل والعمودي)', fr: 'Dérivabilité à droite / à gauche — demi-tangentes', weight: 1 },
              { badge: 'خاصية', ar: 'كل دالة قابلة للاشتقاق في نقطة متصلة فيها — مثال مضاد ($|x|$ أو $\\sqrt{x}$)', fr: 'Dérivabilité implique continuité — contre-exemple', weight: 0.5 },
            ],
          },
          {
            ar: 'II. الاشتقاق على مجال',
            fr: 'II. Dérivabilité sur un intervalle',
            items: [
              { badge: 'خاصية', ar: 'الدالة المشتقة، العمليات، ومشتقات الدوال الاعتيادية', fr: 'Fonction dérivée, opérations et dérivées usuelles', weight: 1 },
              { badge: 'مبرهنة', ar: r`مشتقة مركب دالتين $(g\circ f)'$`, fr: "Dérivée d'une fonction composée", weight: 1 },
              { badge: 'مبرهنة', ar: r`قابلية اشتقاق الدالة العكسية ومشتقتها $(f^{-1})'$`, fr: 'Dérivabilité et dérivée de la fonction réciproque', weight: 1 },
              { badge: 'تطبيق', ar: r`مشتقة الدالة $\sqrt[n]{u}$ والدالة $u^r$ ($r\in\mathbb{Q}^*$)`, fr: r`Dérivée de $\sqrt[n]{u}$ et de $u^r$`, weight: 1 },
              { badge: 'تعريف', ar: 'المشتقة الثانية والمشتقات المتتالية', fr: 'Dérivée seconde et dérivées successives', weight: 0.5 },
            ],
          },
        ],
      },
      {
        id: 'L3',
        ar: 'دراسة الدوال',
        fr: 'Étude des Fonctions',
        h: 6,
        w: '6 – 7',
        capacities: [
          'تحديد رتابة دالة ومطاريفها وتقعر منحناها ونقط الانعطاف باستعمال المشتقة الأولى والثانية',
          'تحديد الفروع اللانهائية وعناصر التماثل وإنشاء المنحنى واستغلاله مبيانيا (مع توظيف GeoGebra)',
        ],
        capacitiesFR: [
          'Déterminer variations, extremums, concavité et points d’inflexion',
          'Étudier branches infinies, symétries et résoudre graphiquement',
        ],
        sections: [
          {
            ar: 'I. تطبيقات الاشتقاق',
            fr: 'I. Applications de la dérivation',
            items: [
              { badge: 'نشاط بنائي', ar: 'نشاط تمهيدي: العلاقة بين إشارة المشتقة الثانية وتقعر منحنى دالة', fr: 'Activité : signe de la dérivée seconde et concavité d’une courbe', weight: 0.5 },
              { badge: 'مبرهنة', ar: 'رتابة دالة قابلة للاشتقاق على مجال، ومطاريفها', fr: 'Sens de variation et extremums', weight: 0.75 },
              { badge: 'تعريف', ar: r`تقعر وتحدب منحنى ونقطة الانعطاف باستعمال $f''$`, fr: "Concavité, convexité et point d'inflexion", weight: 0.75 },
            ],
          },
          {
            ar: 'II. الفروع اللانهائية وعناصر التماثل',
            fr: 'II. Branches infinies et éléments de symétrie',
            items: [
              { badge: 'طريقة', ar: 'المقاربات الأفقية والعمودية والمائلة، والاتجاهات المقاربة (فروع شلجمية)', fr: 'Asymptotes et branches paraboliques', weight: 1 },
              { badge: 'خاصية', ar: 'محور تماثل ومركز تماثل منحنى دالة', fr: "Axe et centre de symétrie d'une courbe", weight: 0.5 },
              { badge: 'طريقة', ar: 'الوضع النسبي لمنحنى ومستقيم أو منحنيين', fr: "Position relative d'une courbe et d'une droite", weight: 0.5 },
            ],
          },
          {
            ar: 'III. دراسة دوال وتمثيلها المبياني',
            fr: 'III. Étude et représentation graphique',
            items: [
              { badge: 'تطبيق', ar: 'دراسة شاملة لدوال حدودية وجذرية ولاجذرية ومثلثية وتمثيلها', fr: 'Étude complète de fonctions usuelles et irrationnelles', weight: 1.5 },
              { badge: 'TICE', ar: 'استغلال المنحنى (وبرنام GeoGebra) لحل معادلات ومتراجحات مبيانيا', fr: 'Résolution graphique et vérification par GeoGebra', weight: 1 },
            ],
          },
        ],
      },
      {
        id: 'L4',
        ar: 'المتتاليات العددية',
        fr: 'Suites Numériques',
        h: 10,
        w: '7 – 8',
        capacities: [
          'استعمال الاستدلال بالترجع ومصاديق التقارب (المتتاليات الرتيبة والمحدودة، المقارنة والتأطير) لحساب نهاية متتالية',
          'دراسة متتاليات ترجعية من نوع u_{n+1}=f(u_n) وتحديد نهايتها باستعمال الاتصال والمتتالية المساعدة',
        ],
        capacitiesFR: [
          'Utiliser récurrence et critères de convergence (monotonie/bornes, comparaison, encadrement)',
          'Étudier les suites récurrentes u_{n+1}=f(u_n) et suites auxiliaires',
        ],
        sections: [
          {
            ar: 'I. تذكير',
            fr: 'I. Rappels',
            items: [
              { badge: 'تذكير', ar: 'الاستدلال بالترجع، المتتاليات المكبورة والمصغورة والمحدودة، والرتابة', fr: 'Récurrence, suites bornées et monotonie', weight: 1 },
              { badge: 'تذكير', ar: 'المتتاليات الحسابية والهندسية: الحد العام ومجموع حدود متتابعة', fr: 'Suites arithmétiques et géométriques : terme général et somme', weight: 1 },
            ],
          },
          {
            ar: 'II. نهاية متتالية عددية',
            fr: "II. Limite d'une suite numérique",
            items: [
              { badge: 'نشاط بنائي', ar: 'نشاط تمهيدي: مقاربة حدسية وعددية لتقارب متتالية', fr: 'Activité : approche numérique de la convergence', weight: 0.75 },
              { badge: 'تعريف', ar: 'المتتالية المتقاربة والمتتالية المتباعدة', fr: 'Suite convergente, suite divergente', weight: 1 },
              { badge: 'خاصية', ar: r`نهايات المتتاليات المرجعية: $n^r$ ($r\in\mathbb{Q}^*$) و $q^n$ حسب قيم $q$`, fr: r`Limites de référence : $n^r$ et $q^n$`, weight: 1.25 },
              { badge: 'خاصية', ar: 'العمليات على النهايات ومصاديق التقارب (المقارنة والتأطير)', fr: 'Opérations sur les limites, comparaison et encadrement', weight: 1.5 },
              { badge: 'مبرهنة', ar: 'تقارب كل متتالية تزايدية ومكبورة أو تناقصية ومصغورة', fr: 'Convergence des suites monotones bornées', weight: 1 },
            ],
          },
          {
            ar: r`III. المتتاليات من نوع $v_n=f(u_n)$ و $u_{n+1}=f(u_n)$`,
            fr: r`III. Suites $f(u_n)$ et suites récurrentes`,
            items: [
              { badge: 'خاصية', ar: r`نهاية المتتالية $v_n=f(u_n)$ حيث $f$ متصلة`, fr: r`Limite de $f(u_n)$ pour $f$ continue`, weight: 1 },
              { badge: 'مبرهنة', ar: r`المتتالية $u_{n+1}=f(u_n)$: إذا تقاربت نحو $\ell$ فإن $f(\ell)=\ell$`, fr: r`Suites récurrentes : la limite vérifie $f(\ell)=\ell$`, weight: 1.25 },
              { badge: 'تطبيق', ar: 'دراسة متتاليات ترجعية باستعمال متتالية مساعدة (نماذج وطنية)', fr: "Étude de suites récurrentes à l'aide d'une suite auxiliaire", weight: 2 },
            ],
          },
        ],
      },
      {
        id: 'L5',
        ar: 'الدوال الأصلية',
        fr: 'Fonctions Primitives',
        h: 2,
        w: '9',
        capacities: [
          'تحديد الدوال الأصلية للدوال الاعتيادية والأشكال المركبة على مجال',
          'تحديد الدالة الأصلية التي تحقق شرطا بدئيا معطى',
        ],
        capacitiesFR: [
          'Déterminer les primitives des fonctions usuelles et composées',
          'Déterminer la primitive vérifiant une condition initiale',
        ],
        sections: [
          {
            ar: 'I. تعريف وخاصيات',
            fr: 'I. Définition et propriétés',
            items: [
              { badge: 'نشاط بنائي', ar: 'نشاط تمهيدي: البحث عن دالة مشتقتها دالة معلومة وعدد الحلول الممكنة', fr: 'Activité : recherche d’une fonction de dérivée donnée', weight: 0.5 },
              { badge: 'تعريف', ar: 'الدالة الأصلية لدالة على مجال، ووجودها لكل دالة متصلة', fr: 'Primitive sur un intervalle — existence', weight: 0.5 },
              { badge: 'خاصية', ar: r`مجموعة الدوال الأصلية $F+c$، والدالة الأصلية التي تحقق $F(x_0)=y_0$`, fr: 'Ensemble des primitives et condition initiale', weight: 0.5 },
            ],
          },
          {
            ar: 'II. العمليات والجدول',
            fr: 'II. Opérations et tableau',
            items: [
              { badge: 'خاصية', ar: r`الدالة الأصلية لـ $f+g$ و $\lambda f$، وجدول الدوال الأصلية الاعتيادية`, fr: 'Linéarité et tableau des primitives usuelles', weight: 0.5 },
              { badge: 'تطبيق', ar: r`الأشكال المركبة: $u'u^r$، $\frac{u'}{u^2}$، $\frac{u'}{\sqrt{u}}$، $u'\cdot(v'\circ u)$`, fr: 'Formes composées usuelles', weight: 0.75 },
            ],
          },
        ],
      },
      {
        id: 'L6',
        ar: 'الدوال اللوغاريتمية',
        fr: 'Fonctions Logarithmiques',
        h: 10,
        w: '9 – 11',
        capacities: [
          'التمكن من الحساب الجبري على اللوغاريتم وحل معادلات ومتراجحات ونظمات لوغاريتمية',
          'توظيف النهايات الاعتيادية ودراسة دوال لوغاريتمية وتمثيلها المبياني وتحديد الدوال الأصلية لـ u\'/u',
        ],
        capacitiesFR: [
          'Maîtriser le calcul logarithmique, équations et inéquations',
          "Étudier des fonctions comportant ln et déterminer les primitives de u'/u",
        ],
        sections: [
          {
            ar: 'I. دالة اللوغاريتم النبيري',
            fr: 'I. Fonction logarithme népérien',
            items: [
              { badge: 'نشاط بنائي', ar: r`نشاط تمهيدي: تحويل الجداء إلى مجموع ومقاربة الدالة الأصلية لـ $x\mapsto\frac{1}{x}$`, fr: r`Activité : transformation produit-somme et primitive de $x\mapsto\frac{1}{x}$`, weight: 0.5 },
              { badge: 'تعريف', ar: r`$\ln$ هي الدالة الأصلية لـ $x\mapsto\frac{1}{x}$ على $]0,+\infty[$ التي تنعدم في 1`, fr: r`Définition de $\ln$`, weight: 1 },
              { badge: 'خاصية', ar: r`الخاصيات الجبرية: $\ln(ab)$، $\ln\frac{a}{b}$، $\ln(a^r)$ — العدد $e$`, fr: 'Propriétés algébriques — le nombre e', weight: 1.5 },
              { badge: 'طريقة', ar: r`حل معادلات ومتراجحات ونظمات تتضمن $\ln$`, fr: 'Équations, inéquations et systèmes', weight: 1.5 },
            ],
          },
          {
            ar: r`II. دراسة الدالة $\ln$`,
            fr: r`II. Étude de la fonction $\ln$`,
            items: [
              { badge: 'خاصية', ar: r`النهايات الاعتيادية: $\lim_{x\to 0^+}x\ln x$، $\lim_{x\to+\infty}\frac{\ln x}{x}$، $\lim_{x\to 0}\frac{\ln(1+x)}{x}$`, fr: 'Limites usuelles de ln', weight: 1.5 },
              { badge: 'تطبيق', ar: r`التغيرات والفروع اللانهائية والتمثيل المبياني للدالة $\ln$`, fr: r`Variations, branches infinies et courbe de $\ln$`, weight: 1 },
              { badge: 'خاصية', ar: r`مشتقة $\ln|u|$ والدوال الأصلية لدالة من الشكل $\frac{u'}{u}$`, fr: r`Dérivée de $\ln|u|$ et primitives de $\frac{u'}{u}$`, weight: 1.25 },
              { badge: 'تطبيق', ar: 'دراسة دوال لوغاريتمية وتمثيلها المبياني (مسائل توليفية)', fr: 'Étude complète de fonctions logarithmiques', weight: 2 },
            ],
          },
          {
            ar: r`III. دالة اللوغاريتم للأساس $a$`,
            fr: r`III. Logarithme de base $a$`,
            items: [
              { badge: 'تعريف', ar: r`الدالة $\log_a$ واللوغاريتم العشري $\log$، وخاصياتهما وتطبيقاتهما`, fr: r`Fonction $\log_a$ et logarithme décimal`, weight: 1 },
            ],
          },
        ],
      },
      {
        id: 'L7',
        ar: 'الأعداد العقدية (الجزء الأول)',
        fr: 'Nombres Complexes (Partie 1)',
        h: 10,
        w: '13 – 15',
        capacities: [
          'التمكن من الحساب الجبري في مجموعة الأعداد العقدية وتحديد المرافق والمعيار والعمدة والشكل المثلثي',
          'ترجمة المفاهيم الهندسية (المسافة، قياس زاوية، الاستقامية، التعامد، طبيعة مثلث، التداور) بالأعداد العقدية',
        ],
        capacitiesFR: [
          'Maîtriser la forme algébrique, le conjugué, le module, l’argument et la forme trigonométrique dans C',
          'Traduire les configurations géométriques (distances, angles, alignement, orthogonalité, cocyclicité) en complexes',
        ],
        sections: [
          {
            ar: 'I. الشكل الجبري والتمثيل الهندسي',
            fr: 'I. Forme algébrique et représentation géométrique',
            items: [
              { badge: 'نشاط بنائي', ar: r`نشاط تمهيدي: عدم كفاية $\mathbb{R}$ لحل المعادلة $x^2+1=0$ وتقديم العدد التخيلي $i$`, fr: r`Activité : introduction du nombre imaginaire $i$ et de $\mathbb{C}$`, weight: 0.5 },
              { badge: 'تعريف', ar: r`المجموعة $\mathbb{C}$، الشكل الجبري، الجزء الحقيقي والتخيلي، تساوي عددين عقديين`, fr: r`L'ensemble $\mathbb{C}$, forme algébrique, égalité`, weight: 1 },
              { badge: 'تعريف', ar: 'التمثيل الهندسي: لحق نقطة، لحق متجهة، لحق منتصف قطعة ومرجح نقطتين', fr: "Affixe d'un point, d'un vecteur, du milieu et d'un barycentre", weight: 1 },
              { badge: 'خاصية', ar: r`العمليات في $\mathbb{C}$ وتأويلها الهندسي، وشرط استقامية ثلاث نقط`, fr: 'Opérations, interprétation géométrique, alignement', weight: 1.25 },
            ],
          },
          {
            ar: 'II. المرافق والمعيار',
            fr: 'II. Conjugué et module',
            items: [
              { badge: 'خاصية', ar: 'مرافق عدد عقدي وخاصياته الجبرية والهندسية (تحديد عدد حقيقي أو تخيلي صرف)', fr: 'Conjugué et propriétés algébriques et géométriques', weight: 1.25 },
              { badge: 'خاصية', ar: r`معيار عدد عقدي وخاصياته، والمسافة $AB=|z_B-z_A|$ ومجموعات نقط`, fr: 'Module, propriétés, distance AB et ensembles de points', weight: 1.5 },
            ],
          },
          {
            ar: 'III. عمدة عدد عقدي والشكل المثلثي والتأويل الهندسي',
            fr: 'III. Argument, forme trigonométrique et interprétation géométrique',
            items: [
              { badge: 'تعريف', ar: 'عمدة عدد عقدي غير منعدم، والشكل المثلثي والانتقال بين الشكلين الجبري والمثلثي', fr: 'Argument et forme trigonométrique', weight: 1.5 },
              { badge: 'خاصية', ar: r`عمدة جداء وخارج وقوة، وقياس زاوية متجهتين $(\overrightarrow{AB},\overrightarrow{AC})\equiv\arg\!\left(\frac{z_C-z_A}{z_B-z_A}\right)[2\pi]$`, fr: 'Opérations sur les arguments et mesure d’un angle orienté', weight: 1.25 },
              { badge: 'تطبيق', ar: r`التأويل الهندسي لـ $\frac{z_C-z_A}{z_B-z_A}$: الاستقامية، التعامد، طبيعة مثلث، وتداور أربع نقط`, fr: r`Interprétation de $\frac{c-a}{b-a}$ : alignement, orthogonalité, nature d'un triangle, cocyclicité`, weight: 1.25 },
            ],
          },
        ],
      },
    ],
    weeks: [
      [['L1', 5]], [['L1', 5]], [['DM1g', 0], ['L1', 5]], [['DM1c', 1], ['L2', 4]], [['L2', 3], ['DS1', 2]],
      [['DS1c', 2], ['L3', 3]], [['DM2g', 0], ['L3', 3], ['L4', 2]], [['L4', 5]], [['DM2c', 1], ['L4', 3], ['L5', 1]], [['L5', 1], ['L6', 4]],
      [['L6', 3], ['DS2', 2]], [['DS2c', 2], ['L6', 3]], [['DM3g', 0], ['L7', 5]], [['DM3c', 1], ['L7', 2], ['DS3', 2]], [['L7', 3], ['DS3c', 2]],
    ],
    evals: [
      { id: 'DM1', type: 'DM', n: 1, g: 'DM1g', c: 'DM1c', after: 'L1', ch: 'النهايات والاتصال', chFR: 'Limites et continuité' },
      { id: 'DS1', type: 'DS', n: 1, g: 'DS1', c: 'DS1c', after: 'L2', ch: 'النهايات والاتصال + الاشتقاق', chFR: 'Limites, continuité & dérivation', comp: [['النهايات والاتصال', 50], ['الاشتقاق', 50]] },
      { id: 'DM2', type: 'DM', n: 2, g: 'DM2g', c: 'DM2c', after: 'L4', ch: 'دراسة الدوال + المتتاليات العددية', chFR: 'Étude des fonctions & suites' },
      { id: 'DS2', type: 'DS', n: 2, g: 'DS2', c: 'DS2c', after: 'L6', ch: 'دراسة الدوال + المتتاليات العددية + الدوال الأصلية', chFR: 'Étude des fonctions, suites & primitives', comp: [['دراسة الدوال', 40], ['المتتاليات العددية', 45], ['الدوال الأصلية', 15]] },
      { id: 'DM3', type: 'DM', n: 3, g: 'DM3g', c: 'DM3c', after: 'L7', ch: 'الدوال اللوغاريتمية + الأعداد العقدية (الجزء الأول)', chFR: 'Logarithmes & nombres complexes (Partie 1)' },
      { id: 'DS3', type: 'DS', n: 3, g: 'DS3', c: 'DS3c', after: 'L7', ch: 'الدوال اللوغاريتمية + الأعداد العقدية (الجزء الأول)', chFR: 'Logarithmes & nombres complexes (Partie 1)', comp: [['الدوال اللوغاريتمية', 45], ['الأعداد العقدية (الجزء الأول)', 55]] },
    ],
  },

  // =========================================================================
  // 2BAC SCIENCES EXPÉRIMENTALES — SEMESTRE 2 (60h + 15h = 75h, 15 semaines)
  // =========================================================================
  '2BSE_S2': {
    key: '2BSE_S2',
    trackCode: '2BSE',
    semester: 2,
    name: 'الثانية باكالوريا علوم تجريبية — الأسدس الثاني',
    nameFR: '2ème Bac Sciences Expérimentales — Semestre II',
    short: '2BAC SE · S2',
    cover: 'السنة الثانية من سلك الباكالوريا — مسلك العلوم التجريبية',
    coverFR: r`2\textsuperscript{ème} Bac Sc. Exp.`,
    weeklyHours: 5,
    file: 'cahier_textes_2BAC_SE_S2',
    defaultClasses: ['2BAC PC1', '2BAC SVT2'],
    diagnosticItems: [
      { id: 'D1', badge: 'حصيلة', ar: 'حصيلة الأسدس الأول وتشخيص الصعوبات الممتدة في التحليل والعقدية', fr: 'Bilan du S1 et diagnostic des difficultés persistantes' },
      { id: 'D2', badge: 'دعم 1', ar: 'مراجعة الدوال اللوغاريتمية والدوال الأصلية (تمهيدا للدوال الأسية والتكامل)', fr: 'Révision logarithmes et primitives' },
      { id: 'D3', badge: 'دعم 2', ar: 'تذكير بالهندسة الفضائية للأولى باك (المتجهات، استوائية، مستقيم ومستوى)', fr: 'Rappels de géométrie dans l’espace (1BAC)' },
    ],
    chapters: [
      {
        id: 'L1',
        ar: 'الدوال الأسية',
        fr: 'Fonctions Exponentielles',
        h: 10,
        w: '1 – 2',
        capacities: [
          'التمكن من الحساب الجبري على الدالة الأسية وحل معادلات ومتراجحات ونظمات أسية',
          'توظيف النهايات الاعتيادية (التزايدات المقارنة) ودراسة دوال أسية وتمثيلها المبياني',
          'حساب مشتقة e^u وتحديد الدوال الأصلية لدالة من الشكل u\'e^u والتعرف على الدالة الأسية للأساس a',
        ],
        capacitiesFR: [
          'Résoudre équations, inéquations et systèmes comportant exp',
          'Utiliser les limites usuelles (croissances comparées) et étudier des fonctions exponentielles',
          "Déterminer les primitives de u'e^u et étudier x ↦ a^x",
        ],
        sections: [
          {
            ar: 'I. الدالة الأسية النبيرية وخاصياتها الجبرية',
            fr: 'I. Fonction exponentielle népérienne et propriétés algébriques',
            items: [
              { badge: 'نشاط بنائي', ar: r`نشاط تمهيدي: وجود ووحدانية الدالة العكسية لـ $\ln$ على $\mathbb{R}$`, fr: r`Activité : bijection réciproque de $\ln$`, weight: 0.75 },
              { badge: 'تعريف', ar: r`تعريف الدالة $\exp$، الترميز $e^x$، الإشارة والرتابة والمنحنى`, fr: r`Définition de $\exp$, notation $e^x$, signe et monotonie`, weight: 1 },
              { badge: 'خاصية', ar: r`الخاصيات الجبرية: $e^{a+b}$، $e^{a-b}$، $(e^a)^r$، $\ln(e^x)=x$ و $e^{\ln y}=y$`, fr: 'Propriétés algébriques fondamentales', weight: 1 },
              { badge: 'طريقة', ar: r`حل معادلات ومتراجحات ونظمات تتضمن $e^x$ (مع تغيير المتغير $X=e^x$)`, fr: 'Équations, inéquations et systèmes exponentiels', weight: 1.25 },
            ],
          },
          {
            ar: 'II. النهايات والاشتقاق ودراسة دوال أسية',
            fr: 'II. Limites, dérivation et étude de fonctions',
            items: [
              { badge: 'خاصية', ar: r`النهايات الاعتيادية: $\lim_{+\infty}\frac{e^x}{x^n}$، $\lim_{-\infty}x^ne^x$، $\lim_{0}\frac{e^x-1}{x}$`, fr: 'Limites usuelles et croissances comparées', weight: 1.5 },
              { badge: 'خاصية', ar: r`مشتقة الدالة $e^{u(x)}$ والدوال الأصلية لدالة من الشكل $u'e^u$`, fr: r`Dérivée de $e^u$ et primitives de $u'e^u$`, weight: 1.25 },
              { badge: 'تطبيق', ar: 'دراسة شاملة لدوال أسية وتمثيلها المبياني (مع توظيف نماذج وطنية)', fr: 'Étude complète de fonctions exponentielles (sujets Bac)', weight: 2 },
              { badge: 'TICE', ar: 'تمثيل ومقارنة سرعة تزايد الدوال $\\ln x$، $x^n$، $e^x$ بواسطة GeoGebra', fr: 'Comparaison graphique des croissances avec GeoGebra', weight: 0.5 },
            ],
          },
          {
            ar: r`III. الدالة الأسية للأساس $a$`,
            fr: r`III. Fonction exponentielle de base $a$`,
            items: [
              { badge: 'تعريف', ar: r`تعريف $a^x = e^{x\ln a}$ ($a>0$)، خاصياتها، مشتقتها وتغيراتها`, fr: r`Définition de $x\mapsto a^x$, dérivée et variations`, weight: 0.75 },
            ],
          },
        ],
      },
      {
        id: 'L2',
        ar: 'الأعداد العقدية (الجزء الثاني)',
        fr: 'Nombres Complexes (Partie 2)',
        h: 10,
        w: '3 – 5',
        capacities: [
          'استعمال الترميز الأسي وصيغتي موافر وأولير في الحساب المثلثي والإخطاط',
          'حل المعادلة من الدرجة الثانية ذات المعاملات الحقيقية في مجموعة الأعداد العقدية وتعميل ثلاثية الحدود',
          'تحديد الكتابة العقدية للإزاحة والتحاكي والدوران والتعرف على تحويل هندسي انطلاقاً من صيغته العقدية',
        ],
        capacitiesFR: [
          'Utiliser la notation exponentielle et les formules de Moivre et d’Euler (linéarisation)',
          'Résoudre dans C une équation du second degré à coefficients réels',
          'Reconnaître et utiliser l’écriture complexe d’une translation, homothétie ou rotation',
        ],
        sections: [
          {
            ar: 'I. الترميز الأسي وصيغتا موافر وأولير',
            fr: "I. Notation exponentielle, formules de Moivre et d'Euler",
            items: [
              { badge: 'نشاط بنائي', ar: r`نشاط تمهيدي: من جداء عددين عقديين بالشكل المثلثي إلى الترميز الأسي $e^{i\theta}$`, fr: r`Activité : du produit trigonométrique à la notation exponentielle $e^{i\theta}$`, weight: 0.5 },
              { badge: 'تذكير', ar: 'تذكير بالشكل المثلثي وخاصيات المعيار والعمدة (الجزء الأول)', fr: 'Rappels : forme trigonométrique, module et argument', weight: 0.75 },
              { badge: 'تعريف', ar: r`الترميز الأسي $e^{i\theta}=\cos\theta+i\sin\theta$ والعمليات على الشكل الأسي`, fr: r`Notation exponentielle $e^{i\theta}$ et opérations`, weight: 1.25 },
              { badge: 'خاصية', ar: r`صيغة موافر $(\cos\theta+i\sin\theta)^n=\cos(n\theta)+i\sin(n\theta)$ وتطبيقاتها`, fr: 'Formule de Moivre et applications', weight: 1.25 },
              { badge: 'خاصية', ar: 'صيغتا أولير وتطبيقاتهما في الحساب المثلثي (الإخطاط والتحويل)', fr: "Formules d'Euler et linéarisation trigonométrique", weight: 1.5 },
            ],
          },
          {
            ar: r`II. المعادلات من الدرجة الثانية في $\mathbb{C}$`,
            fr: r`II. Équations du second degré dans $\mathbb{C}$`,
            items: [
              { badge: 'مبرهنة', ar: r`حل المعادلة $az^2+bz+c=0$ ذات المعاملات الحقيقية في $\mathbb{C}$ (الحالة $\Delta<0$)`, fr: 'Résolution de az²+bz+c=0 à coefficients réels dans C', weight: 1.25 },
              { badge: 'تطبيق', ar: r`تعميل ثلاثية الحدود وحل معادلات تؤول إلى الدرجة الثانية في $\mathbb{C}$`, fr: 'Factorisation et équations se ramenant au 2nd degré', weight: 1 },
            ],
          },
          {
            ar: 'III. التحويلات الهندسية في المستوى العقدي',
            fr: 'III. Transformations usuelles du plan complexe',
            items: [
              { badge: 'خاصية', ar: r`الكتابة العقدية للإزاحة $z'=z+b$ والتحاكي $z'-\omega=k(z-\omega)$`, fr: 'Écriture complexe : translation et homothétie', weight: 1 },
              { badge: 'خاصية', ar: r`الكتابة العقدية للدوران $z'-\omega=e^{i\theta}(z-\omega)$ وتحديد طبيعة التحويل $z'=az+b$`, fr: 'Écriture complexe de la rotation et étude de z’=az+b', weight: 1 },
              { badge: 'تطبيق', ar: 'تمارين توليفية من الامتحانات الوطنية: التحويلات الهندسية وطبيعة الأشكال ومجموعات النقط', fr: 'Exercices de synthèse (Bac) : transformations et lieux géométriques', weight: 1 },
            ],
          },
        ],
      },
      {
        id: 'L3',
        ar: 'المعادلات التفاضلية',
        fr: 'Équations Différentielles',
        h: 4,
        w: '5 – 6',
        capacities: [
          'حل المعادلة التفاضلية y\'=ay+b وتحديد الحل الموافق لشرط بدئي معطى',
          'حل المعادلة التفاضلية y\'\'+ay\'+by=0 باستعمال المعادلة المميزة وتحديد الحل الموافق لشرطين بدئيين',
        ],
        capacitiesFR: [
          "Résoudre y'=ay+b et déterminer la solution vérifiant une condition initiale",
          "Résoudre y''+ay'+by=0 via l'équation caractéristique et conditions initiales",
        ],
        sections: [
          {
            ar: r`I. المعادلة التفاضلية من الرتبة الأولى $y'=ay+b$`,
            fr: r`I. Équation différentielle du 1er ordre $y'=ay+b$`,
            items: [
              { badge: 'نشاط بنائي', ar: 'نشاط تمهيدي: نمذجة ظاهرة فيزيائية (التناقص الإشعاعي) بمعادلة تفاضلية', fr: 'Activité : modélisation d’un phénomène physique par une équation différentielle', weight: 0.5 },
              { badge: 'تعريف', ar: r`مفهوم المعادلة التفاضلية وحل المعادلة $y'=ay$`, fr: r`Notion d'EDO et résolution de $y'=ay$`, weight: 0.75 },
              { badge: 'مبرهنة', ar: r`الحل العام للمعادلة $y'=ay+b$ والحل الوحيد الذي يحقق $y(x_0)=y_0$`, fr: r`Solution générale de $y'=ay+b$ et condition initiale`, weight: 0.75 },
            ],
          },
          {
            ar: r`II. المعادلة التفاضلية من الرتبة الثانية $y''+ay'+by=0$`,
            fr: r`II. Équation différentielle du 2nd ordre $y''+ay'+by=0$`,
            items: [
              { badge: 'مبرهنة', ar: r`المعادلة المميزة $r^2+ar+b=0$ ومناقشة الحلول حسب إشارة $\Delta$ ($\Delta>0$, $\Delta=0$, $\Delta<0$)`, fr: 'Équation caractéristique et discussion selon le signe de Δ', weight: 1.5 },
              { badge: 'تطبيق', ar: 'تحديد الحل الموافق لشرطين بدئيين وتطبيقات فيزيائية (التذبذبات / الشحن)', fr: 'Conditions initiales et applications en physique', weight: 1 },
            ],
          },
        ],
      },
      {
        id: 'L4',
        ar: 'الحساب التكاملي',
        fr: 'Calcul Intégral',
        h: 10,
        w: '6 – 8',
        capacities: [
          'حساب تكامل دالة متصلة باستعمال الدوال الأصلية وخاصيات التكامل (الخطانية، علاقة شال، الترتيب)',
          'استعمال تقنية المكاملة بالأجزاء وتوظيف التكامل لحساب المساحات وحجوم مجسمات الدوران',
          'تأطير تكامل وتحديد القيمة المتوسطة ودراسة متتاليات معرفة بتكامل',
        ],
        capacitiesFR: [
          'Calculer des intégrales à l’aide des primitives et propriétés (Chasles, linéarité)',
          'Appliquer l’intégration par parties (IPP) et calculer des aires et volumes',
          'Encadrer des intégrales et étudier des suites définies par intégrale',
        ],
        sections: [
          {
            ar: 'I. تعريف وخاصيات التكامل',
            fr: "I. Définition et propriétés de l'intégrale",
            items: [
              { badge: 'نشاط بنائي', ar: 'نشاط تمهيدي: مقاربة المساحة تحت منحنى دالة موجبة ومفهوم التكامل', fr: "Activité : aire sous une courbe et notion d'intégrale", weight: 0.75 },
              { badge: 'تعريف', ar: r`تكامل دالة متصلة على قطعة: $\int_a^b f(x)\,dx = F(b)-F(a)$`, fr: r`Définition de $\int_a^b f(x)\,dx$`, weight: 1 },
              { badge: 'خاصية', ar: 'علاقة شال، الخطانية، والتكامل على قطعة منعدمة أو معكوسة', fr: 'Relation de Chasles et linéarité', weight: 1 },
              { badge: 'خاصية', ar: 'المكاملة والترتيب (الإيجابية، المقارنة، القيمة المطلقة) والقيمة المتوسطة', fr: 'Positivité, comparaison, encadrement et valeur moyenne', weight: 1.25 },
            ],
          },
          {
            ar: 'II. تقنيات حساب التكامل',
            fr: 'II. Techniques de calcul intégral',
            items: [
              { badge: 'تطبيق', ar: 'حساب تكاملات باستعمال جدول الدوال الأصلية والتفكيك إلى عناصر بسيطة', fr: 'Calcul via primitives usuelles et décomposition', weight: 1 },
              { badge: 'طريقة', ar: r`تقنية المكاملة بالأجزاء: $\int_a^b u'v = [uv]_a^b - \int_a^b uv'$ (تطبيقات متتالية)`, fr: 'Intégration par parties (IPP simple et double)', weight: 1.75 },
            ],
          },
          {
            ar: 'III. التطبيقات الهندسية والمتتاليات التكاملية',
            fr: 'III. Applications géométriques et suites intégrales',
            items: [
              { badge: 'خاصية', ar: 'حساب مساحة حيز مستو محصور بين منحنى ومحور الأفاصيل أو بين منحنيين (بوحدة المساحة)', fr: "Calcul d'aires planes (en unité d'aire)", weight: 1.5 },
              { badge: 'خاصية', ar: r`حساب حجم مجسم مولّد بدوران منحنى حول محور الأفاصيل: $V=\pi\int_a^b (f(x))^2\,dx$`, fr: 'Volume d’un solide de révolution autour de (Ox)', weight: 0.75 },
              { badge: 'TICE', ar: 'دراسة متتاليات معرفة بتكامل وتقريب المساحات بطريقة المستطيلات (GeoGebra)', fr: 'Suites intégrales et approximation (GeoGebra)', weight: 1 },
            ],
          },
        ],
      },
      {
        id: 'L5',
        ar: 'الهندسة الفضائية',
        fr: "Géométrie dans l'Espace",
        h: 12,
        w: '9 – 12',
        capacities: [
          'التعبير تحليليا عن الجداء السلمي والمنظم والمسافة والتعامد وتحديد معادلة ديكارتية لمستوى ومسافة نقطة عن مستوى',
          'تحديد معادلة ديكارتية لفلكة (بمركز وشعاع أو بقطر) ودراسة الأوضاع النسبية لفلكة مع مستوى أو مستقيم',
          'حساب الجداء المتجهي وتوظيفه لتحديد متجهة منظمية، مساحة مثلث، استقامية نقط، ومسافة نقطة عن مستقيم',
        ],
        capacitiesFR: [
          'Utiliser le produit scalaire analytique, équation cartésienne d’un plan et distance point-plan',
          'Déterminer l’équation d’une sphère et étudier les intersections sphère-plan / sphère-droite',
          'Utiliser le produit vectoriel pour vecteur normal, aire d’un triangle et distance point-droite',
        ],
        sections: [
          {
            ar: 'I. الجداء السلمي في الفضاء وتطبيقاته',
            fr: "I. Produit scalaire dans l'espace",
            items: [
              { badge: 'نشاط بنائي', ar: 'نشاط تمهيدي: تمديد الجداء السلمي من المستوى إلى الفضاء وتحديد معادلة مستوى', fr: 'Activité : extension du produit scalaire à l’espace et équation d’un plan', weight: 0.5 },
              { badge: 'تعريف', ar: 'الجداء السلمي في الفضاء وخاصياته، والصيغة التحليلية في معلم متعامد ممنظم', fr: 'Produit scalaire, expression analytique et norme', weight: 1.25 },
              { badge: 'خاصية', ar: 'التعامد، المسافة بين نقطتين، ومعادلة ديكارتية لمستوى معرف بنقطة ومتجهة منظمية', fr: "Orthogonalité, distance AB et équation cartésienne d'un plan", weight: 1.5 },
              { badge: 'خاصية', ar: 'توازي وتعامد مستويين، ومسافة نقطة عن مستوى $d(A,(P))$', fr: 'Parallélisme/orthogonalité de plans et distance point-plan', weight: 1.25 },
            ],
          },
          {
            ar: 'II. دراسة الفلكة والأوضاع النسبية',
            fr: 'II. Étude de la sphère et positions relatives',
            items: [
              { badge: 'تعريف', ar: 'معادلة ديكارتية لفلكة معرفة بمركز وشعاع، وفلكة معرفة بقطر $[AB]$', fr: 'Équation cartésienne d’une sphère (centre-rayon, diamètre)', weight: 1.25 },
              { badge: 'طريقة', ar: r`تحديد طبيعة المجموعة $x^2+y^2+z^2+ax+by+cz+d=0$`, fr: 'Identification du centre et rayon par forme canonique', weight: 1.25 },
              { badge: 'طريقة', ar: 'الوضع النسبي لفلكة ومستوى (التقاطع دائرة، المستوى المماس في نقطة)', fr: 'Intersection sphère-plan et plan tangent', weight: 1.75 },
              { badge: 'طريقة', ar: 'الوضع النسبي لفلكة ومستقيم معرف بتمثيل بارامتري', fr: 'Intersection sphère-droite (représentation paramétrique)', weight: 1.25 },
            ],
          },
          {
            ar: 'III. الجداء المتجهي في الفضاء وتطبيقاته',
            fr: 'III. Produit vectoriel dans l’espace et applications',
            items: [
              { badge: 'تعريف', ar: r`توجيه الفضاء وتعريف الجداء المتجهي $\vec{u}\wedge\vec{v}$ وخاصياته`, fr: r`Orientation et définition de $\vec{u}\wedge\vec{v}$`, weight: 1.25 },
              { badge: 'خاصية', ar: 'الصيغة التحليلية للجداء المتجهي وتطبيقها لتحديد معادلة مستوى $(ABC)$', fr: 'Coordonnées de u∧v et équation du plan (ABC)', weight: 1.25 },
              { badge: 'خاصية', ar: r`استقامية ثلاث نقط، مساحة مثلث $\frac{1}{2}\|\vec{AB}\wedge\vec{AC}\|$، ومسافة نقطة عن مستقيم`, fr: "Alignement, aire d'un triangle et distance point-droite", weight: 1.5 },
              { badge: 'TICE', ar: 'تصور تقاطع فلكة ومستوى ومستقيم ثلاثي الأبعاد عبر GeoGebra 3D + تمارين وطنية', fr: 'Visualisation 3D (GeoGebra 3D) et exercices du Bac', weight: 1.5 },
            ],
          },
        ],
      },
      {
        id: 'L6',
        ar: 'حساب الاحتمالات',
        fr: 'Calcul des Probabilités',
        h: 10,
        w: '12 – 14',
        capacities: [
          'توظيف التعداد (المبدأ الأساسي، الترتيبات، التبديلات، التأليفات) ونمذجة أنواع السحبات',
          'حساب الاحتمالات في حالة تساوي الاحتمالات وتوظيف الاحتمال الشرطي وشجرة الاحتمالات والاستقلالية',
          'تحديد قانون احتمال متغير عشوائي، الأمل الرياضي، المغايرة، والانحراف الطرازي وتطبيق القانون الحداني',
        ],
        capacitiesFR: [
          'Maîtriser le dénombrement et la modélisation des tirages',
          'Utiliser équiprobabilité, probabilités conditionnelles, arbres pondérés et indépendance',
          'Déterminer loi de probabilité, espérance, variance, écart-type et loi binomiale',
        ],
        sections: [
          {
            ar: 'I. التعداد ونمذجة السحبات',
            fr: 'I. Dénombrement et types de tirages',
            items: [
              { badge: 'نشاط بنائي', ar: 'نشاط تمهيدي: استقرار الترددات ومقاربة مفهوم الاحتمال عبر تجربة عشوائية', fr: 'Activité : stabilisation des fréquences et approche de la probabilité', weight: 0.5 },
              { badge: 'تذكير', ar: 'المبدأ الأساسي للتعداد (مبدأ الجداء) وعدد التطبيقات', fr: 'Principe fondamental du dénombrement', weight: 1 },
              { badge: 'تعريف', ar: r`الترتيبات بتكرار $n^p$، الترتيبات بدون تكرار $A_n^p$، التبديلات $n!$، والتأليفات $C_n^p$`, fr: 'Arrangements, permutations et combinaisons', weight: 1.5 },
              { badge: 'طريقة', ar: 'نمذجة السحبات: تآنيا، بالتتابع وبإحلال، بالتتابع وبدون إحلال (مع معامل الترتيب)', fr: 'Modélisation des tirages (simultanés, successifs avec/sans remise)', weight: 1.5 },
            ],
          },
          {
            ar: 'II. الاحتمال، الاحتمال الشرطي والاستقلالية',
            fr: 'II. Probabilités, conditionnement et indépendance',
            items: [
              { badge: 'تعريف', ar: 'مصطلحات التجربة العشوائية، فرضية تساوي الاحتمالات، وخاصيات الاحتمال ($P(\\bar{A}), P(A\\cup B)$)', fr: 'Vocabulaire, équiprobabilité et propriétés', weight: 1.25 },
              { badge: 'تعريف', ar: r`الاحتمال الشرطي $P_A(B)$، شجرة الاحتمالات، وصيغة الاحتمالات الكلية`, fr: 'Probabilité conditionnelle, arbre pondéré et probabilités totales', weight: 1.75 },
              { badge: 'خاصية', ar: 'استقلالية حدثين واستقلالية الاختبارات المتكررة', fr: 'Indépendance de deux événements et épreuves répétées', weight: 1.25 },
            ],
          },
          {
            ar: 'III. المتغيرات العشوائية والقانون الحداني',
            fr: 'III. Variables aléatoires et loi binomiale',
            items: [
              { badge: 'تعريف', ar: 'المتغير العشوائي وقانون احتماله (التحقق من $\\sum p_i = 1$)', fr: "Variable aléatoire et loi de probabilité", weight: 1.25 },
              { badge: 'تعريف', ar: r`الأمل الرياضي $E(X)$، المغايرة $V(X)$ والانحراف الطرازي $\sigma(X)$`, fr: 'Espérance E(X), variance V(X) et écart-type σ(X)', weight: 1 },
              { badge: 'مبرهنة', ar: r`القانون الحداني $\mathcal{B}(n,p)$: الصيغة، الأمل $np$، والمغايرة $np(1-p)$ + تمارين وطنية`, fr: 'Loi binomiale B(n,p) et sujets du Bac National', weight: 1.5 },
            ],
          },
        ],
      },
      {
        id: 'L7',
        ar: 'مراجعة وتحضير للامتحان الوطني',
        fr: 'Révision et Préparation au Bac National',
        h: 4,
        w: '14 – 15',
        capacities: [
          'حل مواضيع كاملة للامتحان الوطني الموحد وفق الأطر المرجعية مع إدارة الوقت ومنهجية التحرير الرياضي',
        ],
        capacitiesFR: [
          'Résoudre des sujets complets du Bac National selon les cadres référentiels',
        ],
        sections: [
          {
            ar: 'I. مواضيع تجريبية وتوليفية شاملة',
            fr: 'I. Examens blancs et synthèses nationales',
            items: [
              { badge: 'تطبيق', ar: 'مسألة توليفية شاملة: دراسة دالة (لوغاريتمية/أسية) + متتالية + تكامل', fr: 'Problème de synthèse : fonction (ln/exp) + suite + intégrale', weight: 1.5 },
              { badge: 'تطبيق', ar: 'تمارين وطنية: الأعداد العقدية والتحويلات الهندسية + الهندسة الفضائية', fr: 'Synthèse : nombres complexes et géométrie dans l’espace', weight: 1.25 },
              { badge: 'تطبيق', ar: 'امتحان تجريبي مصحح مع شبكة التنقيط الرسمية ومنهجية تفادي الأخطاء الشائعة', fr: 'Examen blanc corrigé avec barème officiel', weight: 1.25 },
            ],
          },
        ],
      },
    ],
    weeks: [
      [['L1', 5]], [['DM1g', 0], ['L1', 5]], [['DM1c', 1], ['L2', 4]], [['L2', 5]], [['L2', 1], ['L3', 2], ['DS1', 2]],
      [['DS1c', 2], ['L3', 2], ['L4', 1]], [['DM2g', 0], ['L4', 5]], [['DM2c', 1], ['L4', 4]], [['L5', 5]], [['L5', 3], ['DS2', 2]],
      [['DS2c', 2], ['L5', 3]], [['DM3g', 0], ['L5', 1], ['L6', 4]], [['DM3c', 1], ['L6', 4]], [['L6', 2], ['L7', 1], ['DS3', 2]], [['L7', 3], ['DS3c', 2]],
    ],
    evals: [
      { id: 'DM1', type: 'DM', n: 1, g: 'DM1g', c: 'DM1c', after: 'L2', ch: 'الدوال الأسية + الأعداد العقدية (الجزء الثاني)', chFR: 'Exponentielles & nombres complexes (Partie 2)' },
      { id: 'DS1', type: 'DS', n: 1, g: 'DS1', c: 'DS1c', after: 'L2', ch: 'الدوال الأسية + الأعداد العقدية (الجزء الثاني)', chFR: 'Exponentielles & nombres complexes (Partie 2)', comp: [['الدوال الأسية', 50], ['الأعداد العقدية (الجزء الثاني)', 50]] },
      { id: 'DM2', type: 'DM', n: 2, g: 'DM2g', c: 'DM2c', after: 'L4', ch: 'المعادلات التفاضلية + الحساب التكاملي', chFR: 'Équations différentielles & calcul intégral' },
      { id: 'DS2', type: 'DS', n: 2, g: 'DS2', c: 'DS2c', after: 'L5', ch: 'المعادلات التفاضلية + الحساب التكاملي + الهندسة الفضائية', chFR: 'Équations diff., intégrales & géométrie dans l’espace', comp: [['المعادلات التفاضلية', 20], ['الحساب التكاملي', 45], ['الهندسة الفضائية', 35]] },
      { id: 'DM3', type: 'DM', n: 3, g: 'DM3g', c: 'DM3c', after: 'L6', ch: 'الهندسة الفضائية + حساب الاحتمالات', chFR: 'Géométrie dans l’espace & probabilités' },
      { id: 'DS3', type: 'DS', n: 3, g: 'DS3', c: 'DS3c', after: 'L6', ch: 'حساب الاحتمالات + مراجعة توليفية (امتحان تجريبي)', chFR: 'Probabilités & examen blanc', comp: [['حساب الاحتمالات', 55], ['توليف (دوال / عقدية / فضاء)', 45]] },
    ],
  },

  // =========================================================================
  // 2BAC SCIENCES MATHÉMATIQUES — SEMESTRE 1 (7h/semaine, 15 semaines)
  // =========================================================================
  '2BSM_S1': {
    key: '2BSM_S1',
    trackCode: '2BSM',
    semester: 1,
    name: 'الثانية باكالوريا علوم رياضية — الأسدس الأول',
    nameFR: '2ème Bac Sciences Mathématiques — Semestre I',
    short: '2BAC SM · S1',
    cover: 'السنة الثانية من سلك الباكالوريا — مسلك العلوم الرياضية',
    coverFR: r`2\textsuperscript{ème} Bac Sc. Math.`,
    weeklyHours: 7,
    file: 'cahier_textes_2BAC_SM_S1',
    defaultClasses: ['2BAC SM-A1', '2BAC SM-B1'],
    diagnosticItems: [
      ...BASE_DIAG_COMMON,
      { id: 'D4', badge: 'دعم 1', ar: 'المنطق، المجموعات والتطبيقات (الأولى باك ع.ر)', fr: 'Logique, ensembles et applications (1BAC SM)' },
      { id: 'D5', badge: 'دعم 2', ar: 'النهايات، الاشتقاق والمتتاليات العددية', fr: 'Limites, dérivation et suites numériques' },
      { id: 'D6', badge: 'دعم 3', ar: 'الحسابيات في Z (الموافقات والقسمة الإقليدية)', fr: 'Arithmétique dans Z (congruences)' },
    ],
    chapters: [
      {
        id: 'L1',
        ar: 'النهايات والاتصال',
        fr: 'Limites et Continuité',
        h: 15,
        w: '1 – 3',
        capacities: [
          'دراسة الاتصال والتمديد بالاتصال وتحديد صورة مجال وتطبيق مبرهنة القيم الوسيطية',
          'دراسة الدالة العكسية ودالة الجذر النوني ودالة arctan وحساب نهايات ومعادلات مرتبطة بها',
        ],
        capacitiesFR: [
          'Étudier continuité, prolongement par continuité, image d’un intervalle et T.V.I.',
          'Maîtriser bijection réciproque, racine n-ième et fonction arctan',
        ],
        sections: [
          {
            ar: 'I. الاتصال، التمديد بالاتصال ومبرهنة القيم الوسيطية',
            fr: 'I. Continuité, prolongement et T.V.I.',
            items: [
              { badge: 'نشاط بنائي', ar: 'نشاط تمهيدي: مقاربة الاتصال في نقطة والتمديد بالاتصال عبر أمثلة مبيانية', fr: 'Activité : continuité en un point et prolongement par continuité', weight: 0.5 },
              { badge: 'تعريف', ar: 'الاتصال في نقطة وعلى مجال — التمديد بالاتصال في نقطة', fr: 'Continuité et prolongement par continuité', weight: 1.5 },
              { badge: 'خاصية', ar: 'العمليات على الدوال المتصلة ومركب دالتين متصلتين', fr: 'Opérations et composition de fonctions continues', weight: 1.5 },
              { badge: 'مبرهنة', ar: 'صورة قطعة ومجال — مبرهنة القيم الوسيطية وطريقة التفرع الثنائي', fr: 'Image d’un intervalle, T.V.I. et dichotomie', weight: 2 },
            ],
          },
          {
            ar: r`II. الدالة العكسية، الجذر النوني ودالة $\arctan$`,
            fr: r`II. Bijection réciproque, racine $n$-ième et $\arctan$`,
            items: [
              { badge: 'مبرهنة', ar: 'الدالة العكسية لدالة متصلة ورتيبة قطعا (التقابل والاتصال والرتابة)', fr: 'Théorème de la bijection réciproque', weight: 1.5 },
              { badge: 'تعريف', ar: r`دالة الجذر من الرتبة $n$ والقوى الجذرية $x^r$ وحساب النهايات`, fr: r`Racine $n$-ième et puissances rationnelles`, weight: 2 },
              { badge: 'تعريف', ar: r`الدالة $\arctan$: التعريف، النهايات، الخاصيات الجبرية ($\arctan x + \arctan\frac{1}{x}$)`, fr: r`Fonction $\arctan$ : définition, propriétés et limites`, weight: 2.5 },
              { badge: 'تطبيق', ar: r`تمارين معمقة حول الاتصال وT.V.I والدالة $\arctan$`, fr: 'Exercices approfondis (T.V.I., arctan)', weight: 2 },
            ],
          },
        ],
      },
      {
        id: 'L2',
        ar: 'الاشتقاق ودراسة الدوال — مبرهنة التزايدات المنتهية',
        fr: 'Dérivation, Étude de Fonctions et T.A.F.',
        h: 18,
        w: '3 – 6',
        capacities: [
          'إثبات قابلية اشتقاق المركب والعكسية وحساب مشتقة arctan(u) والمشتقات من الرتبة n (صيغة لايبنيتز)',
          'تطبيق مبرهنة رول، مبرهنة التزايدات المنتهية (T.A.F)، ومتفاوتة التزايدات المنتهية (I.A.F) في إثبات متفاوتات ودراسة الدوال',
        ],
        capacitiesFR: [
          "Calculer dérivées composées, réciproque, arctan(u) et dérivées d'ordre n",
          'Appliquer Rolle, T.A.F. et I.A.F. pour établir des inégalités et étudier des fonctions',
        ],
        sections: [
          {
            ar: 'I. الاشتقاق ومشتقات الدوال العكسية والمركبة',
            fr: 'I. Dérivation, composée et réciproque',
            items: [
              { badge: 'نشاط بنائي', ar: 'نشاط تمهيدي: التأويل الهندسي لمبرهنة رول والتزايدات المنتهية على منحنى', fr: 'Activité : approche géométrique de Rolle et du T.A.F.', weight: 0.5 },
              { badge: 'خاصية', ar: 'الاشتقاق في نقطة، نصف المماس، ومشتقة مركب دالتين', fr: 'Dérivabilité, demi-tangentes et composée', weight: 2 },
              { badge: 'مبرهنة', ar: r`مشتقة الدالة العكسية ومشتقة $\sqrt[n]{u}$ و $\arctan(u)$`, fr: r`Dérivée de $f^{-1}$, $\sqrt[n]{u}$ et $\arctan(u)$`, weight: 2.5 },
              { badge: 'خاصية', ar: 'المشتقات المتتالية من الرتبة $n$ (الاستدلال بالترجع)', fr: 'Dérivées successives d’ordre n', weight: 1.5 },
            ],
          },
          {
            ar: 'II. مبرهنة رول، التزايدات المنتهية ودراسة الدوال',
            fr: 'II. Théorème de Rolle, T.A.F., I.A.F. et courbes',
            items: [
              { badge: 'مبرهنة', ar: 'مبرهنة رول وتأويلها الهندسي وتطبيقاتها على انعدام المشتقة', fr: 'Théorème de Rolle et applications', weight: 2 },
              { badge: 'مبرهنة', ar: 'مبرهنة التزايدات المنتهية (T.A.F) ومتفاوتة التزايدات المنتهية (I.A.F)', fr: 'Théorème et inégalité des accroissements finis', weight: 3 },
              { badge: 'طريقة', ar: 'تطبيقات T.A.F في حساب النهايات وإثبات المتفاوتات ودراسة الرتابة', fr: 'Applications du T.A.F. (limites, inégalités)', weight: 2.5 },
              { badge: 'تطبيق', ar: 'دراسة شاملة لدوال معقدة، التقعر، الفروع اللانهائية والتمثيل المبياني', fr: 'Étude complète et représentation graphique', weight: 2.5 },
            ],
          },
        ],
      },
      {
        id: 'L3',
        ar: 'المتتاليات العددية',
        fr: 'Suites Numériques',
        h: 14,
        w: '6 – 8',
        capacities: [
          'استعمال مصاديق التقارب والمتتاليات المحاذية في دراسة تقارب متتاليات عددية',
          'توظيف متفاوتة التزايدات المنتهية لدراسة تقارب متتاليات ترجعية $u_{n+1}=f(u_n)$ وتقدير سرعة التقارب',
        ],
        capacitiesFR: [
          'Utiliser les critères de convergence et les suites adjacentes',
          "Appliquer l'I.A.F. aux suites récurrentes u_{n+1}=f(u_n)",
        ],
        sections: [
          {
            ar: 'I. التقارب والمتتاليات المحاذية',
            fr: 'I. Convergence et suites adjacentes',
            items: [
              { badge: 'نشاط بنائي', ar: 'نشاط تمهيدي: تقارب متتاليتين متقاربتين نحو نفس النهاية (مقاربة المتتاليتين المحاذيتين)', fr: 'Activité : approche des suites adjacentes et convergence', weight: 0.5 },
              { badge: 'تذكير', ar: 'النهايات المرجعية، العمليات، المقارنة والتأطير والرتابة والمحدودية', fr: 'Critères de convergence usuels', weight: 2 },
              { badge: 'تعريف', ar: 'المتتاليتان المحاذيتان ومبرهنة تقاربهما نحو نفس النهاية', fr: 'Suites adjacentes et théorème de convergence', weight: 2.5 },
              { badge: 'تطبيق', ar: r`تطبيقات: متتاليات المجاميع $\sum \frac{1}{k^2}$ وتقريب العدد $e$`, fr: 'Applications : sommes partielles et approximation de e', weight: 2 },
            ],
          },
          {
            ar: r`II. المتتاليات الترجعية وتوظيف I.A.F`,
            fr: r`II. Suites récurrentes et application de l'I.A.F.`,
            items: [
              { badge: 'مبرهنة', ar: r`المتتاليات $v_n=f(u_n)$ و $u_{n+1}=f(u_n)$ (اتصال $f$ والنقطة الصامدة)`, fr: 'Image d’une suite par f continue et point fixe', weight: 2 },
              { badge: 'طريقة', ar: r`توظيف متفاوتة التزايدات المنتهية ($|f'(x)|\le k < 1$) لإثبات التقارب وتحديد النهاية`, fr: "Utilisation de l'I.A.F. pour la convergence et majoration d'erreur", weight: 3 },
              { badge: 'تطبيق', ar: 'مسائل وطنية ع.ر حول المتتاليات المرتبطة بدوال', fr: 'Problèmes du Bac SM (suites et fonctions)', weight: 2.5 },
            ],
          },
        ],
      },
      {
        id: 'L4',
        ar: 'الدوال اللوغاريتمية والأسية والمعادلات التفاضلية',
        fr: 'Logarithmes, Exponentielles et Équations Différentielles',
        h: 22,
        w: '8 – 12',
        capacities: [
          'إتقان دراسة الدوال اللوغاريتمية والأسية (النبيرية وللأساس a) ودوال القوى x^α والتزايدات المقارنة',
          'حل المعادلات التفاضلية الخطية من الرتبتين 1 و 2 وتوظيفها في مسائل التحليل',
        ],
        capacitiesFR: [
          'Maîtriser ln, exp, log_a, a^x, fonctions puissances et croissances comparées',
          'Résoudre les équations différentielles linéaires du 1er et 2nd ordre',
        ],
        sections: [
          {
            ar: 'I. الدوال الأصلية واللوغاريتمية',
            fr: 'I. Primitives et fonctions logarithmiques',
            items: [
              { badge: 'نشاط بنائي', ar: r`نشاط تمهيدي: بناء دالة اللوغاريتم النبيري كدالة أصلية لـ $\frac{1}{x}$ ومعادلتها الدالية`, fr: r`Activité : construction de $\ln$ et équation fonctionnelle`, weight: 0.5 },
              { badge: 'تذكير', ar: 'الدوال الأصلية وجدول الدوال الأصلية الاعتيادية والمركبة', fr: 'Primitives usuelles et composées', weight: 2 },
              { badge: 'تعريف', ar: r`دالة اللوغاريتم النبيري $\ln$، الخاصيات، النهايات، ومشتقة $\ln|u|$`, fr: r`Fonction $\ln$, propriétés, limites et dérivée`, weight: 3 },
              { badge: 'تعريف', ar: r`اللوغاريتم للأساس $a$ ودراسة دوال لوغاريتمية معمقة`, fr: r`Logarithme de base $a$ et études approfondies`, weight: 3 },
            ],
          },
          {
            ar: 'II. الدوال الأسية ودوال القوى',
            fr: 'II. Fonctions exponentielles et fonctions puissances',
            items: [
              { badge: 'تعريف', ar: r`الدالة الأسية $\exp$، التزايدات المقارنة، ومشتقة $e^u$`, fr: r`Fonction $\exp$, croissances comparées et dérivée`, weight: 3 },
              { badge: 'تعريف', ar: r`الدالة الأسية للأساس $a$ ودوال من نوع $u(x)^{v(x)}$`, fr: r`Fonctions $a^x$ et $u(x)^{v(x)}$`, weight: 2.5 },
              { badge: 'تطبيق', ar: 'مسائل شاملة (دوال بارامترية $f_n$ ومتتاليات مرتبطة بها)', fr: 'Familles de fonctions f_n et suites associées', weight: 3.5 },
            ],
          },
          {
            ar: 'III. المعادلات التفاضلية',
            fr: 'III. Équations différentielles',
            items: [
              { badge: 'مبرهنة', ar: r`حل المعادلة $y'=ay+b$ والمعادلة $y''+ay'+by=0$ (الشروط البدئية)`, fr: 'Résolution des EDO du 1er et 2nd ordre', weight: 3 },
              { badge: 'تطبيق', ar: 'تمارين تطبيقية حول المعادلات التفاضلية وتغيير الدالة المجهولة', fr: 'Applications et changement de fonction inconnue', weight: 2 },
            ],
          },
        ],
      },
      {
        id: 'L5',
        ar: 'الأعداد العقدية',
        fr: 'Nombres Complexes',
        h: 21,
        w: '12 – 16',
        capacities: [
          'إتقان الحساب الجبري والمثلثي والأسي، صيغتا موافر وأولير، واستخراج الجذور من الرتبة n لعدد عقدي',
          'حل معادلات الدرجة الثانية ذات معاملات عقدية ومعادلات تؤول إليها',
          'التعرف على الإزاحة والتحاكي والدوران والتشابه المباشر عقديا وتوظيف العقدية في الهندسة المستوية',
        ],
        capacitiesFR: [
          'Maîtriser calcul complexe, Moivre, Euler et racines n-ièmes',
          'Résoudre les équations du 2nd degré à coefficients complexes',
          'Caractériser translation, homothétie, rotation et similitude directe',
        ],
        sections: [
          {
            ar: 'I. الأشكال الجبرية والمثلثية والأسية',
            fr: 'I. Formes algébrique, trigonométrique et exponentielle',
            items: [
              { badge: 'نشاط بنائي', ar: r`نشاط تمهيدي: توسيع $\mathbb{R}$ إلى $\mathbb{C}$ وتأويل العمليات والزاوية هندسيا`, fr: r`Activité : construction de $\mathbb{C}$ et interprétation géométrique`, weight: 0.5 },
              { badge: 'تعريف', ar: r`المجموعة $\mathbb{C}$، المرافق، المعيار، العمدة، والشكلان المثلثي والأسي`, fr: 'Formes algébrique, trigonométrique et exponentielle', weight: 3 },
              { badge: 'خاصية', ar: 'صيغة موافر وصيغتا أولير (الإخطاط وتطبيقات في الحساب المثلثي)', fr: 'Moivre, Euler et linéarisation', weight: 2.5 },
            ],
          },
          {
            ar: r`II. الجذور من الرتبة $n$ والمعادلات في $\mathbb{C}$`,
            fr: r`II. Racines $n$-ièmes et équations dans $\mathbb{C}$`,
            items: [
              { badge: 'مبرهنة', ar: r`الجذور من الرتبة $n$ للوحدة ($\mathbb{U}_n$) ولعدد عقدي غير منعدم وتأويلها الهندسي`, fr: r`Racines $n$-ièmes de l'unité et d'un complexe`, weight: 3.5 },
              { badge: 'طريقة', ar: r`حساب الجذرين المربعين لعدد عقدي وحل المعادلة $az^2+bz+c=0$ بمعاملات عقدية`, fr: 'Racines carrées et équation du 2nd degré à coefficients complexes', weight: 3.5 },
            ],
          },
          {
            ar: 'III. التطبيقات الهندسية والتحويلات',
            fr: 'III. Géométrie complexe et transformations',
            items: [
              { badge: 'خاصية', ar: 'الاستقامية، التعامد، التداور، ومجموعات النقط في المستوى العقدي', fr: 'Alignement, orthogonalité, cocyclicité et lieux géométriques', weight: 3 },
              { badge: 'مبرهنة', ar: r`الكتابة العقدية $z'=az+b$: الإزاحة، التحاكي، الدوران، والتشابه المباشر`, fr: "Écriture z'=az+b : transformations et similitudes directes", weight: 3 },
              { badge: 'تطبيق', ar: 'تمارين توليفية من الامتحانات الوطنية ع.ر', fr: 'Exercices de synthèse (Bac SM)', weight: 2.5 },
            ],
          },
        ],
      },
    ],
    weeks: [
      [['L1', 7]], [['DM1g', 0], ['L1', 7]], [['DM1c', 1], ['L1', 1], ['L2', 5]], [['L2', 5], ['DS1', 2]], [['DS1c', 2], ['L2', 5]],
      [['DM2g', 0], ['L2', 3], ['L3', 4]], [['DM2c', 1], ['L3', 6]], [['L3', 4], ['L4', 1], ['DS2', 2]], [['DS2c', 2], ['L4', 5]], [['DM3g', 0], ['L4', 7]],
      [['DM3c', 1], ['L4', 6]], [['L4', 3], ['L5', 2], ['DS3', 2]], [['DS3c', 2], ['DM4g', 0], ['L5', 5]], [['DM4c', 1], ['L5', 6]], [['L5', 7]],
      [['L5', 1], ['RV', 2], ['DS4', 2]], [['DS4c', 2]],
    ],
    evals: [
      { id: 'DM1', type: 'DM', n: 1, g: 'DM1g', c: 'DM1c', after: 'L1', ch: 'النهايات والاتصال', chFR: 'Limites & continuité' },
      { id: 'DS1', type: 'DS', n: 1, g: 'DS1', c: 'DS1c', after: 'L2', ch: 'النهايات والاتصال + الاشتقاق و T.A.F', chFR: 'Limites & continuité & Dérivation & TAF', comp: [['النهايات والاتصال', 60], ['الاشتقاق و T.A.F', 40]] },
      { id: 'DM2', type: 'DM', n: 2, g: 'DM2g', c: 'DM2c', after: 'L2', ch: 'النهايات والاتصال + الاشتقاق و T.A.F', chFR: 'Limites & continuité & Dérivation & TAF' },
      { id: 'DS2', type: 'DS', n: 2, g: 'DS2', c: 'DS2c', after: 'L3', ch: 'الاشتقاق و T.A.F + المتتاليات العددية', chFR: 'Dérivation & TAF & Suites numériques', comp: [['الاشتقاق و T.A.F', 35], ['المتتاليات العددية', 65]] },
      { id: 'DM3', type: 'DM', n: 3, g: 'DM3g', c: 'DM3c', after: 'L4', ch: 'المتتاليات العددية + اللوغاريتمية والأسية والمعادلات التفاضلية', chFR: 'Suites numériques & ln, exp & équations différentielles' },
      { id: 'DS3', type: 'DS', n: 3, g: 'DS3', c: 'DS3c', after: 'L4', ch: 'اللوغاريتمية والأسية والمعادلات التفاضلية', chFR: 'ln, exp & équations différentielles', comp: [['اللوغاريتمية والأسية والمعادلات التفاضلية', 100]] },
      { id: 'DM4', type: 'DM', n: 4, g: 'DM4g', c: 'DM4c', after: 'L4', ch: 'اللوغاريتمية والأسية والمعادلات التفاضلية', chFR: 'ln, exp & équations différentielles' },
      { id: 'DS4', type: 'DS', n: 4, g: 'DS4', c: 'DS4c', after: 'L5', ch: 'الأعداد العقدية', chFR: 'Nombres complexes', comp: [['الأعداد العقدية', 100]] },
    ],
  },

  // =========================================================================
  // 2BAC SCIENCES MATHÉMATIQUES — SEMESTRE 2 (7h/semaine, 14 semaines)
  // =========================================================================
  '2BSM_S2': {
    key: '2BSM_S2',
    trackCode: '2BSM',
    semester: 2,
    name: 'الثانية باكالوريا علوم رياضية — الأسدس الثاني',
    nameFR: '2ème Bac Sciences Mathématiques — Semestre II',
    short: '2BAC SM · S2',
    cover: 'السنة الثانية من سلك الباكالوريا — مسلك العلوم الرياضية',
    coverFR: r`2\textsuperscript{ème} Bac Sc. Math.`,
    weeklyHours: 7,
    file: 'cahier_textes_2BAC_SM_S2',
    defaultClasses: ['2BAC SM-A1', '2BAC SM-B1'],
    diagnosticItems: [
      { id: 'D1', badge: 'تذكير', ar: 'حصيلة الأسدس الأول ومراجعة الدوال الأصلية', fr: 'Bilan S1 et rappels sur les primitives' },
      { id: 'D2', badge: 'دعم 1', ar: 'مراجعة الحسابيات في Z للسنة الأولى باكالوريا ع.ر', fr: 'Rappels d’arithmétique dans Z (1BAC SM)' },
    ],
    chapters: [
      {
        id: 'L1',
        ar: 'الحساب التكاملي',
        fr: 'Calcul Intégral',
        h: 22,
        w: '1 – 4',
        capacities: [
          'توظيف المكاملة بالأجزاء وتقنية تغيير المتغير في حساب التكاملات وحساب المساحات والحجوم',
          'تأطير التكاملات واستعمال مجاميع ريمان لحساب نهايات متتاليات ودراسة الدوال المعرفة بتكامل',
        ],
        capacitiesFR: [
          'Maîtriser IPP, changement de variable, aires et volumes',
          'Utiliser les sommes de Riemann et étudier les fonctions définies par une intégrale',
        ],
        sections: [
          {
            ar: 'I. تقنيات حساب التكامل',
            fr: 'I. Techniques de calcul intégral',
            items: [
              { badge: 'نشاط بنائي', ar: 'نشاط تمهيدي: حصر مساحة حيز مستو بالمستطيلات والانتقال إلى مفهوم التكامل ومجاميع ريمان', fr: 'Activité : encadrement d’aire par rectangles et sommes de Riemann', weight: 0.5 },
              { badge: 'تعريف', ar: 'تعريف التكامل، الخطانية، علاقة شال، الرتابة والقيمة المتوسطة', fr: 'Définition, propriétés et valeur moyenne', weight: 2.5 },
              { badge: 'طريقة', ar: 'المكاملة بالأجزاء وتقنية تغيير المتغير (الاستبدال)', fr: 'Intégration par parties et changement de variable', weight: 4 },
            ],
          },
          {
            ar: 'II. الدوال المعرفة بتكامل ومجاميع ريمان',
            fr: 'II. Fonctions définies par intégrale et sommes de Riemann',
            items: [
              { badge: 'مبرهنة', ar: r`دراسة الدالة $F(x)=\int_a^{u(x)} f(t)\,dt$ (الاتصال، الاشتقاق، النهايات والتغيرات)`, fr: r`Étude de $x\mapsto\int_a^{u(x)} f(t)\,dt$`, weight: 4.5 },
              { badge: 'مبرهنة', ar: r`مجاميع ريمان: $\lim_{n\to+\infty}\frac{b-a}{n}\sum_{k=0}^{n-1}f(a+k\frac{b-a}{n})=\int_a^b f(x)\,dx$`, fr: 'Sommes de Riemann et calcul de limites de suites', weight: 4 },
              { badge: 'تطبيق', ar: 'حساب المساحات والحجوم ومتتاليات التكامل (مسائل وطنية ع.ر)', fr: 'Aires, volumes et suites intégrales (Bac SM)', weight: 4 },
            ],
          },
        ],
      },
      {
        id: 'L2',
        ar: 'الحسابيات في ℤ',
        fr: 'Arithmétique dans ℤ',
        h: 24,
        w: '4 – 8',
        capacities: [
          'توظيف خوارزمية إقليدس، مبرهنة بيزو، مبرهنة غوص، ومبرهنة فيرما الصغرى في البراهين الحسابية',
          'حل المعادلات الديوفنتية ax+by=c ونظمات الموافقات والتمثيل في نظمة العد ذات الأساس b',
        ],
        capacitiesFR: [
          'Utiliser Euclide, Bézout, Gauss et le petit théorème de Fermat',
          'Résoudre équations diophantiennes, congruences et bases de numération',
        ],
        sections: [
          {
            ar: 'I. قابلية القسمة، بيزو وغوص',
            fr: 'I. Divisibilité, Bézout et Gauss',
            items: [
              { badge: 'نشاط بنائي', ar: 'نشاط تمهيدي: خوارزمية إقليدس الممددة والبحث عن حلول صحيحة لمعادلة خطية', fr: 'Activité : algorithme d’Euclide étendu et équation linéaire en entiers', weight: 0.5 },
              { badge: 'تذكير', ar: 'القسمة الإقليدية، الموافقات بترديد n، وPGCD وPPCM وخوارزمية إقليدس', fr: 'Division euclidienne, congruences, PGCD/PPCM', weight: 3 },
              { badge: 'مبرهنة', ar: 'الأعداد الأولية فيما بينها، مبرهنة بيزو، ومبرهنة غوص ونتائجهما', fr: 'Théorèmes de Bézout et de Gauss', weight: 4 },
              { badge: 'طريقة', ar: r`حل المعادلة الديوفنتية $ax+by=c$ في $\mathbb{Z}^2$`, fr: 'Résolution de l’équation diophantienne ax+by=c', weight: 3.5 },
            ],
          },
          {
            ar: 'II. الأعداد الأولية، فيرما ونظمات العد',
            fr: 'II. Nombres premiers, Fermat et numération',
            items: [
              { badge: 'مبرهنة', ar: 'التفكيك إلى عوامل أولية والمبرهنة الأساسية في الحسابيات', fr: 'Théorème fondamental de l’arithmétique', weight: 3 },
              { badge: 'مبرهنة', ar: r`مبرهنة فيرما الصغرى وتطبيقاتها في الموافقات و$\mathbb{Z}/p\mathbb{Z}$`, fr: 'Petit théorème de Fermat et applications', weight: 4 },
              { badge: 'طريقة', ar: 'نظمات العد ذات الأساس $b$ ومصاديق قابلية القسمة + مسائل وطنية ع.ر', fr: 'Systèmes de numération en base b et exercices Bac SM', weight: 4 },
            ],
          },
        ],
      },
      {
        id: 'L3',
        ar: 'البنيات الجبرية',
        fr: 'Structures Algébriques',
        h: 24,
        w: '8 – 12',
        capacities: [
          'التعرف على قوانين التركيب الداخلي والتشاكلات وبنية الزمرة والزمرة الجزئية',
          'التعرف على بنية الحلقة والجسم (وخاصة في مصفوفات M_2(R) و Z/nZ)',
          'إثبات بنية فضاء متجهي حقيقي وتحديد أسرته المولدة، الحرة، الأساس والبعد',
        ],
        capacitiesFR: [
          'Étudier LCI, morphismes, groupes et sous-groupes',
          'Reconnaître anneaux, corps, matrices M_2(R) et Z/nZ',
          'Démontrer une structure d’espace vectoriel réel, base et dimension',
        ],
        sections: [
          {
            ar: 'I. قوانين التركيب الداخلي والزمر',
            fr: 'I. Lois de composition interne et groupes',
            items: [
              { badge: 'نشاط بنائي', ar: 'نشاط تمهيدي: مقارنة خاصيات الجمع والضرب وتركيب التحويلات لاستخلاص مفهوم البنية الجبرية', fr: 'Activité : comparaison d’opérations usuelles et émergence de la notion de groupe', weight: 0.5 },
              { badge: 'تعريف', ar: 'قانون التركيب الداخلي: التجميعية، التبادلية، العنصر المحايد، المماثل والجزء المستقر', fr: 'LCI : propriétés, neutre, symétrique, partie stable', weight: 3 },
              { badge: 'تعريف', ar: 'بنية الزمرة، الزمرة الجزئية، والتشاكل (التماثل) بين زمرتين', fr: 'Groupe, sous-groupe et morphisme de groupes', weight: 4.5 },
            ],
          },
          {
            ar: 'II. الحلقات والأجسام والمصفوفات',
            fr: 'II. Anneaux, corps et matrices',
            items: [
              { badge: 'تعريف', ar: 'بنية الحلقة، الحلقة الواحدية، قواسم الصفر، وبنية الجسم التبادلي', fr: 'Anneau, diviseurs de zéro et corps commutatif', weight: 4 },
              { badge: 'تطبيق', ar: r`دراسة البنيات في $(\mathbb{Z}/n\mathbb{Z},+,\times)$ وفي مجموعة المصفوفات $\mathcal{M}_2(\mathbb{R})$`, fr: r`Exemples fondamentaux : $\mathbb{Z}/n\mathbb{Z}$ et $\mathcal{M}_2(\mathbb{R})$`, weight: 4.5 },
            ],
          },
          {
            ar: 'III. الفضاءات المتجهية الحقيقية',
            fr: 'III. Espaces vectoriels réels',
            items: [
              { badge: 'تعريف', ar: 'قانون التركيب الخارجي، الفضاء المتجهي الحقيقي، والفضاء المتجهي الجزئي', fr: 'LCE, espace vectoriel et sous-espace vectoriel', weight: 4 },
              { badge: 'خاصية', ar: 'التأليفة الخطية، الأسرة الحرة، الأسرة المولدة، الأساس، البعد والإحداثيات', fr: 'Familles libres, génératrices, bases et dimension', weight: 4 },
            ],
          },
        ],
      },
      {
        id: 'L4',
        ar: 'حساب الاحتمالات',
        fr: 'Calcul des Probabilités',
        h: 13,
        w: '12 – 14',
        capacities: [
          'توظيف التعداد، الاحتمال الشرطي، الاستقلالية، المتغيرات العشوائية والقانون الحداني في مسائل وطنية ع.ر',
        ],
        capacitiesFR: [
          'Maîtriser dénombrement, conditionnement, variables aléatoires et loi binomiale',
        ],
        sections: [
          {
            ar: 'I. التعداد، الاحتمال الشرطي والمتغيرات العشوائية',
            fr: 'I. Dénombrement, conditionnement et variables aléatoires',
            items: [
              { badge: 'نشاط بنائي', ar: 'نشاط تمهيدي: تجربة سحب متكررة ومقاربة الاحتمال الشرطي والمتغير العشوائي', fr: 'Activité : tirages répétés, conditionnement et variable aléatoire', weight: 0.5 },
              { badge: 'تذكير', ar: 'التعداد، فرضية تساوي الاحتمالات، وخاصيات الاحتمال', fr: 'Dénombrement et équiprobabilité', weight: 2.5 },
              { badge: 'تعريف', ar: 'الاحتمال الشرطي، الاحتمالات الكلية واستقلالية الأحداث والاختبارات', fr: 'Conditionnement, probabilités totales et indépendance', weight: 3.5 },
              { badge: 'مبرهنة', ar: 'المتغير العشوائي، الأمل، المغايرة، الانحراف الطرازي والقانون الحداني', fr: 'Variable aléatoire, espérance, variance et loi binomiale', weight: 3.5 },
              { badge: 'تطبيق', ar: 'مسائل شاملة من الامتحانات الوطنية للعلوم الرياضية', fr: 'Problèmes de synthèse (Bac SM)', weight: 3.5 },
            ],
          },
        ],
      },
    ],
    weeks: [
      [['L1', 7]], [['DM1g', 0], ['L1', 7]], [['DM1c', 1], ['L1', 6]], [['L1', 2], ['L2', 3], ['DS1', 2]], [['DS1c', 2], ['L2', 5]],
      [['DM2g', 0], ['L2', 7]], [['DM2c', 1], ['L2', 6]], [['L2', 3], ['L3', 2], ['DS2', 2]], [['DS2c', 2], ['L3', 5]], [['DM3g', 0], ['L3', 7]],
      [['DM3c', 1], ['L3', 6]], [['L3', 4], ['L4', 1], ['DS3', 2]], [['DS3c', 2], ['L4', 5]], [['DM4g', 0], ['L4', 7]], [['DM4c', 1], ['RV', 2], ['DS4', 2]],
      [['DS4c', 2]],
    ],
    evals: [
      { id: 'DM1', type: 'DM', n: 1, g: 'DM1g', c: 'DM1c', after: 'L1', ch: 'الحساب التكاملي', chFR: 'Calcul intégral' },
      { id: 'DS1', type: 'DS', n: 1, g: 'DS1', c: 'DS1c', after: 'L1', ch: 'الحساب التكاملي', chFR: 'Calcul intégral', comp: [['الحساب التكاملي', 100]] },
      { id: 'DM2', type: 'DM', n: 2, g: 'DM2g', c: 'DM2c', after: 'L2', ch: 'الحساب التكاملي + الحسابيات في ℤ', chFR: 'Calcul intégral & Arithmétique dans ℤ' },
      { id: 'DS2', type: 'DS', n: 2, g: 'DS2', c: 'DS2c', after: 'L2', ch: 'الحسابيات في ℤ', chFR: 'Arithmétique dans ℤ', comp: [['الحسابيات في ℤ', 100]] },
      { id: 'DM3', type: 'DM', n: 3, g: 'DM3g', c: 'DM3c', after: 'L3', ch: 'الحسابيات في ℤ + البنيات الجبرية', chFR: 'Arithmétique dans ℤ & Structures algébriques' },
      { id: 'DS3', type: 'DS', n: 3, g: 'DS3', c: 'DS3c', after: 'L3', ch: 'البنيات الجبرية', chFR: 'Structures algébriques', comp: [['البنيات الجبرية', 100]] },
      { id: 'DM4', type: 'DM', n: 4, g: 'DM4g', c: 'DM4c', after: 'L4', ch: 'البنيات الجبرية + حساب الاحتمالات', chFR: 'Structures algébriques & Probabilités' },
      { id: 'DS4', type: 'DS', n: 4, g: 'DS4', c: 'DS4c', after: 'L4', ch: 'حساب الاحتمالات', chFR: 'Probabilités', comp: [['حساب الاحتمالات', 100]] },
    ],
  },

  // =========================================================================
  // 2BAC SCIENCES ÉCONOMIQUES ET GESTION — S1 & S2 (4h/semaine)
  // =========================================================================
  '2BECO_S1': {
    key: '2BECO_S1',
    trackCode: '2BECO',
    semester: 1,
    name: 'الثانية باكالوريا علوم اقتصادية وتدبير — الأسدس الأول',
    nameFR: '2ème Bac Sciences Économiques & Gestion — Semestre I',
    short: '2BAC ÉCO · S1',
    cover: 'السنة الثانية من سلك الباكالوريا — مسلك العلوم الاقتصادية والتدبير',
    coverFR: r`2\textsuperscript{ème} Bac Sc. Éco.`,
    weeklyHours: 4,
    file: 'cahier_textes_2BAC_ECO_S1',
    defaultClasses: ['2BAC ECO1', '2BAC SGC1'],
    diagnosticItems: [
      ...BASE_DIAG_COMMON,
      { id: 'D4', badge: 'دعم 1', ar: 'النهايات والاشتقاق والمتتاليات (الأولى باك اقتصاد)', fr: 'Limites, dérivation et suites (1BAC Éco)' },
    ],
    chapters: [
      {
        id: 'L1',
        ar: 'الاتصال والاشتقاق ودراسة الدوال',
        fr: 'Continuité, Dérivation et Étude de Fonctions',
        h: 18,
        w: '1 – 5',
        capacities: [
          'دراسة الاتصال ومبرهنة القيم الوسيطية وتحديد الدالة العكسية ودالة الجذر من الرتبة n',
          'توظيف الاشتقاق والتقعر والفروع اللانهائية في دراسة دوال اقتصادية (التكلفة الحدية، الربح الأقصى)',
        ],
        capacitiesFR: [
          'Étudier continuité, T.V.I., réciproque et racine n-ième',
          'Appliquer dérivation et concavité aux fonctions économiques (coût marginal, profit)',
        ],
        sections: [
          {
            ar: 'I. الاتصال ومبرهنة القيم الوسيطية والدالة العكسية',
            fr: 'I. Continuité, T.V.I. et bijection réciproque',
            items: [
              { badge: 'نشاط بنائي', ar: 'نشاط تمهيدي: مقاربة الاتصال والاشتقاق من خلال دالة تكلفة إنتاجية', fr: 'Activité : continuité et dérivation à partir d’une fonction de coût', weight: 0.5 },
              { badge: 'تذكير', ar: 'النهايات الاعتيادية والأشكال غير المحددة', fr: 'Rappels sur les limites', weight: 2 },
              { badge: 'تعريف', ar: 'الاتصال في نقطة وعلى مجال وصورة مجال بدالة متصلة', fr: "Continuité et image d'un intervalle", weight: 2 },
              { badge: 'مبرهنة', ar: 'مبرهنة القيم الوسيطية وتطبيقاتها على حل المعادلات', fr: 'T.V.I. et résolution d’équations', weight: 2 },
              { badge: 'مبرهنة', ar: r`الدالة العكسية ودالة الجذر من الرتبة $n$`, fr: r`Fonction réciproque et $\sqrt[n]{x}$`, weight: 2 },
            ],
          },
          {
            ar: 'II. الاشتقاق ودراسة الدوال وتطبيقاتها الاقتصادية',
            fr: 'II. Dérivation, étude de fonctions et économie',
            items: [
              { badge: 'خاصية', ar: 'مشتقة مركب دالتين ومشتقة الدالة العكسية والجذر النوني', fr: 'Dérivées composées et réciproque', weight: 2.5 },
              { badge: 'طريقة', ar: 'التقعر ونقط الانعطاف، الفروع اللانهائية والتمثيل المبياني', fr: 'Concavité, asymptotes et courbes', weight: 3.5 },
              { badge: 'تطبيق', ar: 'تطبيقات اقتصادية: دالة التكلفة، التكلفة الحدية، المرونة والربح الأقصى', fr: 'Applications économiques : coût marginal et profit optimal', weight: 4 },
            ],
          },
        ],
      },
      {
        id: 'L2',
        ar: 'المتتاليات العددية',
        fr: 'Suites Numériques',
        h: 12,
        w: '6 – 9',
        capacities: [
          'دراسة تقارب متتالية عددية وحساب نهايتها وتوظيف المتتاليات المساعدة',
          'نمذجة وضعيات مالية واقتصادية بمتتاليات ترجعية (الفوائد المركبة، الاستهلاك، الإنتاج)',
        ],
        capacitiesFR: [
          'Étudier la convergence des suites récurrentes',
          'Modéliser des situations financières (intérêts composés, amortissement)',
        ],
        sections: [
          {
            ar: 'I. نهاية متتالية والمتتاليات الترجعية',
            fr: 'I. Limites et suites récurrentes',
            items: [
              { badge: 'نشاط بنائي', ar: 'نشاط تمهيدي: نمذجة تطور رأسمال بفائدة مركبة ودراسة سلوكه على المدى الطويل', fr: 'Activité : évolution d’un capital à intérêts composés et convergence', weight: 0.5 },
              { badge: 'تذكير', ar: 'المتتاليات الحسابية والهندسية، الرتابة والاستدلال بالترجع', fr: 'Rappels : suites arithmétiques, géométriques, récurrence', weight: 2 },
              { badge: 'خاصية', ar: r`نهايات $n^r$ و $q^n$ ومصاديق التقارب (المقارنة والتأطير والرتابة)`, fr: 'Limites de référence et critères de convergence', weight: 3 },
              { badge: 'مبرهنة', ar: r`المتتالية الترجعية $u_{n+1}=f(u_n)$ ودراستها بمتتالية مساعدة`, fr: 'Suites récurrentes et suites auxiliaires', weight: 3.5 },
              { badge: 'تطبيق', ar: 'مسائل اقتصادية ومالية (الفوائد المركبة وتطور الرأسمال والإنتاج)', fr: 'Applications financières : capitalisation et évolution', weight: 3.5 },
            ],
          },
        ],
      },
      {
        id: 'L3',
        ar: 'الدوال الأصلية والدوال اللوغاريتمية',
        fr: 'Primitives et Fonctions Logarithmiques',
        h: 15,
        w: '10 – 15',
        capacities: [
          'تحديد الدوال الأصلية للدوال الاعتيادية والمركبة وحل معادلات ومتراجحات لوغاريتمية',
          'دراسة دوال لوغاريتمية وتمثيلها المبياني وتطبيق اللوغاريتم العشري',
        ],
        capacitiesFR: [
          'Déterminer les primitives usuelles et résoudre équations/inéquations avec ln',
          'Étudier des fonctions logarithmiques et le logarithme décimal',
        ],
        sections: [
          {
            ar: 'I. الدوال الأصلية',
            fr: 'I. Fonctions primitives',
            items: [
              { badge: 'نشاط بنائي', ar: 'نشاط تمهيدي: المرور من التكلفة الحدية إلى دالة التكلفة الإجمالية ومفهوم الدالة الأصلية', fr: 'Activité : du coût marginal au coût total et notion de primitive', weight: 0.5 },
              { badge: 'تعريف', ar: 'الدالة الأصلية، جدول الدوال الأصلية الاعتيادية والأشكال المركبة', fr: 'Définition, tableau et formes composées', weight: 3 },
            ],
          },
          {
            ar: 'II. الدوال اللوغاريتمية',
            fr: 'II. Fonctions logarithmiques',
            items: [
              { badge: 'تعريف', ar: r`تعريف $\ln$، الخاصيات الجبرية، ومعادلات ومتراجحات تتضمن $\ln$`, fr: r`Définition de $\ln$, propriétés, équations et inéquations`, weight: 3.5 },
              { badge: 'خاصية', ar: r`النهايات الاعتيادية لـ $\ln$، مشتقة $\ln|u|$، والدوال الأصلية لـ $\frac{u'}{u}$`, fr: r`Limites usuelles, dérivée de $\ln|u|$ et primitives`, weight: 3.5 },
              { badge: 'تطبيق', ar: r`دراسة دوال لوغاريتمية واللوغاريتم العشري $\log$ (نماذج وطنية اقتصاد)`, fr: 'Études complètes et logarithme décimal (sujets Bac Éco)', weight: 5 },
            ],
          },
        ],
      },
    ],
    weeks: [
      [['L1', 4]], [['L1', 4]], [['DM1g', 0], ['L1', 4]], [['DM1c', 1], ['L1', 3]], [['L1', 2], ['DS1', 2]],
      [['DS1c', 2], ['L1', 1], ['L2', 1]], [['DM2g', 0], ['L2', 4]], [['L2', 4]], [['DM2c', 1], ['L2', 3]], [['L3', 2], ['DS2', 2]],
      [['DS2c', 2], ['L3', 2]], [['L3', 4]], [['DM3g', 0], ['L3', 4]], [['DM3c', 1], ['L3', 1], ['DS3', 2]], [['L3', 2], ['DS3c', 2]],
    ],
    evals: [
      { id: 'DM1', type: 'DM', n: 1, g: 'DM1g', c: 'DM1c', after: 'L1', ch: 'الاتصال والاشتقاق', chFR: 'Continuité & dérivation' },
      { id: 'DS1', type: 'DS', n: 1, g: 'DS1', c: 'DS1c', after: 'L1', ch: 'الاتصال والاشتقاق ودراسة الدوال', chFR: 'Continuité & dérivation', comp: [['الاتصال', 50], ['الاشتقاق ودراسة الدوال', 50]] },
      { id: 'DM2', type: 'DM', n: 2, g: 'DM2g', c: 'DM2c', after: 'L2', ch: 'المتتاليات العددية', chFR: 'Suites numériques' },
      { id: 'DS2', type: 'DS', n: 2, g: 'DS2', c: 'DS2c', after: 'L2', ch: 'دراسة الدوال + المتتاليات العددية', chFR: 'Fonctions & suites', comp: [['دراسة الدوال', 40], ['المتتاليات العددية', 60]] },
      { id: 'DM3', type: 'DM', n: 3, g: 'DM3g', c: 'DM3c', after: 'L3', ch: 'الدوال الأصلية + الدوال اللوغاريتمية', chFR: 'Primitives & logarithmes' },
      { id: 'DS3', type: 'DS', n: 3, g: 'DS3', c: 'DS3c', after: 'L3', ch: 'الدوال الأصلية + الدوال اللوغاريتمية', chFR: 'Primitives & logarithmes', comp: [['الدوال الأصلية', 20], ['الدوال اللوغاريتمية', 80]] },
    ],
  },

  '2BECO_S2': {
    key: '2BECO_S2',
    trackCode: '2BECO',
    semester: 2,
    name: 'الثانية باكالوريا علوم اقتصادية وتدبير — الأسدس الثاني',
    nameFR: '2ème Bac Sciences Économiques & Gestion — Semestre II',
    short: '2BAC ÉCO · S2',
    cover: 'السنة الثانية من سلك الباكالوريا — مسلك العلوم الاقتصادية والتدبير',
    coverFR: r`2\textsuperscript{ème} Bac Sc. Éco.`,
    weeklyHours: 4,
    file: 'cahier_textes_2BAC_ECO_S2',
    defaultClasses: ['2BAC ECO1', '2BAC SGC1'],
    diagnosticItems: [
      { id: 'D1', badge: 'تذكير', ar: 'مراجعة الدوال اللوغاريتمية والدوال الأصلية', fr: 'Révision logarithmes et primitives' },
    ],
    chapters: [
      {
        id: 'L1',
        ar: 'الدوال الأسية',
        fr: 'Fonctions Exponentielles',
        h: 14,
        w: '1 – 4',
        capacities: [
          'حل معادلات ومتراجحات أسية وتوظيف النهايات الاعتيادية ودراسة دوال أسية وتطبيقها اقتصاديا',
        ],
        capacitiesFR: ['Résoudre équations/inéquations exponentielles et étudier des fonctions économiques'],
        sections: [
          {
            ar: 'I. الدالة الأسية النبيرية وتطبيقاتها',
            fr: 'I. Fonction exponentielle et applications',
            items: [
              { badge: 'نشاط بنائي', ar: r`نشاط تمهيدي: نمذجة نمو اقتصادي أسي ومقاربة الدالة العكسية لـ $\ln$`, fr: r`Activité : modélisation d’une croissance exponentielle et réciproque de $\ln$`, weight: 0.5 },
              { badge: 'تعريف', ar: r`تعريف $\exp$، الخاصيات الجبرية، وحل معادلات ومتراجحات أسية`, fr: 'Définition, propriétés, équations et inéquations', weight: 3 },
              { badge: 'خاصية', ar: r`النهايات الاعتيادية، مشتقة $e^u$، والدوال الأصلية لـ $u'e^u$`, fr: 'Limites usuelles, dérivée et primitives', weight: 3.5 },
              { badge: 'تطبيق', ar: 'دراسة دوال أسية وتطبيقات اقتصادية (النمو والتضخم والطلب)', fr: 'Étude complète et applications économiques', weight: 4.5 },
            ],
          },
        ],
      },
      {
        id: 'L2',
        ar: 'الحساب التكاملي',
        fr: 'Calcul Intégral',
        h: 12,
        w: '5 – 8',
        capacities: [
          'حساب التكاملات وتوظيف المكاملة بالأجزاء وحساب المساحات والقيمة المتوسطة لدالة',
        ],
        capacitiesFR: ['Calculer intégrales, IPP, aires planes et valeur moyenne'],
        sections: [
          {
            ar: 'I. التكامل، المكاملة بالأجزاء والمساحات',
            fr: 'I. Intégrale, IPP et aires',
            items: [
              { badge: 'نشاط بنائي', ar: 'نشاط تمهيدي: مقاربة مساحة تحت منحنى ومفهوم الفائض الاقتصادي عبر التكامل', fr: 'Activité : aire sous une courbe et surplus économique par intégrale', weight: 0.5 },
              { badge: 'تعريف', ar: 'التكامل، الخطانية، علاقة شال، الترتيب والقيمة المتوسطة', fr: 'Définition, propriétés et valeur moyenne', weight: 3 },
              { badge: 'طريقة', ar: 'المكاملة بالأجزاء وتطبيقاتها', fr: 'Intégration par parties', weight: 3.5 },
              { badge: 'تطبيق', ar: 'حساب المساحات وتطبيقات اقتصادية (فائض المستهلك والمنتج)', fr: 'Aires planes et surplus économique', weight: 3.5 },
            ],
          },
        ],
      },
      {
        id: 'L3',
        ar: 'حساب الاحتمالات',
        fr: 'Calcul des Probabilités',
        h: 15,
        w: '9 – 14',
        capacities: [
          'توظيف التعداد، الاحتمال الشرطي، الاستقلالية، المتغيرات العشوائية والقانون الحداني في مواضيع الامتحان الوطني',
        ],
        capacitiesFR: ['Maîtriser dénombrement, conditionnement, variables aléatoires et loi binomiale'],
        sections: [
          {
            ar: 'I. التعداد والاحتمال الشرطي',
            fr: 'I. Dénombrement et probabilités conditionnelles',
            items: [
              { badge: 'نشاط بنائي', ar: 'نشاط تمهيدي: شجرة الاختيارات وحساب احتمالات في وضعية مراقبة جودة', fr: 'Activité : arbre de choix et probabilités en contrôle qualité', weight: 0.5 },
              { badge: 'تعريف', ar: 'التعداد (الترتيبات، التبديلات، التأليفات) ونمذجة السحبات', fr: 'Dénombrement et types de tirages', weight: 3.5 },
              { badge: 'خاصية', ar: 'تساوي الاحتمالات، الاحتمال الشرطي، شجرة الاحتمالات والاستقلالية', fr: 'Équiprobabilité, conditionnement et indépendance', weight: 4 },
            ],
          },
          {
            ar: 'II. المتغيرات العشوائية والقانون الحداني',
            fr: 'II. Variables aléatoires et loi binomiale',
            items: [
              { badge: 'تعريف', ar: 'قانون الاحتمال، الأمل الرياضي، المغايرة والانحراف الطرازي', fr: 'Loi de probabilité, espérance, variance et écart-type', weight: 3.5 },
              { badge: 'مبرهنة', ar: 'القانون الحداني + مواضيع الامتحان الوطني لعلوم الاقتصاد والتدبير', fr: 'Loi binomiale et sujets du Bac Éco', weight: 4 },
            ],
          },
        ],
      },
    ],
    weeks: [
      [['L1', 4]], [['DM1g', 0], ['L1', 4]], [['DM1c', 1], ['L1', 3]], [['L1', 2], ['DS1', 2]], [['DS1c', 2], ['L1', 1], ['L2', 1]],
      [['DM2g', 0], ['L2', 4]], [['DM2c', 1], ['L2', 3]], [['L2', 4]], [['L3', 2], ['DS2', 2]], [['DS2c', 2], ['L3', 2]],
      [['DM3g', 0], ['L3', 4]], [['DM3c', 1], ['L3', 3]], [['L3', 2], ['DS3', 2]], [['DS3c', 2], ['L3', 2]],
    ],
    evals: [
      { id: 'DM1', type: 'DM', n: 1, g: 'DM1g', c: 'DM1c', after: 'L1', ch: 'الدوال الأسية', chFR: 'Fonctions exponentielles' },
      { id: 'DS1', type: 'DS', n: 1, g: 'DS1', c: 'DS1c', after: 'L1', ch: 'الدوال الأسية', chFR: 'Fonctions exponentielles', comp: [['الدوال الأسية', 100]] },
      { id: 'DM2', type: 'DM', n: 2, g: 'DM2g', c: 'DM2c', after: 'L2', ch: 'الحساب التكاملي', chFR: 'Calcul intégral' },
      { id: 'DS2', type: 'DS', n: 2, g: 'DS2', c: 'DS2c', after: 'L2', ch: 'الدوال الأسية + الحساب التكاملي', chFR: 'Exponentielles & intégrales', comp: [['الدوال الأسية', 40], ['الحساب التكاملي', 60]] },
      { id: 'DM3', type: 'DM', n: 3, g: 'DM3g', c: 'DM3c', after: 'L3', ch: 'حساب الاحتمالات', chFR: 'Probabilités' },
      { id: 'DS3', type: 'DS', n: 3, g: 'DS3', c: 'DS3c', after: 'L3', ch: 'حساب الاحتمالات + توليف', chFR: 'Probabilités & synthèse', comp: [['حساب الاحتمالات', 65], ['توليف (دوال وتكامل)', 35]] },
    ],
  },
};
