// =========================================================================
// شعب الآداب والعلوم الإنسانية — الأسدس الأول
// مأخوذة من التوزيع الدوري الرسمي (ملف «التوزيع الدوري لبرنامج الرياضيات تأهيلي ج م +1باك»)
// الفرض المحروس الأخير: الأسبوع 15 (بعد حصة مراجعة) وتصحيحه في الأسبوع 16.
// =========================================================================
import type { LevelCurriculum } from '../types';
import { BASE_DIAG_COMMON } from './curricula_2bac';

export const CURRICULA_LSH: Record<string, LevelCurriculum> = {};

CURRICULA_LSH['TCLSH_S1'] = {
  "key": "TCLSH_S1",
  "legacyKey": "cdt-tcl-s1-v1",
  "trackCode": "TCLSH",
  "semester": 1,
  "name": "جذع مشترك آداب وعلوم إنسانية — الأسدس الأول",
  "nameFR": "Tronc Commun Lettres & Sciences Humaines — Semestre I",
  "short": "TC LSH · S1",
  "cover": "الجذع المشترك للآداب والعلوم الإنسانية — السلك الثانوي التأهيلي",
  "coverFR": "Tronc Commun Lettres et Sc. Humaines",
  "weeklyHours": 2,
  "coefficient": 2,
  "dsCount": 2,
  "dsDurationHours": 1,
  "dmCount": 2,
  "file": "cahier_textes_TCLSH_S1",
  "defaultClasses": [
    "TCLSH1",
    "TCLSH2"
  ],
  "diagnosticItems": [
    ...BASE_DIAG_COMMON,
    {
      "id": "D4",
      "badge": "دعم 1",
      "ar": "العمليات على الكسور والقوى والجذور المربعة (السلك الإعدادي)",
      "fr": "Fractions, puissances, racines carrées"
    },
    {
      "id": "D5",
      "badge": "دعم 2",
      "ar": "النشر والتعميل والمتطابقات الهامة",
      "fr": "Développement, factorisation"
    },
    {
      "id": "D6",
      "badge": "دعم 3",
      "ar": "المعادلات والمتراجحات من الدرجة الأولى والنظمات",
      "fr": "Équations, inéquations et systèmes"
    },
    {
      "id": "D7",
      "badge": "دعم 4",
      "ar": "قراءة جداول ومبيانات إحصائية بسيطة والمعدل الحسابي",
      "fr": "Lecture de tableaux et graphiques statistiques"
    }
  ],
  "chapters": [
    {
      "id": "L1",
      "ar": "العمليات في ℝ",
      "fr": "Opérations dans ℝ",
      "h": 4,
      "w": "1 – 2",
      "capacities": [
        "التمييز بين مجموعات الأعداد وإنجاز العمليات على الكسور والقوى والجذور المربعة",
        "توظيف المتطابقات الهامة في النشر والتعميل"
      ],
      "capacitiesFR": [
        "Distinguer les ensembles de nombres et calculer avec fractions, puissances et racines",
        "Utiliser les identités remarquables pour développer et factoriser"
      ],
      "sections": [
        {
          "ar": "I. مجموعات الأعداد والعمليات",
          "fr": "I. Ensembles de nombres et opérations",
          "items": [
            {
              "badge": "تذكير",
              "ar": "مجموعات الأعداد ℕ و ℤ و 𝔻 و ℚ و ℝ",
              "fr": "Les ensembles de nombres"
            },
            {
              "badge": "خاصية",
              "ar": "العمليات على الأعداد الحقيقية والكسور وخاصياتها",
              "fr": "Opérations et fractions"
            },
            {
              "badge": "خاصية",
              "ar": "القوى والجذور المربعة وخاصياتها",
              "fr": "Puissances et racines carrées"
            },
            {
              "badge": "خاصية",
              "ar": "المتطابقات الهامة، النشر والتعميل",
              "fr": "Identités remarquables, développement, factorisation"
            }
          ]
        }
      ]
    },
    {
      "id": "L2",
      "ar": "الترتيب في ℝ",
      "fr": "Ordre dans ℝ",
      "h": 4,
      "w": "3 – 4",
      "capacities": [
        "مقارنة عددين حقيقيين وتوظيف خاصيات الترتيب والعمليات",
        "التعبير عن مجموعات بالمجالات واستعمال القيمة المطلقة والتأطير"
      ],
      "capacitiesFR": [
        "Comparer deux réels et utiliser ordre et opérations",
        "Utiliser intervalles, valeur absolue et encadrements"
      ],
      "sections": [
        {
          "ar": "I. الترتيب والقيمة المطلقة",
          "fr": "I. Ordre et valeur absolue",
          "items": [
            {
              "badge": "خاصية",
              "ar": "الترتيب والعمليات — مقارنة عددين",
              "fr": "Ordre et opérations, comparaison"
            },
            {
              "badge": "تعريف",
              "ar": "المجالات في ℝ",
              "fr": "Intervalles"
            },
            {
              "badge": "تعريف",
              "ar": "القيمة المطلقة لعدد حقيقي وخاصياتها",
              "fr": "Valeur absolue"
            },
            {
              "badge": "تعريف",
              "ar": "التأطير والقيمة المقربة لعدد",
              "fr": "Encadrement et valeurs approchées"
            }
          ]
        }
      ]
    },
    {
      "id": "L3",
      "ar": "المعادلات والمتراجحات",
      "fr": "Équations et inéquations",
      "h": 5,
      "w": "5 – 7",
      "capacities": [
        "حل معادلات ومتراجحات من الدرجتين الأولى والثانية بمجهول واحد",
        "ترييض مسائل من الحياة اليومية تؤول إلى معادلات أو متراجحات"
      ],
      "capacitiesFR": [
        "Résoudre équations et inéquations du 1er et 2nd degré",
        "Modéliser des problèmes concrets"
      ],
      "sections": [
        {
          "ar": "I. الدرجة الأولى",
          "fr": "I. Premier degré",
          "items": [
            {
              "badge": "طريقة",
              "ar": "المعادلات من الدرجة الأولى بمجهول واحد ومعادلات الجداء المنعدم",
              "fr": "Équations du 1er degré, produit nul"
            },
            {
              "badge": "طريقة",
              "ar": "المتراجحات من الدرجة الأولى بمجهول واحد وإشارة الحدانية $ax+b$",
              "fr": "Inéquations du 1er degré, signe de $ax+b$"
            }
          ]
        },
        {
          "ar": "II. الدرجة الثانية",
          "fr": "II. Second degré",
          "items": [
            {
              "badge": "طريقة",
              "ar": "المعادلات من الدرجة الثانية بمجهول واحد (المميز $\\Delta$)",
              "fr": "Équations du second degré"
            },
            {
              "badge": "طريقة",
              "ar": "إشارة ثلاثية الحدود والمتراجحات من الدرجة الثانية",
              "fr": "Signe du trinôme, inéquations"
            },
            {
              "badge": "تطبيق",
              "ar": "مسائل تؤول إلى معادلات أو متراجحات",
              "fr": "Problèmes"
            }
          ]
        }
      ]
    },
    {
      "id": "L4",
      "ar": "النظمات",
      "fr": "Systèmes",
      "h": 2,
      "w": "8 – 9",
      "capacities": [
        "حل نظمة معادلتين من الدرجة الأولى بمجهولين بطرق مختلفة",
        "ترييض وضعيات تؤول إلى نظمات"
      ],
      "capacitiesFR": [
        "Résoudre un système linéaire 2×2 par différentes méthodes",
        "Modéliser des situations par des systèmes"
      ],
      "sections": [
        {
          "ar": "I. نظمة معادلتين بمجهولين",
          "fr": "I. Systèmes de deux équations",
          "items": [
            {
              "badge": "طريقة",
              "ar": "حل نظمة معادلتين من الدرجة الأولى بمجهولين: التعويض، التأليفة الخطية، المحددة",
              "fr": "Substitution, combinaison, déterminant"
            },
            {
              "badge": "تطبيق",
              "ar": "مسائل تؤول إلى نظمات",
              "fr": "Problèmes"
            }
          ]
        }
      ]
    },
    {
      "id": "L5",
      "ar": "الإحصاء",
      "fr": "Statistiques",
      "h": 9,
      "w": "10 – 14",
      "capacities": [
        "تنظيم معطيات إحصائية في جداول وتمثيلها مبيانيا",
        "حساب مقاييس الوضع والتشتت وتأويلها لمقارنة سلاسل إحصائية"
      ],
      "capacitiesFR": [
        "Organiser et représenter des données statistiques",
        "Calculer et interpréter les paramètres de position et de dispersion"
      ],
      "sections": [
        {
          "ar": "I. التنظيم والتمثيل",
          "fr": "I. Organisation et représentation",
          "items": [
            {
              "badge": "تعريف",
              "ar": "المصطلحات الإحصائية: الساكنة، الوحدة، الميزة الكمية والكيفية",
              "fr": "Vocabulaire statistique"
            },
            {
              "badge": "طريقة",
              "ar": "الجداول الإحصائية: الحصيص، التردد، الحصيص والتردد المتراكمان",
              "fr": "Effectifs, fréquences, cumuls"
            },
            {
              "badge": "طريقة",
              "ar": "التمثيلات المبيانية: المخطط بالعصي، المدراج، المضلع، المخطط الدائري",
              "fr": "Représentations graphiques"
            }
          ]
        },
        {
          "ar": "II. المقاييس",
          "fr": "II. Paramètres",
          "items": [
            {
              "badge": "تعريف",
              "ar": "مقاييس الوضع: المنوال، المعدل الحسابي، الوسيط",
              "fr": "Mode, moyenne, médiane"
            },
            {
              "badge": "تعريف",
              "ar": "مقاييس التشتت: المدى، الانحراف المتوسط، المغايرة والانحراف الطرازي",
              "fr": "Étendue, écart moyen, variance, écart-type"
            },
            {
              "badge": "تطبيق",
              "ar": "دراسة سلسلة إحصائية ومقارنة سلسلتين",
              "fr": "Étude et comparaison de séries"
            }
          ]
        }
      ]
    }
  ],
  "weeks": [
    [
      [
        "L1",
        2
      ]
    ],
    [
      [
        "L1",
        2
      ]
    ],
    [
      [
        "L2",
        2
      ]
    ],
    [
      [
        "L2",
        2
      ]
    ],
    [
      [
        "DM1g",
        0
      ],
      [
        "L3",
        2
      ]
    ],
    [
      [
        "L3",
        2
      ]
    ],
    [
      [
        "DM1c",
        1
      ],
      [
        "L3",
        1
      ]
    ],
    [
      [
        "DS1",
        1
      ],
      [
        "L4",
        1
      ]
    ],
    [
      [
        "DM2g",
        0
      ],
      [
        "DS1c",
        1
      ],
      [
        "L4",
        1
      ]
    ],
    [
      [
        "L5",
        2
      ]
    ],
    [
      [
        "DM2c",
        1
      ],
      [
        "L5",
        1
      ]
    ],
    [
      [
        "L5",
        2
      ]
    ],
    [
      [
        "L5",
        2
      ]
    ],
    [
      [
        "L5",
        2
      ]
    ],
    [
      [
        "RV",
        1
      ],
      [
        "DS2",
        1
      ]
    ],
    [
      [
        "DS2c",
        1
      ]
    ]
  ],
  "evals": [
    {
      "id": "DM1",
      "type": "DM",
      "n": 1,
      "g": "DM1g",
      "c": "DM1c",
      "after": "L3",
      "ch": "العمليات والترتيب في ℝ + المعادلات والمتراجحات",
      "chFR": "Opérations et ordre dans ℝ + équations",
      "durationHours": 1
    },
    {
      "id": "DS1",
      "type": "DS",
      "n": 1,
      "g": "DS1",
      "c": "DS1c",
      "after": "L3",
      "ch": "العمليات والترتيب في ℝ + المعادلات والمتراجحات",
      "comp": [
        [
          "العمليات والترتيب في ℝ",
          60
        ],
        [
          "المعادلات والمتراجحات",
          40
        ]
      ],
      "chFR": "Opérations et ordre dans ℝ + équations et inéquations",
      "durationHours": 1
    },
    {
      "id": "DM2",
      "type": "DM",
      "n": 2,
      "g": "DM2g",
      "c": "DM2c",
      "after": "L4",
      "ch": "النظمات + الإحصاء",
      "chFR": "Systèmes + statistiques",
      "durationHours": 1
    },
    {
      "id": "DS2",
      "type": "DS",
      "n": 2,
      "g": "DS2",
      "c": "DS2c",
      "after": "L5",
      "ch": "الحساب العددي (المعادلات والنظمات) + الإحصاء",
      "comp": [
        [
          "الحساب العددي: المعادلات والنظمات",
          60
        ],
        [
          "الإحصاء",
          40
        ]
      ],
      "chFR": "Calcul numérique (équations, systèmes) + statistiques",
      "durationHours": 1
    }
  ]
} as LevelCurriculum;

CURRICULA_LSH['1BLSH_S1'] = {
  "key": "1BLSH_S1",
  "legacyKey": "cdt-1blsh-s1-v1",
  "trackCode": "1BLSH",
  "semester": 1,
  "name": "الأولى باكالوريا آداب وعلوم إنسانية — الأسدس الأول",
  "nameFR": "1ère Bac Lettres & Sciences Humaines — Semestre I",
  "short": "1BAC LSH · S1",
  "cover": "السنة الأولى من سلك الباكالوريا — شعبة الآداب والعلوم الإنسانية",
  "coverFR": "1\\textsuperscript{ère} Bac Lettres et Sc. Humaines",
  "weeklyHours": 2,
  "coefficient": 1,
  "dsCount": 2,
  "dsDurationHours": 1,
  "dmCount": 2,
  "file": "cahier_textes_1BLSH_S1",
  "defaultClasses": [
    "1BAC LSH1",
    "1BAC LSH2"
  ],
  "diagnosticItems": [
    ...BASE_DIAG_COMMON,
    {
      "id": "D4",
      "badge": "دعم 1",
      "ar": "الحساب العددي: الكسور، القوى، الجذور، النشر والتعميل",
      "fr": "Calcul numérique"
    },
    {
      "id": "D5",
      "badge": "دعم 2",
      "ar": "المعادلات والمتراجحات من الدرجتين الأولى والثانية والنظمات",
      "fr": "Équations, inéquations, systèmes"
    },
    {
      "id": "D6",
      "badge": "دعم 3",
      "ar": "الترتيب في ℝ والقيمة المطلقة والمجالات",
      "fr": "Ordre, valeur absolue, intervalles"
    },
    {
      "id": "D7",
      "badge": "دعم 4",
      "ar": "الإحصاء: الجداول والتمثيلات ومقاييس الوضع والتشتت",
      "fr": "Statistiques du tronc commun"
    }
  ],
  "chapters": [
    {
      "id": "L1",
      "ar": "مبادئ في المنطق",
      "fr": "Notions de logique",
      "h": 5,
      "w": "1 – 3",
      "capacities": [
        "التمييز بين العبارة والدالة العبارية واستعمال المكممات والروابط المنطقية",
        "توظيف أنواع الاستدلال المناسبة في وضعيات بسيطة"
      ],
      "capacitiesFR": [
        "Utiliser propositions, quantificateurs et connecteurs logiques",
        "Utiliser le type de raisonnement adapté"
      ],
      "sections": [
        {
          "ar": "I. العبارات والاستدلال",
          "fr": "I. Propositions et raisonnement",
          "items": [
            {
              "badge": "تعريف",
              "ar": "العبارة، الدالة العبارية والمكممات",
              "fr": "Proposition, quantificateurs $\\forall,\\exists$"
            },
            {
              "badge": "تعريف",
              "ar": "النفي، العطف والفصل المنطقيان",
              "fr": "Négation, conjonction, disjonction"
            },
            {
              "badge": "تعريف",
              "ar": "الاستلزام والتكافؤ المنطقي",
              "fr": "Implication et équivalence"
            },
            {
              "badge": "طريقة",
              "ar": "أنواع الاستدلال: المثال المضاد، الخلف، فصل الحالات، الاستلزام المضاد للعكس",
              "fr": "Types de raisonnement"
            }
          ]
        }
      ]
    },
    {
      "id": "L2",
      "ar": "الحساب العددي",
      "fr": "Calcul numérique",
      "h": 6,
      "w": "3 – 6",
      "capacities": [
        "توظيف التناسبية والنسب المئوية في وضعيات من الحياة اليومية والاقتصاد",
        "حل معادلات ومتراجحات ونظمات وترييض مسائل"
      ],
      "capacitiesFR": [
        "Utiliser proportionnalité et pourcentages en contexte",
        "Résoudre équations, inéquations, systèmes et modéliser"
      ],
      "sections": [
        {
          "ar": "I. النسب المئوية والتناسبية",
          "fr": "I. Pourcentages et proportionnalité",
          "items": [
            {
              "badge": "تعريف",
              "ar": "التناسبية والنسب المئوية",
              "fr": "Proportionnalité, pourcentages"
            },
            {
              "badge": "طريقة",
              "ar": "نسب الارتفاع والانخفاض والتغيرات المتتالية",
              "fr": "Évolutions en pourcentage"
            }
          ]
        },
        {
          "ar": "II. المعادلات والمتراجحات",
          "fr": "II. Équations et inéquations",
          "items": [
            {
              "badge": "طريقة",
              "ar": "المعادلات والمتراجحات من الدرجة الأولى والثانية",
              "fr": "Équations et inéquations"
            },
            {
              "badge": "طريقة",
              "ar": "النظمات وتطبيقاتها",
              "fr": "Systèmes"
            },
            {
              "badge": "تطبيق",
              "ar": "مسائل من الحياة اليومية والاقتصاد",
              "fr": "Problèmes concrets"
            }
          ]
        }
      ]
    },
    {
      "id": "L3",
      "ar": "عموميات حول الدوال",
      "fr": "Généralités sur les fonctions",
      "h": 8,
      "w": "7 – 11",
      "capacities": [
        "تحديد مجموعة تعريف دالة ودراسة زوجيتها ورتابتها وقيمها القصوى",
        "تمثيل الدوال المرجعية مبيانيا واستغلال التمثيل في الحل المبياني"
      ],
      "capacitiesFR": [
        "Étudier domaine, parité, monotonie et extremums",
        "Représenter les fonctions de référence et résoudre graphiquement"
      ],
      "sections": [
        {
          "ar": "I. مفاهيم أساسية",
          "fr": "I. Notions de base",
          "items": [
            {
              "badge": "تعريف",
              "ar": "الدالة العددية، مجموعة التعريف والتمثيل المبياني",
              "fr": "Fonction, domaine, courbe"
            },
            {
              "badge": "تعريف",
              "ar": "الدالة الزوجية والدالة الفردية",
              "fr": "Parité"
            },
            {
              "badge": "تعريف",
              "ar": "رتابة دالة وجدول التغيرات",
              "fr": "Monotonie, tableau de variations"
            },
            {
              "badge": "تعريف",
              "ar": "القيم القصوى والدنيا",
              "fr": "Extremums"
            }
          ]
        },
        {
          "ar": "II. دوال مرجعية",
          "fr": "II. Fonctions de référence",
          "items": [
            {
              "badge": "خاصية",
              "ar": "الدوال $x\\mapsto ax+b$ و$x\\mapsto ax^2$ و$x\\mapsto\\frac{a}{x}$",
              "fr": "Fonctions affines, carré, inverse"
            },
            {
              "badge": "تطبيق",
              "ar": "الحل المبياني لمعادلات ومتراجحات",
              "fr": "Résolution graphique"
            }
          ]
        }
      ]
    },
    {
      "id": "L4",
      "ar": "المتتاليات العددية",
      "fr": "Suites numériques",
      "h": 5,
      "w": "12 – 14",
      "capacities": [
        "التعرف على متتالية حسابية أو هندسية وتحديد حدها العام ومجموع حدودها",
        "توظيف المتتاليات في مسائل الفائدة البسيطة والمركبة"
      ],
      "capacitiesFR": [
        "Reconnaître une suite arithmétique/géométrique, terme général et somme",
        "Utiliser les suites pour les intérêts simples et composés"
      ],
      "sections": [
        {
          "ar": "I. المتتاليات",
          "fr": "I. Suites",
          "items": [
            {
              "badge": "تعريف",
              "ar": "متتالية عددية، الحد العام والرتابة",
              "fr": "Suite, terme général, monotonie"
            },
            {
              "badge": "تعريف",
              "ar": "المتتالية الحسابية: الحد العام ومجموع حدود متتابعة",
              "fr": "Suite arithmétique"
            },
            {
              "badge": "تعريف",
              "ar": "المتتالية الهندسية: الحد العام ومجموع حدود متتابعة",
              "fr": "Suite géométrique"
            },
            {
              "badge": "تطبيق",
              "ar": "الفائدة البسيطة والفائدة المركبة وتطبيقات اقتصادية",
              "fr": "Intérêts simples et composés"
            }
          ]
        }
      ]
    }
  ],
  "weeks": [
    [
      [
        "L1",
        2
      ]
    ],
    [
      [
        "L1",
        2
      ]
    ],
    [
      [
        "DM1g",
        0
      ],
      [
        "L1",
        1
      ],
      [
        "L2",
        1
      ]
    ],
    [
      [
        "L2",
        2
      ]
    ],
    [
      [
        "DM1c",
        1
      ],
      [
        "L2",
        1
      ]
    ],
    [
      [
        "L2",
        2
      ]
    ],
    [
      [
        "DS1",
        1
      ],
      [
        "L3",
        1
      ]
    ],
    [
      [
        "DS1c",
        1
      ],
      [
        "L3",
        1
      ]
    ],
    [
      [
        "L3",
        2
      ]
    ],
    [
      [
        "DM2g",
        0
      ],
      [
        "L3",
        2
      ]
    ],
    [
      [
        "L3",
        2
      ]
    ],
    [
      [
        "DM2c",
        1
      ],
      [
        "L4",
        1
      ]
    ],
    [
      [
        "L4",
        2
      ]
    ],
    [
      [
        "L4",
        2
      ]
    ],
    [
      [
        "RV",
        1
      ],
      [
        "DS2",
        1
      ]
    ],
    [
      [
        "DS2c",
        1
      ]
    ]
  ],
  "evals": [
    {
      "id": "DM1",
      "type": "DM",
      "n": 1,
      "g": "DM1g",
      "c": "DM1c",
      "after": "L1",
      "ch": "مبادئ في المنطق + الحساب العددي",
      "chFR": "Logique + calcul numérique",
      "durationHours": 1
    },
    {
      "id": "DS1",
      "type": "DS",
      "n": 1,
      "g": "DS1",
      "c": "DS1c",
      "after": "L2",
      "ch": "مبادئ في المنطق + الحساب العددي",
      "comp": [
        [
          "مبادئ في المنطق",
          30
        ],
        [
          "الحساب العددي",
          70
        ]
      ],
      "chFR": "Logique + calcul numérique",
      "durationHours": 1
    },
    {
      "id": "DM2",
      "type": "DM",
      "n": 2,
      "g": "DM2g",
      "c": "DM2c",
      "after": "L3",
      "ch": "عموميات حول الدوال + المتتاليات",
      "chFR": "Fonctions + suites",
      "durationHours": 1
    },
    {
      "id": "DS2",
      "type": "DS",
      "n": 2,
      "g": "DS2",
      "c": "DS2c",
      "after": "L4",
      "ch": "عموميات حول الدوال + المتتاليات العددية",
      "comp": [
        [
          "عموميات حول الدوال",
          50
        ],
        [
          "المتتاليات العددية",
          50
        ]
      ],
      "chFR": "Généralités sur les fonctions + suites numériques",
      "durationHours": 1
    }
  ]
} as LevelCurriculum;
