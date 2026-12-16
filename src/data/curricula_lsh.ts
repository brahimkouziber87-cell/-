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
              "badge": "نشاط بنائي",
              "ar": "وضعيات عددية من الحياة اليومية للتمييز بين مجموعات الأعداد ℕ و ℤ و 𝔻 و ℚ و ℝ",
              "fr": "Activité : situations concrètes et ensembles de nombres $\\mathbb{N}, \\mathbb{Z}, \\mathbb{D}, \\mathbb{Q}, \\mathbb{R}$",
              "weight": 0.75
            },
            {
              "badge": "خاصية",
              "ar": "العمليات على الأعداد الحقيقية والكسور وخاصياتها",
              "fr": "Opérations sur les nombres réels et calcul fractionnaire",
              "weight": 1
            },
            {
              "badge": "خاصية",
              "ar": "القوى الصحيحة النسبية والجذور المربعة وخاصياتها",
              "fr": "Puissances entières, racines carrées et propriétés",
              "weight": 1.25
            },
            {
              "badge": "خاصية",
              "ar": "المتطابقات الهامة، النشر والتعميل والتبسيط",
              "fr": "Identités remarquables, développement et factorisation",
              "weight": 1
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
              "badge": "نشاط بنائي",
              "ar": "مقارنة أعداد حقيقية وتمثيل المجالات على المستقيم المدرج",
              "fr": "Activité : comparaison de réels et représentation d’intervalles",
              "weight": 0.75
            },
            {
              "badge": "خاصية",
              "ar": "الترتيب والعمليات (الجمع والضرب والمقلوب) ومقارنة عددين",
              "fr": "Ordre, opérations et comparaison de deux réels",
              "weight": 1.25
            },
            {
              "badge": "تعريف",
              "ar": "المجالات في ℝ والقيمة المطلقة لعدد حقيقي وخاصياتها",
              "fr": "Intervalles dans $\\mathbb{R}$ et valeur absolue",
              "weight": 1
            },
            {
              "badge": "تعريف",
              "ar": "التأطير والقيمة المقربة لعدد عشري أو حقيقي",
              "fr": "Encadrement et valeurs approchées d’un nombre réel",
              "weight": 1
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
              "badge": "نشاط بنائي",
              "ar": "ترييض مسألة يومية تؤول إلى معادلة أو متراجحة من الدرجة الأولى",
              "fr": "Activité : mise en équation d’un problème concret",
              "weight": 0.75
            },
            {
              "badge": "طريقة",
              "ar": "المعادلات والمتراجحات من الدرجة الأولى بمجهول واحد وإشارة $ax+b$",
              "fr": "Équations et inéquations du 1er degré, signe de $ax+b$",
              "weight": 1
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
              "fr": "Équations du second degré à une inconnue ($\\Delta$)",
              "weight": 1.25
            },
            {
              "badge": "طريقة",
              "ar": "إشارة ثلاثية الحدود والمتراجحات من الدرجة الثانية",
              "fr": "Signe du trinôme et résolution d’inéquations du 2nd degré",
              "weight": 1
            },
            {
              "badge": "تطبيق",
              "ar": "ترييض وحل مسائل من الحياة اليومية تؤول إلى معادلات أو متراجحات",
              "fr": "Modélisation et résolution de problèmes du 1er et 2nd degré",
              "weight": 1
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
              "badge": "نشاط بنائي",
              "ar": "وضعية ملموسة بمجهولين تقود إلى نظمة معادلتين من الدرجة الأولى",
              "fr": "Activité : introduction d’un système linéaire par un problème",
              "weight": 0.5
            },
            {
              "badge": "طريقة",
              "ar": "حل نظمة معادلتين من الدرجة الأولى بمجهولين: التعويض، التأليفة الخطية، المحددة",
              "fr": "Résolution de systèmes $2\\times 2$ : substitution, combinaison, déterminant",
              "weight": 0.75
            },
            {
              "badge": "تطبيق",
              "ar": "مسائل تطبيقية تؤول إلى نظمات معادلتين",
              "fr": "Modélisation et résolution de problèmes par des systèmes",
              "weight": 0.75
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
              "badge": "نشاط بنائي",
              "ar": "جمع وتنظيم معطيات إحصائية واقعية من القسم في جدول",
              "fr": "Activité : recueil et organisation de données statistiques réelles",
              "weight": 1
            },
            {
              "badge": "تعريف",
              "ar": "المصطلحات الإحصائية: الساكنة، الوحدة، الميزة الكمية والكيفية",
              "fr": "Vocabulaire statistique : population, individu, caractère",
              "weight": 1
            },
            {
              "badge": "طريقة",
              "ar": "الجداول الإحصائية: الحصيص، التردد، الحصيص والتردد المتراكمان",
              "fr": "Effectifs, fréquences, effectifs et fréquences cumulés",
              "weight": 1.25
            },
            {
              "badge": "طريقة",
              "ar": "التمثيلات المبيانية: المخطط بالعصي، المدراج، المضلع، المخطط الدائري",
              "fr": "Représentations graphiques : bâtons, histogramme, polygone, secteur",
              "weight": 1.25
            }
          ]
        },
        {
          "ar": "II. المقاييس",
          "fr": "II. Paramètres",
          "items": [
            {
              "badge": "تعريف",
              "ar": "مقاييس الوضع: المنوال والمعدل الحسابي (المتوسط)",
              "fr": "Paramètres de position : mode et moyenne arithmétique",
              "weight": 1
            },
            {
              "badge": "تعريف",
              "ar": "الوسيط (القيمة الوسطية) في الحالتين المتقطعة والمتصلة",
              "fr": "Médiane d’une série discrète ou continue",
              "weight": 1.25
            },
            {
              "badge": "تعريف",
              "ar": "مقاييس التشتت: المدى، الانحراف المتوسط، المغايرة والانحراف الطرازي",
              "fr": "Étendue, écart moyen, variance et écart-type",
              "weight": 1.25
            },
            {
              "badge": "تطبيق",
              "ar": "دراسة سلسلة إحصائية ومقارنة سلسلتين بالآلة الحاسبة أو المجدول",
              "fr": "Étude complète et comparaison de deux séries statistiques",
              "weight": 1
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
        "التمييز بين العبارة والدالة العبارية واستعمال المكممات والروابط المنطقية (تحضير للامتحان الجهوي)",
        "توظيف أنواع الاستدلال المناسبة في وضعيات بسيطة (المثال المضاد، فصل الحالات، التكافؤات، الخلف)"
      ],
      "capacitiesFR": [
        "Distinguer proposition et fonction propositionnelle et utiliser quantificateurs et connecteurs",
        "Utiliser le raisonnement adapté dans des situations simples (Examen Régional)"
      ],
      "sections": [
        {
          "ar": "I. العبارات والعمليات المنطقية والمكممات",
          "fr": "I. Propositions, connecteurs et quantificateurs",
          "items": [
            {
              "badge": "نشاط بنائي",
              "ar": "أنشطة استكشافية من اللغة والرياضيات لتمييز العبارة الرياضية وقيمة حقيقتها",
              "fr": "Activité : distinction des propositions et valeurs de vérité",
              "weight": 0.75
            },
            {
              "badge": "تعريف",
              "ar": "العبارة، الدالة العبارية، المكممان الكوني $\\forall$ والوجودي $\\exists$ ونفي عبارة مكممة",
              "fr": "Proposition, fonction propositionnelle, quantificateurs $\\forall, \\exists$ et négation",
              "weight": 1
            },
            {
              "badge": "تعريف",
              "ar": "النفي $\\overline{P}$، العطف ($P\\land Q$) والفصل ($P\\lor Q$) المنطقيان",
              "fr": "Négation, conjonction ($P\\land Q$) et disjonction ($P\\lor Q$)",
              "weight": 1
            },
            {
              "badge": "تعريف",
              "ar": "الاستلزام ($P\\Rightarrow Q$) والتكافؤ المنطقي ($P\\Leftrightarrow Q$)",
              "fr": "Implication ($P\\Rightarrow Q$) et équivalence logique ($P\\Leftrightarrow Q$)",
              "weight": 1
            }
          ]
        },
        {
          "ar": "II. أنماط الاستدلال البسيط",
          "fr": "II. Modes de raisonnement simples",
          "items": [
            {
              "badge": "طريقة",
              "ar": "أنواع الاستدلال: المثال المضاد، الخلف، فصل الحالات، والاستلزام المضاد للعكس + تمارين جهوية",
              "fr": "Contre-exemple, absurde, disjonction des cas et contraposée (type Régional)",
              "weight": 1.25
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
        "توظيف التناسبية والنسب المئوية وسلم التصاميم في وضعيات من الحياة اليومية",
        "حل معادلات ومتراجحات من الدرجة الأولى والثانية ونظمات $2\\times 2$ وترييض مسائل (امتحان جهوي)"
      ],
      "capacitiesFR": [
        "Utiliser proportionnalité, pourcentages et échelles dans des situations concrètes",
        "Résoudre équations, inéquations du 1er/2nd degré, systèmes $2\\times 2$ et modéliser des problèmes"
      ],
      "sections": [
        {
          "ar": "I. التناسبية والنسب المئوية",
          "fr": "I. Proportionnalité et pourcentages",
          "items": [
            {
              "badge": "نشاط بنائي",
              "ar": "أنشطة تفاعلية حول جدول التناسبية ومعامل التناسبية والرابع المتناسب",
              "fr": "Activité : tableau de proportionnalité et quatrième proportionnelle",
              "weight": 0.75
            },
            {
              "badge": "طريقة",
              "ar": "النسب المئوية، نسب الارتفاع والانخفاض ($1\\pm\\frac{t}{100}$) والتغيرات المتتالية والسلم",
              "fr": "Pourcentages, hausses/baisses successives et échelles",
              "weight": 1
            }
          ]
        },
        {
          "ar": "II. المعادلات والمتراجحات والنظمات",
          "fr": "II. Équations, inéquations et systèmes",
          "items": [
            {
              "badge": "طريقة",
              "ar": "المعادلات من الدرجة الثانية بمجهول واحد باستعمال المميز $\\Delta$ وتعميل ثلاثية الحدود",
              "fr": "Équations du second degré par le discriminant $\\Delta$ et factorisation",
              "weight": 1
            },
            {
              "badge": "طريقة",
              "ar": "إشارة ثلاثية الحدود $ax^2+bx+c$ وحل المتراجحات من الدرجة الأولى والثانية",
              "fr": "Signe du trinôme $ax^2+bx+c$ et résolution d’inéquations",
              "weight": 1
            },
            {
              "badge": "طريقة",
              "ar": "حل نظمات معادلتين من الدرجة الأولى بمجهولين (التعويض، التأليفة الخطية، المحددة)",
              "fr": "Résolution de systèmes linéaires $2\\times 2$ (substitution, combinaison, déterminant)",
              "weight": 1
            },
            {
              "badge": "تطبيق",
              "ar": "ترييض وحل مسائل حياتية واجتماعية (نماذج الامتحان الجهوي الموحد)",
              "fr": "Modélisation et résolution de problèmes (sujets Examen Régional)",
              "weight": 1.25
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
        "تحديد مجموعة تعريف دالة ودراسة زوجيتها ورتابتها وقيمها القصوى والدنيا",
        "تمثيل الدوال المرجعية مبيانيا واستغلال التمثيل في الحل المبياني للمعادلات والمتراجحات"
      ],
      "capacitiesFR": [
        "Déterminer domaine de définition, parité, monotonie et extremums d’une fonction",
        "Représenter les fonctions de référence et résoudre graphiquement équations et inéquations"
      ],
      "sections": [
        {
          "ar": "I. مفاهيم أساسية والرتابة والمطاريف",
          "fr": "I. Notions de base, monotonie et extremums",
          "items": [
            {
              "badge": "نشاط بنائي",
              "ar": "قراءة مبيانية تفاعلية لمفهوم الدالة، مجموعة التعريف، الصورة والسابق",
              "fr": "Activité : lecture graphique de domaine, images et antécédents",
              "weight": 0.75
            },
            {
              "badge": "تعريف",
              "ar": "مجموعة تعريف دالة حدودية أو جذرية، وتمثيلها المبياني في معلم متعامد",
              "fr": "Domaine de définition et courbe représentative d’une fonction",
              "weight": 1
            },
            {
              "badge": "تعريف",
              "ar": "الدالة الزوجية والدالة الفردية وتأويلهما المبياني (التماثل المحوري والمركزي)",
              "fr": "Fonctions paires et impaires : propriétés et symétries graphiques",
              "weight": 1.25
            },
            {
              "badge": "خاصية",
              "ar": "معدل التغير، رتابة دالة على مجال، وإنشاء جدول التغيرات",
              "fr": "Taux de variation, monotonie sur un intervalle et tableau de variations",
              "weight": 1.25
            },
            {
              "badge": "تعريف",
              "ar": "القيم القصوى والدنيا (المطاريف) والدالة المكبورة والمصغورة والمحدودة",
              "fr": "Extremums et fonctions majorées, minorées, bornées",
              "weight": 1
            }
          ]
        },
        {
          "ar": "II. الدوال المرجعية والحل المبياني",
          "fr": "II. Fonctions de référence et résolution graphique",
          "items": [
            {
              "badge": "خاصية",
              "ar": "الدوال المرجعية: $x\\mapsto ax+b$ و $x\\mapsto ax^2+bx+c$ و $x\\mapsto\\frac{ax+b}{cx+d}$",
              "fr": "Fonctions de référence : affines, trinômes et fonctions homographiques",
              "weight": 1.5
            },
            {
              "badge": "تطبيق",
              "ar": "الحل المبياني لمعادلات $f(x)=k$ و $f(x)=g(x)$ ومتراجحات (تمارين جهوية)",
              "fr": "Résolution graphique d’équations et d’inéquations (type Régional)",
              "weight": 1.25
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
        "التعرف على متتالية حسابية أو هندسية وتحديد حدها العام ومجموع حدودها المتتابعة",
        "توظيف المتتاليات الحسابية والهندسية في حل وضعيات ومسائل من الحياة اليومية (الامتحان الجهوي)"
      ],
      "capacitiesFR": [
        "Reconnaître une suite arithmétique/géométrique, déterminer terme général et somme",
        "Modéliser des situations concrètes par des suites (Examen Régional)"
      ],
      "sections": [
        {
          "ar": "I. عموميات والمتتاليات الحسابية والهندسية",
          "fr": "I. Généralités, suites arithmétiques et géométriques",
          "items": [
            {
              "badge": "نشاط بنائي",
              "ar": "أنشطة عددية من الحياة اليومية للتمييز بين التطور الخطي والتطور الأسي",
              "fr": "Activité : situations numériques d’évolution linéaire et géométrique",
              "weight": 0.75
            },
            {
              "badge": "تعريف",
              "ar": "المتتالية العددية (الحد العام، العلاقة الترجعية) ورتابة متتالية",
              "fr": "Suite numérique (terme général, récurrence) et monotonie",
              "weight": 1
            },
            {
              "badge": "خاصية",
              "ar": "المتتالية الحسابية: التعريف، الحد العام $u_n=u_p+(n-p)r$ ومجموع حدود متتابعة",
              "fr": "Suite arithmétique : définition, terme général et somme de termes consécutifs",
              "weight": 1.25
            },
            {
              "badge": "خاصية",
              "ar": "المتتالية الهندسية: التعريف، الحد العام $u_n=u_p\\cdot q^{n-p}$ ومجموع حدود متتابعة",
              "fr": "Suite géométrique : définition, terme général et somme de termes consécutifs",
              "weight": 1.25
            },
            {
              "badge": "تطبيق",
              "ar": "وضعيات ومسائل تطبيقية: الفائدة البسيطة والمركبة، النمو السكاني (تمارين جهوية)",
              "fr": "Applications : intérêts simples/composés, démographie (type Régional)",
              "weight": 0.75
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
