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
              { badge: 'نشاط بنائي', ar: 'أنشطة تذكيرية ومقاربة مبيانية لأنصاف المماسات ومشتقة مركب دالتين', fr: 'Activité : approche graphique des demi-tangentes et de la composée', weight: 0.75 },
              { badge: 'تذكير', ar: 'الاشتقاق في نقطة والتأويل الهندسي: معادلة المماس والتقريب التآلفي', fr: r`Dérivabilité en $x_0$, tangente et approximation affine`, weight: 0.75 },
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
        h: 8,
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
              { badge: 'نشاط بنائي', ar: 'تذكير ومقاربة مبيانية للرتابة والتقعر والفروع اللانهائية', fr: 'Activité : approche graphique des variations, concavité et branches infinies', weight: 1 },
              { badge: 'مبرهنة', ar: 'رتابة دالة قابلة للاشتقاق على مجال، ومطاريفها', fr: 'Sens de variation et extremums', weight: 1 },
              { badge: 'تعريف', ar: r`تقعر وتحدب منحنى ونقطة الانعطاف باستعمال $f''$`, fr: "Concavité, convexité et point d'inflexion", weight: 1 },
            ],
          },
          {
            ar: 'II. الفروع اللانهائية وعناصر التماثل',
            fr: 'II. Branches infinies et éléments de symétrie',
            items: [
              { badge: 'طريقة', ar: 'المقاربات الأفقية والعمودية والمائلة، والاتجاهات المقاربة (فروع شلجمية)', fr: 'Asymptotes et branches paraboliques', weight: 1.5 },
              { badge: 'خاصية', ar: 'محور تماثل ومركز تماثل منحنى دالة', fr: "Axe et centre de symétrie d'une courbe", weight: 0.75 },
              { badge: 'طريقة', ar: 'الوضع النسبي لمنحنى ومستقيم أو منحنيين', fr: "Position relative d'une courbe et d'une droite", weight: 0.75 },
            ],
          },
          {
            ar: 'III. دراسة دوال وتمثيلها المبياني',
            fr: 'III. Étude et représentation graphique',
            items: [
              { badge: 'تطبيق', ar: 'دراسة شاملة لدوال حدودية وجذرية ولاجذرية ومثلثية وتمثيلها', fr: 'Étude complète de fonctions usuelles et irrationnelles', weight: 1.25 },
              { badge: 'TICE', ar: 'استغلال المنحنى (وبرنام GeoGebra) لحل معادلات ومتراجحات مبيانيا', fr: 'Résolution graphique et vérification par GeoGebra', weight: 0.75 },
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
              { badge: 'نشاط بنائي', ar: 'نشاط تمهيدي: الانتقال العكسي من المشتقة إلى الدالة الأصلية عبر أمثلة بسيطة', fr: 'Activité : passage inverse de la dérivée à une primitive', weight: 0.35 },
              { badge: 'تعريف', ar: 'الدالة الأصلية لدالة على مجال، ووجودها لكل دالة متصلة', fr: 'Primitive sur un intervalle — existence', weight: 0.5 },
              { badge: 'خاصية', ar: r`مجموعة الدوال الأصلية $F+c$، والدالة الأصلية التي تحقق $F(x_0)=y_0$`, fr: 'Ensemble des primitives et condition initiale', weight: 0.5 },
            ],
          },
          {
            ar: 'II. العمليات والجدول',
            fr: 'II. Opérations et tableau',
            items: [
              { badge: 'خاصية', ar: r`الدالة الأصلية لـ $f+g$ و $\lambda f$، وجدول الدوال الأصلية الاعتيادية`, fr: 'Linéarité et tableau des primitives usuelles', weight: 0.5 },
              { badge: 'تطبيق', ar: r`الأشكال المركبة: $u'u^r$، $\frac{u'}{u^2}$، $\frac{u'}{\sqrt{u}}$، $u'\cdot(v'\circ u)$`, fr: 'Formes composées usuelles', weight: 0.65 },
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
              { badge: 'نشاط بنائي', ar: r`نشاط تمهيدي: البحث عن دالة تحويل الجداء إلى مجموع أو الدالة الأصلية لـ $\frac{1}{x}$ على $]0,+\infty[$`, fr: r`Activité : recherche d'une fonction transformant un produit en somme ou primitive de $\frac{1}{x}$`, weight: 0.75 },
              { badge: 'تعريف', ar: r`$\ln$ هي الدالة الأصلية لـ $x\mapsto\frac{1}{x}$ على $]0,+\infty[$ التي تنعدم في 1`, fr: r`Définition de $\ln$`, weight: 1 },
              { badge: 'خاصية', ar: r`الخاصيات الجبرية: $\ln(ab)$، $\ln\frac{a}{b}$، $\ln(a^r)$ — العدد $e$`, fr: 'Propriétés algébriques — le nombre e', weight: 1.25 },
              { badge: 'طريقة', ar: r`حل معادلات ومتراجحات ونظمات تتضمن $\ln$`, fr: 'Équations, inéquations et systèmes', weight: 1.25 },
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
        ar: 'الأعداد العقدية — الجزء الأول',
        fr: 'Nombres Complexes — Partie I',
        h: 8,
        w: '13 – 15',
        capacities: [
          'التمكن من الحساب الجبري في مجموعة الأعداد العقدية والتمثيل الهندسي للأعداد العقدية (اللّحق، المسافة، الاستقامية)',
          'تحديد مرافق عدد عقدي ومعياره وعمدته وكتابته على الشكل المثلثي وتطبيق صيغة موافر',
        ],
        capacitiesFR: [
          'Maîtriser la forme algébrique dans C et la représentation géométrique (affixe, distance, alignement)',
          'Déterminer conjugué, module, argument, forme trigonométrique et appliquer la formule de Moivre',
        ],
        sections: [
          {
            ar: 'I. الشكل الجبري والتمثيل الهندسي',
            fr: 'I. Forme algébrique et représentation géométrique',
            items: [
              { badge: 'نشاط بنائي', ar: r`نشاط تمهيدي: من المعادلة $x^2+1=0$ إلى بناء المجموعة $\mathbb{C}$`, fr: r`Activité : de l'équation $x^2+1=0$ à l'ensemble $\mathbb{C}$`, weight: 0.75 },
              { badge: 'تعريف', ar: r`المجموعة $\mathbb{C}$، الشكل الجبري $z=a+ib$، الجزء الحقيقي والتخيلي، تساوي عددين عقديين`, fr: r`L'ensemble $\mathbb{C}$, forme algébrique, égalité`, weight: 1 },
              { badge: 'تعريف', ar: 'التمثيل الهندسي: لحق نقطة، لحق متجهة، لحق منتصف قطعة', fr: "Affixe d'un point, d'un vecteur, du milieu", weight: 1 },
              { badge: 'خاصية', ar: r`العمليات في $\mathbb{C}$ وتأويلها الهندسي، واستقامية ثلاث نقط`, fr: 'Opérations, interprétation géométrique, alignement', weight: 1 },
            ],
          },
          {
            ar: 'II. المرافق والمعيار',
            fr: 'II. Conjugué et module',
            items: [
              { badge: 'خاصية', ar: 'مرافق عدد عقدي وخاصياته الجبرية والهندسية', fr: 'Conjugué et propriétés algébriques et géométriques', weight: 1 },
              { badge: 'خاصية', ar: r`معيار عدد عقدي وخاصياته، والمسافة $AB=|z_B-z_A|$ ومجموعة نقط`, fr: 'Module, propriétés, distance $AB=|z_B-z_A|$ et ensembles de points', weight: 1 },
            ],
          },
          {
            ar: 'III. العمدة والشكل المثلثي',
            fr: 'III. Argument et forme trigonométrique',
            items: [
              { badge: 'تعريف', ar: 'عمدة عدد عقدي غير منعدم، والشكل المثلثي $z=[r,\\theta]$', fr: 'Argument d’un complexe non nul et forme trigonométrique', weight: 1.25 },
              { badge: 'خاصية', ar: 'عمدة جداء وخارج وقوة، وصيغة موافر وتطبيقاتها', fr: 'Arguments, opérations et formule de Moivre', weight: 1 },
            ],
          },
        ],
      },
    ],
    weeks: [
      [['L1', 5]], [['L1', 5]], [['DM1g', 0], ['L1', 5]],
      [['DM1c', 1], ['L2', 4]], [['L2', 3], ['DS1', 2]],
      [['DS1c', 2], ['L3', 3]], [['DM2g', 0], ['L3', 5]],
      [['DM2c', 1], ['L4', 4]], [['L4', 5]], [['L4', 1], ['L5', 2], ['DS2', 2]],
      [['DS2c', 2], ['L6', 3]], [['DM3g', 0], ['L6', 5]],
      [['DM3c', 1], ['L6', 2], ['L7', 2]], [['L7', 3], ['DS3', 2]], [['L7', 3], ['DS3c', 2]],
    ],
    evals: [
      { id: 'DM1', type: 'DM', n: 1, g: 'DM1g', c: 'DM1c', after: 'L1', ch: 'النهايات والاتصال', chFR: 'Limites et continuité' },
      { id: 'DS1', type: 'DS', n: 1, g: 'DS1', c: 'DS1c', after: 'L2', ch: 'النهايات والاتصال + الاشتقاق', chFR: 'Limites, continuité & dérivation', comp: [['النهايات والاتصال', 50], ['الاشتقاق', 50]] },
      { id: 'DM2', type: 'DM', n: 2, g: 'DM2g', c: 'DM2c', after: 'L4', ch: 'دراسة الدوال + المتتاليات العددية', chFR: 'Étude des fonctions & suites' },
      { id: 'DS2', type: 'DS', n: 2, g: 'DS2', c: 'DS2c', after: 'L6', ch: 'دراسة الدوال + المتتاليات العددية + الدوال الأصلية', chFR: 'Étude des fonctions, suites & primitives', comp: [['دراسة الدوال', 40], ['المتتاليات العددية', 45], ['الدوال الأصلية', 15]] },
      { id: 'DM3', type: 'DM', n: 3, g: 'DM3g', c: 'DM3c', after: 'L7', ch: 'الدوال اللوغاريتمية + الأعداد العقدية (الجزء الأول)', chFR: 'Logarithmes & nombres complexes (Partie I)' },
      { id: 'DS3', type: 'DS', n: 3, g: 'DS3', c: 'DS3c', after: 'L7', ch: 'الدوال اللوغاريتمية + الأعداد العقدية (الجزء الأول)', chFR: 'Logarithmes & nombres complexes (Partie I)', comp: [['الدوال اللوغاريتمية', 55], ['الأعداد العقدية (الجزء الأول)', 45]] },
    ],
  },

  // =========================================================================
  // 2BAC SCIENCES EXPÉRIMENTALES — SEMESTRE 2 (55h + 15h = 70h, 14 semaines)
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
        ar: 'الأعداد العقدية — الجزء الثاني',
        fr: 'Nombres Complexes — Partie II',
        h: 5,
        w: '1',
        capacities: [
          'استعمال الترميز الأسي $e^{i\\theta}$ وصيغتي أولير في الإخطاط والتحويلات المثلثية، وحل معادلات الدرجة الثانية في $\\mathbb{C}$',
          'التعرف على الكتابة العقدية للإزاحة والتحاكي والدوران وتأويل $\\frac{z_C-z_A}{z_B-z_A}$ هندسيا',
        ],
        capacitiesFR: [
          "Utiliser la notation exponentielle $e^{i\\theta}$, les formules d'Euler (linéarisation) et résoudre des équations du 2nd degré dans C",
          'Traduire translation, homothétie, rotation et interpréter géométriquement $(z_C-z_A)/(z_B-z_A)$',
        ],
        sections: [
          {
            ar: 'I. الترميز الأسي والمعادلات من الدرجة الثانية في $\\mathbb{C}$',
            fr: 'I. Notation exponentielle et équations du 2nd degré',
            items: [
              { badge: 'نشاط بنائي', ar: r`نشاط استكشافي: من الشكل المثلثي إلى الترميز الأسي $e^{i\theta}$ وصيغتي أولير`, fr: r`Activité : passage de la forme trigonométrique à $e^{i\theta}$ et formules d'Euler`, weight: 0.5 },
              { badge: 'تذكير', ar: 'تذكير بالشكل المثلثي، العمدة، وصيغة موافر (مكتسبات الجزء الأول)', fr: 'Rappels : forme trigonométrique, argument et Moivre', weight: 0.5 },
              { badge: 'تعريف', ar: r`الترميز الأسي $e^{i\theta}$ وصيغتا أولير، وتطبيقات (الإخطاط والتحويلات)`, fr: "Notation exponentielle, formules d'Euler et linéarisation", weight: 1 },
              { badge: 'طريقة', ar: r`حل المعادلة من الدرجة الثانية ذات المعاملات الحقيقية في $\mathbb{C}$`, fr: 'Équation du second degré à coefficients réels dans C', weight: 1 },
            ],
          },
          {
            ar: 'II. التحويلات الاعتيادية والتأويل الهندسي',
            fr: 'II. Transformations usuelles et interprétation géométrique',
            items: [
              { badge: 'خاصية', ar: 'الكتابة العقدية للإزاحة والتحاكي والدوران', fr: 'Écriture complexe : translation, homothétie, rotation', weight: 1.25 },
              { badge: 'تطبيق', ar: r`التأويل الهندسي لـ $\frac{z_C-z_A}{z_B-z_A}$: الاستقامية، التعامد، طبيعة مثلث، التداور + تمارين وطنية`, fr: r`Interprétation de $\frac{c-a}{b-a}$ : alignement, orthogonalité, cocyclicité`, weight: 1 },
            ],
          },
        ],
      },
      {
        id: 'L2',
        ar: 'الدوال الأسية',
        fr: 'Fonctions Exponentielles',
        h: 10,
        w: '2 – 3',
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
              { badge: 'تطبيق', ar: 'دراسة دوال أسية: مجموعة التعريف، النهايات، التغيرات والفروع اللانهائية والمنحنى', fr: 'Étude complète de fonctions exponentielles et courbes', weight: 1 },
              { badge: 'تطبيق', ar: 'مسائل وطنية توليفية تجمع الدالة الأسية واللوغاريتم والمتتاليات', fr: 'Problèmes de synthèse Bac National (exp, ln et suites)', weight: 1 },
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
        id: 'L3',
        ar: 'المعادلات التفاضلية',
        fr: 'Équations Différentielles',
        h: 4,
        w: '4 – 5',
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
              { badge: 'نشاط بنائي', ar: 'وضعية انطلاق فيزيائية (التناقص الإشعاعي أو تفريغ مكثف) لبناء مفهوم المعادلة التفاضلية', fr: "Activité : situation physique introduisant la notion d'EDO", weight: 0.5 },
              { badge: 'تعريف', ar: r`مفهوم المعادلة التفاضلية وحل المعادلة $y'=ay$`, fr: r`Notion d'EDO et résolution de $y'=ay$`, weight: 0.5 },
              { badge: 'مبرهنة', ar: r`الحل العام للمعادلة $y'=ay+b$ والحل الوحيد الذي يحقق $y(x_0)=y_0$`, fr: r`Solution générale de $y'=ay+b$ et condition initiale`, weight: 0.75 },
            ],
          },
          {
            ar: r`II. المعادلة التفاضلية من الرتبة الثانية $y''+ay'+by=0$`,
            fr: r`II. Équation différentielle du 2nd ordre $y''+ay'+by=0$`,
            items: [
              { badge: 'مبرهنة', ar: r`المعادلة المميزة $r^2+ar+b=0$ ومناقشة الحلول حسب إشارة $\Delta$ ($\Delta>0$, $\Delta=0$, $\Delta<0$)`, fr: 'Équation caractéristique et discussion selon le signe de Δ', weight: 1.25 },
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
        w: '5 – 7',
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
        w: '8 – 11',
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
              { badge: 'نشاط بنائي', ar: 'نشاط تمهيدي: تمديد الجداء السلمي من المستوى إلى الفضاء واستكشاف المتجهة المنظمية', fr: "Activité : extension du produit scalaire à l'espace et vecteur normal", weight: 0.75 },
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
              { badge: 'طريقة', ar: 'الوضع النسبي لفلكة ومستوى (التقاطع دائرة، المستوى المماس في نقطة)', fr: 'Intersection sphère-plan et plan tangent', weight: 1.5 },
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
        w: '11 – 13',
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
              { badge: 'نشاط بنائي', ar: 'نشاط استكشافي: شجرة الاختيارات والمبدأ الأساسي للتعداد (مبدأ الجداء)', fr: 'Activité : arbre de choix et principe fondamental du dénombrement', weight: 1 },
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
        w: '13 – 14',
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
      [['L1', 5]], [['DM1g', 0], ['L2', 5]], [['DM1c', 1], ['L2', 4]],
      [['L2', 1], ['L3', 2], ['DS1', 2]], [['DS1c', 2], ['L3', 2], ['L4', 1]],
      [['DM2g', 0], ['L4', 5]], [['DM2c', 1], ['L4', 4]], [['L5', 5]],
      [['L5', 3], ['DS2', 2]], [['DS2c', 2], ['L5', 3]],
      [['DM3g', 0], ['L5', 1], ['L6', 4]], [['DM3c', 1], ['L6', 4]],
      [['L6', 2], ['L7', 1], ['DS3', 2]], [['DS3c', 2], ['L7', 3]],
    ],
    evals: [
      { id: 'DM1', type: 'DM', n: 1, g: 'DM1g', c: 'DM1c', after: 'L1', ch: 'الأعداد العقدية (الجزء الثاني) + الدوال الأسية', chFR: 'Nombres complexes (Partie II) & exponentielles' },
      { id: 'DS1', type: 'DS', n: 1, g: 'DS1', c: 'DS1c', after: 'L3', ch: 'الأعداد العقدية (الجزء الثاني) + الدوال الأسية + المعادلات التفاضلية', chFR: 'Complexes (II), exponentielles & équations différentielles', comp: [['الأعداد العقدية (الجزء الثاني)', 35], ['الدوال الأسية', 45], ['المعادلات التفاضلية', 20]] },
      { id: 'DM2', type: 'DM', n: 2, g: 'DM2g', c: 'DM2c', after: 'L4', ch: 'الحساب التكاملي + الهندسة الفضائية', chFR: 'Calcul intégral & géométrie dans l’espace' },
      { id: 'DS2', type: 'DS', n: 2, g: 'DS2', c: 'DS2c', after: 'L5', ch: 'الحساب التكاملي + الهندسة الفضائية', chFR: 'Calcul intégral & géométrie dans l’espace', comp: [['الحساب التكاملي', 45], ['الهندسة الفضائية', 55]] },
      { id: 'DM3', type: 'DM', n: 3, g: 'DM3g', c: 'DM3c', after: 'L6', ch: 'الهندسة الفضائية + حساب الاحتمالات', chFR: 'Espace & probabilités' },
      { id: 'DS3', type: 'DS', n: 3, g: 'DS3', c: 'DS3c', after: 'L6', ch: 'حساب الاحتمالات + مراجعة توليفية (امتحان تجريبي)', chFR: 'Probabilités & examen blanc', comp: [['حساب الاحتمالات', 55], ['توليف (دوال / عقدية)', 45]] },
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
              { badge: 'نشاط بنائي', ar: 'نشاط مبياني وعددي حول الاتصال، نقط الانقطاع والتمديد بالاتصال', fr: 'Activité : approche graphique de la continuité et du prolongement', weight: 1 },
              { badge: 'تعريف', ar: 'الاتصال في نقطة وعلى مجال — الاتصال على اليمين واليسار', fr: 'Continuité en un point, à droite/gauche et sur un intervalle', weight: 1.25 },
              { badge: 'تعريف', ar: 'التمديد بالاتصال لدالة في نقطة $x_0$', fr: 'Prolongement par continuité en un point', weight: 1 },
              { badge: 'خاصية', ar: 'العمليات على الدوال المتصلة ومركب دالتين متصلتين', fr: 'Opérations et composition de fonctions continues', weight: 1.25 },
              { badge: 'خاصية', ar: 'صورة قطعة ومجال بدالة متصلة وبدالة متصلة ورتيبة قطعا', fr: "Image d'un segment et d'un intervalle par une fonction continue", weight: 1.25 },
              { badge: 'مبرهنة', ar: 'مبرهنة القيم الوسيطية (T.V.I) وتأطير الحل بالتفرع الثنائي', fr: 'Théorème des valeurs intermédiaires (T.V.I.) et dichotomie', weight: 1.5 },
            ],
          },
          {
            ar: r`II. الدالة العكسية، الجذر النوني ودالة $\arctan$`,
            fr: r`II. Bijection réciproque, racine $n$-ième et $\arctan$`,
            items: [
              { badge: 'مبرهنة', ar: 'الدالة العكسية لدالة متصلة ورتيبة قطعا (التقابل والاتصال والرتابة)', fr: 'Théorème de la bijection réciproque', weight: 1.25 },
              { badge: 'تعريف', ar: r`دالة الجذر من الرتبة $n$ ($\sqrt[n]{x}$) وخاصياتها الجبرية`, fr: r`Fonction racine $n$-ième et propriétés algébriques`, weight: 1.25 },
              { badge: 'طريقة', ar: 'القوى الجذرية $x^r$ وحساب النهايات وحل معادلات تتضمن جذورا نونية', fr: 'Puissances rationnelles $x^r$ et calcul de limites', weight: 1.25 },
              { badge: 'تعريف', ar: r`الدالة $\arctan$: التعريف، الرتابة، المنحنى والنهايات المرجعية`, fr: r`Fonction $\arctan$ : définition, courbe et limites`, weight: 1.25 },
              { badge: 'خاصية', ar: r`الخاصيات الجبرية لـ $\arctan$ ($\arctan x + \arctan\frac{1}{x}$ ومعادلات مثلثية عكسية)`, fr: r`Propriétés algébriques de $\arctan$ et équations associées`, weight: 1.5 },
              { badge: 'تطبيق', ar: r`تمارين معمقة حول الاتصال، T.V.I والدالة $\arctan$`, fr: 'Exercices approfondis (continuité, T.V.I., arctan)', weight: 1.25 },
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
              { badge: 'نشاط بنائي', ar: 'تذكير واستكشاف هندسي لأنصاف المماسات وانعدام المشتقة في مطراف', fr: 'Activité : demi-tangentes, extremums et tangentes horizontales', weight: 1 },
              { badge: 'خاصية', ar: 'الاشتقاق في نقطة، على اليمين واليسار، ومشتقة مركب دالتين', fr: 'Dérivabilité, demi-tangentes et dérivée d’une composée', weight: 1.25 },
              { badge: 'مبرهنة', ar: 'قابلية اشتقاق الدالة العكسية ومشتقتها $(f^{-1})\'$', fr: 'Dérivabilité et dérivée de la bijection réciproque', weight: 1.25 },
              { badge: 'خاصية', ar: r`مشتقة $\sqrt[n]{u}$ والقوى الجذرية $u^r$ ومشتقة $\arctan(u)$`, fr: r`Dérivées de $\sqrt[n]{u}$, $u^r$ et $\arctan(u)$`, weight: 1.5 },
              { badge: 'خاصية', ar: 'المشتقات المتتالية من الرتبة $n$ وصيغة لايبنيتز بالاستدلال بالترجع', fr: 'Dérivées successives d’ordre $n$ et formule de Leibniz', weight: 1.25 },
            ],
          },
          {
            ar: 'II. مبرهنة رول، التزايدات المنتهية ودراسة الدوال',
            fr: 'II. Théorème de Rolle, T.A.F., I.A.F. et courbes',
            items: [
              { badge: 'مبرهنة', ar: 'مبرهنة رول وتأويلها الهندسي وتطبيقاتها على انعدام المشتقة', fr: 'Théorème de Rolle et applications', weight: 1.25 },
              { badge: 'مبرهنة', ar: 'مبرهنة التزايدات المنتهية (T.A.F) وتأويلها الهندسي', fr: 'Théorème des accroissements finis (T.A.F.)', weight: 1.5 },
              { badge: 'مبرهنة', ar: 'متفاوتة التزايدات المنتهية (I.A.F) وصيغتها الحدية', fr: 'Inégalité des accroissements finis (I.A.F.)', weight: 1.25 },
              { badge: 'طريقة', ar: 'تطبيقات T.A.F وI.A.F في حساب النهايات وإثبات المتفاوتات ودراسة الرتابة', fr: 'Applications de T.A.F./I.A.F. (limites, inégalités, monotonie)', weight: 1.5 },
              { badge: 'خاصية', ar: 'التقعر، التحدب ونقط الانعطاف باستعمال المشتقة الثانية', fr: "Concavité, convexité et points d'inflexion via $f''$", weight: 1.25 },
              { badge: 'طريقة', ar: 'الفروع اللانهائية، المقاربات وعناصر التماثل لمنحنى دالة', fr: 'Branches infinies, asymptotes et éléments de symétrie', weight: 1.25 },
              { badge: 'تطبيق', ar: 'دراسة شاملة لدوال معقدة ولاجذرية ومثلثية وتمثيلها المبياني', fr: 'Étude complète de fonctions usuelles, irrationnelles et trigonométriques', weight: 1.5 },
              { badge: 'تطبيق', ar: 'استغلال المنحنى وحل المعادلات البارامترية مبيانيا', fr: 'Exploitation graphique et équations paramétriques', weight: 1.25 },
              { badge: 'TICE', ar: 'المعاينة والمقارنة الهندسية للتماس والانعطاف عبر GeoGebra', fr: 'Visualisation dynamique de tangentes et inflexions (GeoGebra)', weight: 1 },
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
              { badge: 'نشاط بنائي', ar: 'استكشاف عددي ومبياني لتقارب متتاليتين متقاربتين نحو نفس النهاية', fr: 'Activité : approche numérique de deux suites adjacentes', weight: 1 },
              { badge: 'تذكير', ar: 'النهايات المرجعية والعمليات الجبرية على نهايات المتتاليات', fr: 'Limites de référence et opérations sur les limites', weight: 1.25 },
              { badge: 'خاصية', ar: 'مصاديق التقارب: الرتابة والمحدودية، المقارنة والتأطير', fr: 'Critères de convergence : monotonie, comparaison et encadrement', weight: 1.5 },
              { badge: 'تعريف', ar: 'المتتاليتان المحاذيتان ومبرهنة تقاربهما نحو نفس النهاية', fr: 'Suites adjacentes et théorème de convergence', weight: 1.5 },
              { badge: 'تطبيق', ar: r`تطبيقات: متتاليات المجاميع $\sum \frac{1}{k^2}$ وتقريب العدد $e$`, fr: 'Applications : sommes partielles et approximation de $e$', weight: 1.25 },
            ],
          },
          {
            ar: r`II. المتتاليات الترجعية وتوظيف I.A.F`,
            fr: r`II. Suites récurrentes et application de l'I.A.F.`,
            items: [
              { badge: 'خاصية', ar: r`نهاية المتتالية $v_n=f(u_n)$ عند اتصال الدالة $f$`, fr: 'Image d’une suite par une fonction continue', weight: 1 },
              { badge: 'مبرهنة', ar: r`المتتالية الترجعية $u_{n+1}=f(u_n)$ والنقطة الصامدة $f(\ell)=\ell$`, fr: 'Suites récurrentes $u_{n+1}=f(u_n)$ et point fixe', weight: 1.25 },
              { badge: 'طريقة', ar: r`توظيف متفاوتة التزايدات المنتهية ($|f'(x)|\le k < 1$) لإثبات التقارب وتحديد النهاية`, fr: "Utilisation de l'I.A.F. pour prouver la convergence", weight: 1.5 },
              { badge: 'طريقة', ar: r`تقدير الخطأ والرتابة وتوظيف متتالية مساعدة في متتاليات ترجعية`, fr: "Majoration de l'erreur $|u_n-\\ell|$ et suite auxiliaire", weight: 1.25 },
              { badge: 'تطبيق', ar: 'مسائل وطنية ع.ر: متتاليات مرتبطة بدوال (الجزء 1)', fr: 'Problèmes de synthèse Bac SM (suites et fonctions 1)', weight: 1.25 },
              { badge: 'تطبيق', ar: 'مسائل وطنية ع.ر: التوليف مع مصاديق التقارب والمجاميع (الجزء 2)', fr: 'Problèmes de synthèse Bac SM (suites et fonctions 2)', weight: 1.25 },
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
              { badge: 'تذكير', ar: 'الدوال الأصلية وجدول الدوال الأصلية الاعتيادية والمركبة', fr: 'Primitives usuelles et formes composées', weight: 1.25 },
              { badge: 'نشاط بنائي', ar: r`تقديم $\ln$ كدالة أصلية لـ $\frac{1}{x}$ على $]0,+\infty[$ تنعدم في $1$`, fr: r`Activité : construction de $\ln$ comme primitive de $1/x$`, weight: 1 },
              { badge: 'تعريف', ar: r`دالة اللوغاريتم النبيري $\ln$ والخاصيات الجبرية وحل المعادلات`, fr: r`Fonction $\ln$, propriétés algébriques et équations`, weight: 1.25 },
              { badge: 'خاصية', ar: r`النهايات المرجعية لـ $\ln$ ومشتقة $\ln|u|$ والدوال الأصلية لـ $\frac{u'}{u}$`, fr: r`Limites usuelles, dérivée de $\ln|u|$ et primitives de $u'/u$`, weight: 1.5 },
              { badge: 'تعريف', ar: r`اللوغاريتم للأساس $a$ ودراسة دوال لوغاريتمية معمقة`, fr: r`Logarithme de base $a$ et études approfondies`, weight: 1.5 },
            ],
          },
          {
            ar: 'II. الدوال الأسية ودوال القوى',
            fr: 'II. Fonctions exponentielles et fonctions puissances',
            items: [
              { badge: 'تعريف', ar: r`الدالة الأسية النبيرية $\exp$ وخاصياتها الجبرية ومعادلات أسية`, fr: r`Fonction exponentielle $\exp$, propriétés et équations`, weight: 1.5 },
              { badge: 'خاصية', ar: r`التزايدات المقارنة ($e^x/x^n$, $x^n e^x$) ومشتقة $e^u$ وأصليات $u'e^u$`, fr: r`Croissances comparées, dérivée de $e^u$ et primitives de $u'e^u$`, weight: 1.5 },
              { badge: 'تعريف', ar: r`الدالة الأسية للأساس $a$ ($a^x$) ودوال القوى $x^\alpha$ و$u(x)^{v(x)}$`, fr: r`Fonctions $a^x$, $x^\alpha$ et $u(x)^{v(x)}$`, weight: 1.5 },
              { badge: 'تطبيق', ar: 'دراسة عائلات الدوال البارامترية $f_n$ (مقاربات، مطاريف وتغير)', fr: 'Familles de fonctions paramétriques $f_n$ : variations et asymptotes', weight: 1.5 },
              { badge: 'تطبيق', ar: 'متتاليات الجذور $u_n$ المرتبطة بـ $f_n(x)=0$ وسرعة تقاربها', fr: 'Suites de solutions de $f_n(x)=0$ et convergence', weight: 1.5 },
            ],
          },
          {
            ar: 'III. المعادلات التفاضلية والتوليف',
            fr: 'III. Équations différentielles et synthèse',
            items: [
              { badge: 'مبرهنة', ar: r`المعادلة التفاضلية من الرتبة الأولى $y'=ay+b$ والشرط البدئي`, fr: 'EDO du 1er ordre $y\'=ay+b$ et condition initiale', weight: 1.25 },
              { badge: 'مبرهنة', ar: r`المعادلة التفاضلية من الرتبة الثانية $y''+ay'+by=0$ (المعادلة المميزة)`, fr: 'EDO du 2nd ordre $y\'\'+ay\'+by=0$ et équation caractéristique', weight: 1.5 },
              { badge: 'طريقة', ar: 'تطبيقات: شروط بدئية وتغيير الدالة المجهولة في معادلات تفاضلية', fr: 'Conditions initiales et changement de fonction inconnue', weight: 1.25 },
              { badge: 'تطبيق', ar: 'مسألة توليفية ع.ر: دالة لوغاريتمية/أسية + متتالية (الجزء 1)', fr: 'Problème de synthèse Bac SM : analyse (1)', weight: 1.25 },
              { badge: 'تطبيق', ar: 'مسألة توليفية ع.ر: دراسة التغير والمعادلات التفاضلية (الجزء 2)', fr: 'Problème de synthèse Bac SM : analyse et EDO (2)', weight: 1.25 },
              { badge: 'TICE', ar: 'مقارنة التزايدات وعائلات $f_n$ عبر GeoGebra', fr: 'Exploration graphique des familles $f_n$ avec GeoGebra', weight: 1 },
              { badge: 'تطبيق', ar: 'تمارين دعم وتعميق حول اللوغاريتمية والأسية والمعادلات التفاضلية', fr: 'Consolidation et approfondissement (Bac SM)', weight: 0.5 },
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
              { badge: 'نشاط بنائي', ar: r`تمديد $\mathbb{R}$ إلى $\mathbb{C}$ والتمثيل الهندسي في المستوى العقدي`, fr: r`Activité : construction de $\mathbb{C}$ et plan complexe`, weight: 1 },
              { badge: 'تعريف', ar: r`الشكل الجبري، المرافق، المعيار والعمدة في $\mathbb{C}$`, fr: 'Forme algébrique, conjugué, module et argument', weight: 1.25 },
              { badge: 'تعريف', ar: 'الشكل المثلثي والشكل الأسي $re^{i\\theta}$ والعمليات على العمد', fr: 'Formes trigonométrique et exponentielle $re^{i\\theta}$', weight: 1.5 },
              { badge: 'خاصية', ar: 'صيغة موافر وصيغتا أولير (الإخطاط وتطبيقات في الحساب المثلثي)', fr: 'Formules de Moivre et d’Euler, linéarisation', weight: 1.5 },
            ],
          },
          {
            ar: r`II. الجذور من الرتبة $n$ والمعادلات في $\mathbb{C}$`,
            fr: r`II. Racines $n$-ièmes et équations dans $\mathbb{C}$`,
            items: [
              { badge: 'مبرهنة', ar: r`الجذور من الرتبة $n$ للوحدة ($\mathbb{U}_n$) وخصائصها الجبرية والهندسية`, fr: r`Racines $n$-ièmes de l'unité ($\mathbb{U}_n$)`, weight: 1.5 },
              { badge: 'طريقة', ar: r`تحديد الجذور من الرتبة $n$ لعدد عقدي غير منعدم وتمثيلها الهندسي`, fr: r`Racines $n$-ièmes d'un complexe non nul`, weight: 1.5 },
              { badge: 'طريقة', ar: 'تحديد الجذرين المربعين لعدد عقدي جبريا ومثلثيا', fr: 'Calcul des racines carrées d’un nombre complexe', weight: 1.25 },
              { badge: 'طريقة', ar: r`حل المعادلة $az^2+bz+c=0$ ذات المعاملات العقدية في $\mathbb{C}$`, fr: 'Équation du 2nd degré à coefficients complexes', weight: 1.5 },
              { badge: 'تطبيق', ar: 'حل معادلات من درجة عليا تؤول إلى الدرجة الثانية في $\\mathbb{C}$', fr: 'Équations de degré supérieur réductibles dans $\\mathbb{C}$', weight: 1.25 },
            ],
          },
          {
            ar: 'III. التطبيقات الهندسية والتحويلات',
            fr: 'III. Géométrie complexe et transformations',
            items: [
              { badge: 'خاصية', ar: 'الاستقامية، التعامد، طبيعة المثلث وتداور أربع نقط في المستوى العقدي', fr: 'Alignement, orthogonalité, nature de triangle et cocyclicité', weight: 1.5 },
              { badge: 'طريقة', ar: 'تحديد مجموعات النقط باستعمال المعيار والعمدة والمرافق', fr: 'Détermination de lieux géométriques complexes', weight: 1.25 },
              { badge: 'خاصية', ar: 'الكتابة العقدية للإزاحة والتحاكي وتحديد عناصرهما المميزة', fr: 'Écriture complexe de la translation et de l’homothétie', weight: 1.25 },
              { badge: 'خاصية', ar: 'الكتابة العقدية للدوران وتطبيقاته في الإثبات الهندسي', fr: 'Écriture complexe de la rotation et applications', weight: 1.25 },
              { badge: 'مبرهنة', ar: r`التشابه المباشر $z'=az+b$ ($a\in\mathbb{C}^*$) وعناصره المميزة (المركز، النسبة، الزاوية)`, fr: "Similitude directe $z'=az+b$ et éléments caractéristiques", weight: 1.5 },
              { badge: 'تطبيق', ar: 'تركيب التحويلات ومسائل وطنية ع.ر حول الأعداد العقدية (1)', fr: 'Composition de transformations et sujets Bac SM (1)', weight: 1.25 },
              { badge: 'تطبيق', ar: 'مسائل وطنية ع.ر توليفية حول العقدية والهندسة (2)', fr: 'Problèmes de synthèse Bac SM (2)', weight: 1.25 },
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
              { badge: 'نشاط بنائي', ar: 'مقاربة المساحة تحت منحنى دالة متصلة ومفهوم التكامل كحد مجموع', fr: "Activité : aire sous une courbe et approche de l'intégrale", weight: 1 },
              { badge: 'تعريف', ar: 'تعريف التكامل، الخطانية، وعلاقة شال', fr: 'Définition de l’intégrale, linéarité et relation de Chasles', weight: 1.25 },
              { badge: 'خاصية', ar: 'التكامل والترتيب، التأطير، القيمة المتوسطة ومتفاوتة القيمة المتوسطة', fr: 'Positivité, encadrement et valeur moyenne', weight: 1.25 },
              { badge: 'طريقة', ar: 'حساب التكامل باستعمال الدوال الأصلية والتفكيك إلى عناصر بسيطة', fr: 'Calcul par primitives et décomposition en éléments simples', weight: 1.25 },
              { badge: 'طريقة', ar: 'تقنية المكاملة بالأجزاء (البسيطة والمتكررة)', fr: 'Intégration par parties (simple et itérée)', weight: 1.5 },
              { badge: 'طريقة', ar: 'تقنية تغيير المتغير (الاستبدال) في حساب التكامل', fr: 'Technique du changement de variable', weight: 1.5 },
            ],
          },
          {
            ar: 'II. الدوال المعرفة بتكامل ومجاميع ريمان',
            fr: 'II. Fonctions définies par intégrale et sommes de Riemann',
            items: [
              { badge: 'مبرهنة', ar: r`دراسة الدالة $F(x)=\int_a^x f(t)\,dt$ (اتصال واشتقاق الدالة الأصلية)`, fr: r`Fonction $F(x)=\int_a^x f(t)\,dt$ et dérivation`, weight: 1.25 },
              { badge: 'مبرهنة', ar: r`اشتقاق ودراسة الدالة $G(x)=\int_{v(x)}^{u(x)} f(t)\,dt$`, fr: r`Dérivée et variations de $G(x)=\int_{v(x)}^{u(x)} f(t)\,dt$`, weight: 1.5 },
              { badge: 'تطبيق', ar: 'دراسة شاملة لدوال معرفة بتكامل (النهايات، التغيرات والتقعر)', fr: 'Étude complète de fonctions définies par une intégrale', weight: 1.5 },
              { badge: 'مبرهنة', ar: r`مجاميع ريمان: $\lim_{n\to+\infty}\frac{b-a}{n}\sum_{k=0}^{n-1}f(a+k\frac{b-a}{n})=\int_a^b f(x)\,dx$`, fr: 'Sommes de Riemann : théorème de convergence', weight: 1.5 },
              { badge: 'تطبيق', ar: 'تطبيق مجاميع ريمان في حساب نهايات متتاليات غير اعتيادية', fr: 'Calcul de limites de suites à l’aide des sommes de Riemann', weight: 1.25 },
              { badge: 'خاصية', ar: 'حساب المساحات المستوية (محور الأفاصيل، منحنيان، وحدة المساحة)', fr: 'Calcul d’aires planes et unités d’aire', weight: 1.25 },
              { badge: 'خاصية', ar: 'حساب حجوم مجسمات الدوران والمجسمات في الفضاء بالتكامل', fr: 'Volumes de solides de révolution', weight: 1.25 },
              { badge: 'تطبيق', ar: 'متتاليات معرفة بتكامل: الرتابة، التأطير والتقارب (1)', fr: 'Suites définies par une intégrale : monotonie et limites (1)', weight: 1.25 },
              { badge: 'تطبيق', ar: 'متتاليات معرفة بتكامل وعلاقات الترجع (2)', fr: 'Suites intégrales et relations de récurrence (2)', weight: 1.25 },
              { badge: 'TICE', ar: 'تقريب التكامل بطريقة المستطيلات وأشبه المنحرف عبر GeoGebra', fr: 'Approximation numérique d’intégrales (GeoGebra)', weight: 0.75 },
              { badge: 'تطبيق', ar: 'مسائل توليفية من الامتحان الوطني للعلوم الرياضية', fr: 'Problèmes de synthèse Bac SM', weight: 1.5 },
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
              { badge: 'نشاط بنائي', ar: 'أنشطة استكشافية حول التوافقات وحل معادلات عددية بمجهولين صحيحين', fr: 'Activité : congruences et introduction aux équations diophantiennes', weight: 1 },
              { badge: 'تذكير', ar: 'قابلية القسمة في $\\mathbb{Z}$، القسمة الإقليدية والموافقات بترديد $n$', fr: 'Divisibilité, division euclidienne et congruences modulo $n$', weight: 1.25 },
              { badge: 'خاصية', ar: 'خوارزمية إقليدس، القاسم المشترك الأكبر PGCD والمضاعف المشترك الأصغر PPCM', fr: 'Algorithme d’Euclide, PGCD et PPCM dans $\\mathbb{Z}$', weight: 1.5 },
              { badge: 'مبرهنة', ar: 'الأعداد الأولية فيما بينها ومبرهنة بيزو وتطبيقاتها', fr: 'Entiers premiers entre eux et théorème de Bézout', weight: 1.5 },
              { badge: 'مبرهنة', ar: 'مبرهنة غوص ونتائجها على قابلية القسمة والجداءات', fr: 'Théorème de Gauss et corollaires', weight: 1.5 },
              { badge: 'طريقة', ar: r`حل المعادلة الديوفنتية $ax+by=c$ في $\mathbb{Z}^2$`, fr: 'Résolution de l’équation diophantienne $ax+by=c$', weight: 1.5 },
              { badge: 'طريقة', ar: 'حل نظمات الموافقات وتطبيق مبرهنة البواقي الصينية البسيطة', fr: 'Systèmes de congruences dans $\\mathbb{Z}$', weight: 1.25 },
            ],
          },
          {
            ar: 'II. الأعداد الأولية، فيرما ونظمات العد',
            fr: 'II. Nombres premiers, Fermat et numération',
            items: [
              { badge: 'مبرهنة', ar: 'الأعداد الأولية والمبرهنة الأساسية في الحسابيات (التفكيك الوحيد)', fr: 'Nombres premiers et théorème fondamental de l’arithmétique', weight: 1.5 },
              { badge: 'خاصية', ar: 'تطبيقات التفكيك في تحديد القواسم، PGCD و PPCM لأعداد متعددة', fr: 'Applications de la décomposition en facteurs premiers', weight: 1.25 },
              { badge: 'مبرهنة', ar: 'مبرهنة فيرما الصغرى (البرهان والتطبيقات على الموافقات)', fr: 'Petit théorème de Fermat et démonstration', weight: 1.5 },
              { badge: 'خاصية', ar: r`الحساب في $\mathbb{Z}/p\mathbb{Z}$ حيث $p$ أولي وحل المعادلات المعيارية في $\mathbb{Z}/n\mathbb{Z}$ (دون بنية جبرية، تؤجَّل إلى درس البنيات)`, fr: r`Arithmétique dans $\mathbb{Z}/p\mathbb{Z}$ et équations modulaires`, weight: 1.5 },
              { badge: 'تعريف', ar: 'نظمات العد ذات الأساس $b$ والتمثيل والعمليات في الأساس $b$', fr: 'Systèmes de numération en base $b$ et conversions', weight: 1.25 },
              { badge: 'طريقة', ar: 'مصاديق قابلية القسمة في نظمة العد العشري وفي أساس $b$', fr: 'Critères de divisibilité en base 10 et en base $b$', weight: 1.25 },
              { badge: 'تطبيق', ar: 'تطبيقات معمقة لمبرهنة فيرما والتشفير (RSA مبسط)', fr: 'Applications de Fermat et initiation au chiffrement', weight: 1.25 },
              { badge: 'تطبيق', ar: 'معادلات ديوفنتية غير خطية وبراهين أولية في $\\mathbb{Z}$', fr: 'Équations diophantiennes non linéaires et raisonnements', weight: 1.25 },
              { badge: 'تطبيق', ar: 'مسائل وطنية ع.ر في الحسابيات (الجزء 1: بيزو وغوص)', fr: 'Sujets Bac SM en arithmétique (1)', weight: 1.5 },
              { badge: 'تطبيق', ar: 'مسائل وطنية ع.ر في الحسابيات (الجزء 2: فيرما والموافقات)', fr: 'Sujets Bac SM en arithmétique (2)', weight: 1.25 },
              { badge: 'تطبيق', ar: 'مراجعة وتوليف ختامي لمحور الحسابيات', fr: 'Synthèse et consolidation du chapitre', weight: 1 },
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
              { badge: 'نشاط بنائي', ar: 'مقارنة خواص العمليات المألوفة على الأعداد والمصفوفات والتحويلات', fr: 'Activité : comparaison d’opérations sur nombres, matrices et transformations', weight: 1 },
              { badge: 'تعريف', ar: 'قانون التركيب الداخلي: التجميعية، التبادلية، العنصر المحايد والمماثل', fr: 'LCI : associativité, commutativité, élément neutre et symétrique', weight: 1.5 },
              { badge: 'خاصية', ar: 'الجزء المستقر، القانون المقلص والخواص المنقولة', fr: 'Partie stable et loi induite', weight: 1 },
              { badge: 'تعريف', ar: 'بنية الزمرة وخواصها الأولية (التبسيط، مماثل مركب)', fr: 'Structure de groupe et propriétés élémentaires', weight: 1.5 },
              { badge: 'خاصية', ar: 'الزمرة الجزئية وخاصيتها المميزة وتطبيقات', fr: 'Sous-groupe : caractérisation et exemples', weight: 1.25 },
              { badge: 'تعريف', ar: 'التشاكل والتشاكل التقابلي بين زمرتين (نقل البنية)', fr: 'Morphisme et isomorphisme de groupes', weight: 1.5 },
            ],
          },
          {
            ar: 'II. الحلقات والأجسام والمصفوفات',
            fr: 'II. Anneaux, corps et matrices',
            items: [
              { badge: 'تعريف', ar: 'بنية الحلقة، الحلقة الواحدية، قواسم الصفر والحلقة التامة', fr: 'Anneau, anneau unitaire, diviseurs de zéro et anneau intègre', weight: 1.5 },
              { badge: 'تعريف', ar: 'بنية الجسم والجسم التبادلي والحساب داخل حلقة/جسم', fr: 'Structure de corps et calcul dans un anneau', weight: 1.25 },
              { badge: 'تطبيق', ar: r`دراسة البنية الجبرية لـ $(\mathbb{Z}/n\mathbb{Z},+,\times)$ ومتى يكون جسما`, fr: r`Étude de l'anneau $(\mathbb{Z}/n\mathbb{Z},+,\times)$ et cas du corps`, weight: 1.5 },
              { badge: 'تعريف', ar: r`العمليات في مجموعة المصفوفات المربعة $\mathcal{M}_2(\mathbb{R})$ والمحددة`, fr: r`Opérations sur $\mathcal{M}_2(\mathbb{R})$ et déterminant`, weight: 1.5 },
              { badge: 'تطبيق', ar: r`بنية الحلقة في $\mathcal{M}_2(\mathbb{R})$ وزمرة المصفوفات القابلة للقلب $\mathrm{GL}_2(\mathbb{R})$`, fr: r`Anneau $\mathcal{M}_2(\mathbb{R})$ et groupe $\mathrm{GL}_2(\mathbb{R})$`, weight: 1.5 },
            ],
          },
          {
            ar: 'III. الفضاءات المتجهية الحقيقية',
            fr: 'III. Espaces vectoriels réels',
            items: [
              { badge: 'تعريف', ar: 'قانون التركيب الخارجي وبنية الفضاء المتجهي الحقيقي', fr: 'LCE et structure d’espace vectoriel réel', weight: 1.25 },
              { badge: 'خاصية', ar: 'الفضاء المتجهي الجزئي والخاصية المميزة وأمثلة أساسية', fr: 'Sous-espace vectoriel : caractérisation et exemples', weight: 1.5 },
              { badge: 'تعريف', ar: 'التأليفة الخطية والأسرة المولدة لفضاء متجهي', fr: 'Combinaison linéaire et famille génératrice', weight: 1.25 },
              { badge: 'تعريف', ar: 'الأسرة الحرة والأسرة المرتبطة في فضاء متجهي', fr: 'Famille libre et famille liée', weight: 1.25 },
              { badge: 'مبرهنة', ar: 'الأساس، الإحداثيات وبُعد فضاء متجهي منتهي البعد', fr: 'Base, coordonnées et dimension d’un espace vectoriel', weight: 1.5 },
              { badge: 'تطبيق', ar: 'تطبيقات في فضاءات الحدوديات والمصفوفات والدوال', fr: 'Applications aux espaces de polynômes et matrices', weight: 1.25 },
              { badge: 'تطبيق', ar: 'مسائل وطنية ع.ر في البنيات الجبرية والفضاءات المتجهية', fr: 'Sujets Bac SM : structures algébriques et espaces vectoriels', weight: 1 },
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
              { badge: 'تذكير', ar: 'مراجعة التعداد، أنواع السحبات، وفرضية تساوي الاحتمالات', fr: 'Rappels : dénombrement, tirages et équiprobabilité', weight: 1.25 },
              { badge: 'نشاط بنائي', ar: 'نمذجة تجربة عشوائية مركبة باستعمال شجرة الاحتمالات', fr: 'Activité : modélisation par arbre pondéré', weight: 1 },
              { badge: 'خاصية', ar: 'خاصيات الاحتمال، احتمال الاتحاد والحدث المضاد', fr: 'Axiomes, probabilité de la réunion et événement contraire', weight: 1.25 },
              { badge: 'تعريف', ar: 'الاحتمال الشرطي $P_A(B)$ وصيغة الاحتمالات الكلية', fr: 'Probabilité conditionnelle et formule des probabilités totales', weight: 1.5 },
              { badge: 'خاصية', ar: 'استقلالية حدثين واستقلالية الاختبارات المتكررة', fr: 'Indépendance d’événements et épreuves répétées', weight: 1.25 },
              { badge: 'تعريف', ar: 'المتغير العشوائي الحقيقي وتحديد قانون احتماله', fr: 'Variable aléatoire réelle et loi de probabilité', weight: 1.5 },
              { badge: 'خاصية', ar: 'الأمل الرياضي $E(X)$، المغايرة $V(X)$ والانحراف الطرازي $\\sigma(X)$', fr: 'Espérance, variance et écart-type d’une variable aléatoire', weight: 1.25 },
              { badge: 'مبرهنة', ar: 'القانون الحداني $\\mathcal{B}(n,p)$ وخاصياته', fr: 'Loi binomiale $\\mathcal{B}(n,p)$ et paramètres', weight: 1.5 },
              { badge: 'تطبيق', ar: 'مسائل شاملة من الامتحانات الوطنية للعلوم الرياضية (1)', fr: 'Problèmes de synthèse Bac SM (1)', weight: 1.25 },
              { badge: 'تطبيق', ar: 'مسائل توليفية تجمع الاحتمالات بالمتتاليات/الحسابيات (2)', fr: 'Problèmes de synthèse Bac SM (2)', weight: 1.25 },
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
              { badge: 'تذكير', ar: 'النهايات الاعتيادية والأشكال غير المحددة', fr: 'Rappels sur les limites usuelles', weight: 1.25 },
              { badge: 'نشاط بنائي', ar: 'مقاربة مبيانية للاتصال في نقطة ووجود حل لمعادلة $f(x)=k$', fr: 'Activité : continuité et existence de solutions de $f(x)=k$', weight: 1 },
              { badge: 'تعريف', ar: 'الاتصال في نقطة وعلى مجال وصورة مجال بدالة متصلة', fr: "Continuité et image d'un intervalle", weight: 1.25 },
              { badge: 'مبرهنة', ar: 'مبرهنة القيم الوسيطية وتطبيقاتها على المعادلات الاقتصادية (نقطة التعادل)', fr: 'T.V.I. et applications économiques (seuil de rentabilité)', weight: 1.5 },
              { badge: 'مبرهنة', ar: r`الدالة العكسية لدالة متصلة ورتيبة قطعا وتحديد تعبير $f^{-1}$`, fr: r`Théorème de la bijection réciproque`, weight: 1.25 },
              { badge: 'تعريف', ar: r`دالة الجذر من الرتبة $n$ والقوى الجذرية`, fr: r`Fonction racine $n$-ième $\sqrt[n]{x}$ et puissances rationnelles`, weight: 1.25 },
            ],
          },
          {
            ar: 'II. الاشتقاق ودراسة الدوال وتطبيقاتها الاقتصادية',
            fr: 'II. Dérivation, étude de fonctions et économie',
            items: [
              { badge: 'تذكير', ar: 'الاشتقاق في نقطة، المماس، ومشتقات الدوال الاعتيادية والعمليات', fr: 'Rappels sur la dérivation et opérations', weight: 1.25 },
              { badge: 'خاصية', ar: 'مشتقة مركب دالتين ومشتقة الدالة العكسية والجذر النوني', fr: 'Dérivées de fonctions composées, réciproque et racine n-ième', weight: 1.5 },
              { badge: 'خاصية', ar: 'الرتابة والمطاريف، التقعر ونقط الانعطاف باستعمال $f\'\'$', fr: 'Monotonie, extremums, concavité et points d’inflexion', weight: 1.25 },
              { badge: 'طريقة', ar: 'الفروع اللانهائية، المقاربات والوضع النسبي والتمثيل المبياني', fr: 'Branches infinies, asymptotes et tracé de courbes', weight: 1.5 },
              { badge: 'تطبيق', ar: 'دراسة شاملة لدوال عددية ولاجذرية وتمثيلها', fr: 'Étude complète de fonctions numériques', weight: 1.25 },
              { badge: 'تطبيق', ar: 'التطبيقات الاقتصادية: دالة التكلفة الكلية والمتوسطة والحدية', fr: 'Économie : coût total, coût moyen et coût marginal', weight: 1.25 },
              { badge: 'تطبيق', ar: 'تعظيم الربح وتدنية الكلفة والمرونة الاقتصادية', fr: 'Maximisation du profit, élasticité et optimisation', weight: 1.5 },
              { badge: 'TICE', ar: 'استغلال GeoGebra والمجدول في تمثيل دوال التكلفة والإيراد', fr: 'Visualisation des courbes de coût et recette (GeoGebra)', weight: 1 },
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
              { badge: 'تذكير', ar: 'المتتاليات الحسابية والهندسية، الرتابة والاستدلال بالترجع', fr: 'Rappels : suites arithmétiques, géométriques et récurrence', weight: 1.25 },
              { badge: 'نشاط بنائي', ar: 'نمذجة تطور رأسمال بفائدة مركبة وبناء حدس التقارب', fr: 'Activité : capitalisation composée et notion de convergence', weight: 1 },
              { badge: 'تعريف', ar: 'المتتالية المتقاربة والمتباعدة ونهايات المتتاليات المرجعية $n^r$ و$q^n$', fr: 'Convergence et limites de référence ($n^r$, $q^n$)', weight: 1.25 },
              { badge: 'خاصية', ar: 'العمليات على النهايات ومصاديق المقارنة والتأطير', fr: 'Opérations sur les limites, comparaison et encadrement', weight: 1.25 },
              { badge: 'مبرهنة', ar: 'تقارب المتتاليات الرتيبة والمحدودة', fr: 'Convergence des suites monotones bornées', weight: 1 },
              { badge: 'مبرهنة', ar: r`المتتالية الترجعية $u_{n+1}=f(u_n)$ والنهاية عبر $f(\ell)=\ell$`, fr: 'Suites récurrentes $u_{n+1}=f(u_n)$ et point fixe', weight: 1.25 },
              { badge: 'طريقة', ar: 'دراسة المتتاليات الترجعية باستعمال متتالية مساعدة حسابية أو هندسية', fr: 'Étude par suite auxiliaire arithmétique ou géométrique', weight: 1.5 },
              { badge: 'تطبيق', ar: 'تطبيقات مالية: الفوائد المركبة، القيمة المكتسبة والدفعات', fr: 'Mathématiques financières : intérêts composés et annuités', weight: 1.25 },
              { badge: 'تطبيق', ar: 'نماذج تطور الإنتاج والاستثمار وحل تمارين وطنية اقتصاد (1)', fr: 'Modèles de production et sujets Bac Éco (1)', weight: 1.25 },
              { badge: 'تطبيق', ar: 'مسائل توليفية حول المتتاليات والتوازن الاقتصادي (2)', fr: 'Problèmes de synthèse Bac Éco (2)', weight: 1 },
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
              { badge: 'تعريف', ar: 'الدالة الأصلية لدالة متصلة والشرط البدئي', fr: 'Primitive d’une fonction continue et condition initiale', weight: 1 },
              { badge: 'خاصية', ar: 'جدول الدوال الأصلية الاعتيادية والأشكال المركبة', fr: 'Tableau des primitives usuelles et formes composées', weight: 1.5 },
            ],
          },
          {
            ar: 'II. الدوال اللوغاريتمية',
            fr: 'II. Fonctions logarithmiques',
            items: [
              { badge: 'نشاط بنائي', ar: 'مقاربة الدالة $\\ln$ وتوظيف اللوغاريتم العشري في حساب المدة', fr: 'Activité : découverte de $\\ln$ et recherche d’une durée financière', weight: 1 },
              { badge: 'تعريف', ar: r`تعريف الدالة $\ln$ على $]0,+\infty[$ وخاصياتها الجبرية والعدد $e$`, fr: r`Définition de $\ln$, propriétés algébriques et nombre $e$`, weight: 1.25 },
              { badge: 'طريقة', ar: r`حل معادلات ومتراجحات ونظمات تتضمن $\ln$`, fr: r`Équations, inéquations et systèmes avec $\ln$`, weight: 1.5 },
              { badge: 'خاصية', ar: 'النهايات الاعتيادية للدالة $\\ln$ ودراسة تغيراتها وتمثيلها', fr: 'Limites usuelles et courbe de la fonction $\\ln$', weight: 1.25 },
              { badge: 'خاصية', ar: r`مشتقة $\ln|u|$ والدوال الأصلية لدالة من الشكل $\frac{u'}{u}$`, fr: r`Dérivée de $\ln|u|$ et primitives de $u'/u$`, weight: 1.5 },
              { badge: 'تطبيق', ar: 'دراسة شاملة لدوال لوغاريتمية (1): المجموعة والنهايات والتغيرات', fr: 'Étude complète de fonctions logarithmiques (1)', weight: 1.5 },
              { badge: 'تطبيق', ar: 'دراسة دوال لوغاريتمية وتأويل المنحنيات اقتصاديا (2)', fr: 'Études de fonctions logarithmiques et interprétation (2)', weight: 1.25 },
              { badge: 'تعريف', ar: 'اللوغاريتم للأساس $a$ واللوغاريتم العشري $\\log$ وتطبيقاته', fr: 'Logarithme de base $a$ et logarithme décimal $\\log$', weight: 1.25 },
              { badge: 'تطبيق', ar: 'تطبيقات اقتصادية: دالة المنفعة، النمو والتدنية (نماذج وطنية)', fr: 'Applications économiques et sujets Bac Éco', weight: 1.25 },
              { badge: 'TICE', ar: 'التمثيل المبياني والحل التقريبي باستعمال GeoGebra', fr: 'Exploitation graphique avec GeoGebra', weight: 0.75 },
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
              { badge: 'نشاط بنائي', ar: r`تقديم $\exp$ كدالة عكسية لـ $\ln$ والتماثل بالنسبة لـ $y=x$`, fr: r`Activité : fonction réciproque de $\ln$ et symétrie par rapport à $y=x$`, weight: 1 },
              { badge: 'تعريف', ar: r`تعريف $\exp$، الترميز $e^x$، الرتابة والخاصيات الجبرية`, fr: 'Définition de $\\exp$, notation $e^x$ et propriétés algébriques', weight: 1.25 },
              { badge: 'طريقة', ar: 'حل معادلات ومتراجحات ونظمات أسية بسيطة', fr: 'Équations, inéquations et systèmes exponentiels simples', weight: 1.25 },
              { badge: 'طريقة', ar: 'حل معادلات ومتراجحات أسية باستعمال تغيير المتغير $X=e^x$', fr: 'Résolution par changement de variable $X=e^x$', weight: 1.25 },
              { badge: 'خاصية', ar: 'النهايات الاعتيادية والتزايدات المقارنة ($e^x/x^n$ و $x^ne^x$)', fr: 'Limites usuelles et croissances comparées', weight: 1.5 },
              { badge: 'خاصية', ar: r`مشتقة $e^u$ والدوال الأصلية لدالة من الشكل $u'e^u$`, fr: r`Dérivée de $e^u$ et primitives de $u'e^u$`, weight: 1.5 },
              { badge: 'تعريف', ar: 'الدالة الأسية للأساس $a$ ($a^x=e^{x\\ln a}$) وتغيراتها', fr: 'Fonction exponentielle de base $a$ ($x\\mapsto a^x$)', weight: 1 },
              { badge: 'تطبيق', ar: 'دراسة شاملة لدوال أسية وتمثيلها المبياني (1)', fr: 'Étude complète de fonctions exponentielles (1)', weight: 1.5 },
              { badge: 'تطبيق', ar: 'مسائل توليفية تجمع $\\ln$ و$\\exp$ (2)', fr: 'Problèmes mêlant $\\ln$ et $\\exp$ (2)', weight: 1.25 },
              { badge: 'تطبيق', ar: 'تطبيقات اقتصادية: النمو، التضخم، ودالة الطلب/الاستهلاك', fr: 'Applications économiques : croissance, inflation et demande', weight: 1.5 },
              { badge: 'تطبيق', ar: 'مواضيع الامتحان الوطني لعلوم الاقتصاد والتدبير', fr: 'Sujets du Baccalauréat Sciences Économiques', weight: 1 },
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
              { badge: 'نشاط بنائي', ar: 'مقاربة مبيانية للمساحة تحت منحنى دالة تكلفة أو طلب', fr: 'Activité : aire sous une courbe et approche de l’intégrale', weight: 1 },
              { badge: 'تعريف', ar: r`تكامل دالة متصلة على قطعة $\int_a^b f(x)\,dx=F(b)-F(a)$`, fr: r`Définition de $\int_a^b f(x)\,dx=F(b)-F(a)$`, weight: 1 },
              { badge: 'خاصية', ar: 'الخطانية وعلاقة شال في حساب التكامل', fr: 'Linéarité et relation de Chasles', weight: 1.25 },
              { badge: 'خاصية', ar: 'المكاملة والترتيب، التأطير والقيمة المتوسطة لدالة على مجال', fr: 'Ordre, encadrement et valeur moyenne sur $[a,b]$', weight: 1.25 },
              { badge: 'طريقة', ar: 'حساب التكاملات باستعمال جدول الدوال الأصلية الاعتيادية والمركبة', fr: 'Calcul d’intégrales par primitives usuelles et composées', weight: 1.25 },
              { badge: 'طريقة', ar: 'تقنية المكاملة بالأجزاء في حالات بسيطة', fr: 'Intégration par parties (IPP simple)', weight: 1.25 },
              { badge: 'طريقة', ar: 'المكاملة بالأجزاء المتكررة ودوال تتضمن $\\ln$ و$\\exp$', fr: 'IPP itérée avec fonctions logarithmiques et exponentielles', weight: 1.25 },
              { badge: 'خاصية', ar: 'حساب مساحة حيز محصور بين منحنى ومحور الأفاصيل (وحدة المساحة)', fr: 'Calcul d’aire entre une courbe et l’axe des abscisses', weight: 1.25 },
              { badge: 'تطبيق', ar: 'حساب مساحة حيز محصور بين منحنيين $f$ و$g$', fr: 'Calcul d’aire comprise entre deux courbes', weight: 1.25 },
              { badge: 'تطبيق', ar: 'تطبيقات اقتصادية: فائض المستهلك وفائض المنتج + نماذج وطنية', fr: 'Surplus économique du consommateur/producteur et sujets Bac', weight: 1.25 },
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
              { badge: 'تذكير', ar: 'تذكير بالتعداد: المبدأ الأساسي، الترتيبات $n^p$ و$A_n^p$، التبديلات $n!$ والتأليفات $C_n^p$', fr: 'Rappels : principe multiplicatif, arrangements, permutations et combinaisons', weight: 1.25 },
              { badge: 'طريقة', ar: 'نمذجة السحبات (تآنيا، بالتتابع وبإحلال أو بدون إحلال)', fr: 'Modélisation des tirages (simultanés, successifs avec/sans remise)', weight: 1.25 },
              { badge: 'نشاط بنائي', ar: 'تجربة عشوائية، فرضية تساوي الاحتمالات وخاصيات الاحتمال', fr: 'Activité : expérience aléatoire et équiprobabilité', weight: 1.25 },
              { badge: 'تعريف', ar: 'احتمال الحدث المضاد واتحاد وتقاطع حدثين', fr: 'Événement contraire et probabilité de la réunion', weight: 1 },
              { badge: 'تعريف', ar: 'الاحتمال الشرطي $P_A(B)$ وتمثيله بشجرة الاحتمالات', fr: 'Probabilité conditionnelle $P_A(B)$ et arbre pondéré', weight: 1.5 },
              { badge: 'خاصية', ar: 'صيغة الاحتمالات الكلية واستعمالها في المسائل', fr: 'Formule des probabilités totales', weight: 1.25 },
              { badge: 'خاصية', ar: 'استقلالية حدثين واستقلالية الاختبارات المتكررة', fr: 'Indépendance de deux événements et épreuves répétées', weight: 1.25 },
            ],
          },
          {
            ar: 'II. المتغيرات العشوائية والقانون الحداني',
            fr: 'II. Variables aléatoires et loi binomiale',
            items: [
              { badge: 'تعريف', ar: 'المتغير العشوائي الحقيقي وقانون احتماله', fr: 'Variable aléatoire et loi de probabilité', weight: 1.25 },
              { badge: 'تعريف', ar: 'الأمل الرياضي $E(X)$ والمغايرة $V(X)$ والانحراف الطرازي $\\sigma(X)$', fr: 'Espérance $E(X)$, variance $V(X)$ et écart-type $\\sigma(X)$', weight: 1.25 },
              { badge: 'مبرهنة', ar: 'القانون الحداني $\\mathcal{B}(n,p)$ ومعلماته ($np$ و$np(1-p)$)', fr: 'Loi binomiale $\\mathcal{B}(n,p)$ et paramètres', weight: 1.5 },
              { badge: 'تطبيق', ar: 'مواضيع الامتحان الوطني لعلوم الاقتصاد والتدبير (1)', fr: 'Sujets du Baccalauréat Sciences Économiques (1)', weight: 1.25 },
              { badge: 'تطبيق', ar: 'مراجعة وتوليف في حساب الاحتمالات (2)', fr: 'Synthèse et consolidation en probabilités (2)', weight: 1 },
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
