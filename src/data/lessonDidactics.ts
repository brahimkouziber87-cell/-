/**
 * إغناء محتوى الدروس: معطيات ديدكتيكية خاصة بكل درس، مستخلصة من التوجيهات التربوية
 * والبرامج الخاصة بتدريس الرياضيات بسلك التعليم الثانوي التأهيلي (2007).
 *
 * المفتاح: `${levelKey}|${chapterId}` (مثلا '2BSE_S1|L1').
 * تُستعمل في بطاقة تحضير الدرس (بدل النصوص العامة) وفي صفحة «الدفتر والبرامج».
 * الدروس التي لا تملك مدخلا هنا تحتفظ بالصيغ العامة السابقة.
 *
 * النصوص قابلة للتعديل من طرف الأستاذ في بطاقة التحضير؛ هذه قيم أولية مقترحة.
 */

import { ANNUAL_SOURCES, nullProtoRecord } from './curricula';
import type { IndexedChapter } from '../types';
import { DIDACTICS_1BSE } from './didactics/didactics_1bse';
import { DIDACTICS_2BSE_S2 } from './didactics/didactics_2bse';
import { DIDACTICS_LSH } from './didactics/didactics_lsh';
import { DIDACTICS_SM_ECO } from './didactics/didactics_sm_eco';
import { DIDACTICS_TCS } from './didactics/didactics_tcs';

export interface LessonDidactics {
  /** المكتسبات القبلية الضرورية */
  prerequisites: string[];
  /** توجيهات تربوية خاصة بالدرس (ما يُركَّز عليه، ما يُقبل دون برهان، حدود التعمق) */
  orientations: string[];
  /** الامتدادات داخل المادة وخارجها */
  extensions: string[];
  /** الصعوبات والأخطاء المتوقعة */
  difficulties: string[];
  /** سبل المعالجة والدعم */
  remediation: string[];
}

const DIDACTICS_2BSE_S1: Record<string, LessonDidactics> = {
  // ───────────── الثانية باكالوريا علوم تجريبية — الأسدس الأول ─────────────
  '2BSE_S1|L1': {
    prerequisites: [
      'النهايات الاعتيادية والعمليات على النهايات والأشكال غير المحددة (السنة الأولى باكالوريا)',
      'الدوال المرجعية وتمثيلاتها المبيانية، والرتابة وجدول التغيرات',
      'حل المعادلات والمتراجحات من الدرجة الثانية وإشارة حدودية',
      'عموميات حول الدوال ومركب دالتين، والرتابة على مجال',
    ],
    orientations: [
      'يُقارَب مفهوم الاتصال مبيانيا ثم يُعرَّف بالنهاية؛ لا يُطلب أي تعريف بصيغة $\\varepsilon$ و $\\alpha$',
      'تُقبل مبرهنة القيم الوسيطية وصورة مجال بدالة متصلة دون برهان، ويُركَّز على توظيفهما',
      'التركيز على إثبات وجود ووحدانية حل المعادلة $f(x)=0$ وتأطيره بالتفرع الثنائي مع استعمال الآلة الحاسبة',
      'تُقدَّم الدالة العكسية من خلال الدوال المرجعية، ويُستغل التماثل بالنسبة للمستقيم $y=x$ في التمثيل',
      'دالة الجذر من الرتبة $n$ تُدرس كدالة عكسية للدالة $x\\mapsto x^n$ على $[0,+\\infty[$',
    ],
    extensions: [
      'الاشتقاق ودراسة الدوال (اتصال الدالة القابلة للاشتقاق، الدالة العكسية)',
      'المتتاليات من نوع $u_{n+1}=f(u_n)$: نهاية متتالية واتصال $f$',
      'الدوال اللوغاريتمية والأسية (الدالة الأسية عكسية الدالة $\\ln$)',
      'الحل التقريبي للمعادلات في الفيزياء والعلوم التجريبية',
    ],
    difficulties: [
      'الخلط بين وجود نهاية في $x_0$ والاتصال في $x_0$ (إغفال شرط $\\lim_{x\\to x_0} f(x)=f(x_0)$)',
      'تطبيق مبرهنة القيم الوسيطية دون التحقق من الاتصال، أو استنتاج الوحدانية دون الرتابة القطعية',
      'أخطاء في رفع الأشكال غير المحددة، خاصة مع الجذور (المرافق)',
      'اعتبار $\\sqrt[n]{x}$ معرفة لكل $x$ حقيقي، والخلط بين $(\\sqrt[n]{x})^n$ و $\\sqrt[n]{x^n}$',
    ],
    remediation: [
      'أمثلة مضادة مبيانية لدوال غير متصلة أو غير رتيبة تبيّن ضرورة كل شرط',
      'اعتماد خطاطة تحرير ثابتة: الاتصال ← الرتابة القطعية ← إشارة $f(a)\\cdot f(b)$ ← الخلاصة',
      'سلسلة تمارين قصيرة متدرجة في رفع الأشكال غير المحددة قبل الشروع في الاتصال',
      'التحقق بالآلة الحاسبة أو GeoGebra من تأطير الحل بعد كل تفرع ثنائي',
    ],
  },
  '2BSE_S1|L2': {
    prerequisites: [
      'قابلية الاشتقاق في نقطة والعدد المشتق ومعادلة المماس (السنة الأولى باكالوريا)',
      'مشتقات الدوال الاعتيادية والعمليات على الدوال القابلة للاشتقاق',
      'الاتصال والدالة العكسية ودالة الجذر من الرتبة $n$ (الدرس السابق)',
    ],
    orientations: [
      'يُراجَع الاشتقاق بسرعة عبر أنشطة، ويُركَّز على الجديد: مشتقة مركب دالتين ومشتقة الدالة العكسية',
      'التأويل الهندسي للنهايات عند دراسة الاشتقاق على اليمين واليسار: نصف مماس، مماس عمودي، نقطة مزواة',
      'تُعطى مشتقة الدالة العكسية في نقطة وتُستعمل لحساب مشتقات $\\sqrt[n]{x}$ والقوى الجذرية',
      'تُستعمل إشارة المشتقة لتحديد الرتابة، والمشتقة الثانية تمهيدا للتقعر',
    ],
    extensions: [
      'دراسة الدوال (المطاريف، التقعر، نقط الانعطاف)',
      'الدوال الأصلية (المشتقة مقروءة في الاتجاه المعاكس)',
      'السرعة والتسارع اللحظيان في الفيزياء، ومعدلات التغير',
    ],
    difficulties: [
      'الخلط بين قابلية الاشتقاق والاتصال (الاتصال شرط لازم غير كاف)',
      'أخطاء في مشتقة مركب دالتين: إغفال العامل $u^{\\prime}(x)$',
      'صعوبة التأويل الهندسي لنهاية معدل التغير اللانهائية (مماس عمودي)',
    ],
    remediation: [
      'جدول مقارنة: دالة متصلة غير قابلة للاشتقاق ($|x|$ في $0$، $\\sqrt{x}$ في $0$) مع تمثيلها المبياني',
      'تمارين تفكيك دالة مركبة إلى دالتين قبل الاشتقاق',
      'رسم أنصاف المماسات على GeoGebra لربط قيمة النهاية بالشكل الهندسي',
    ],
  },
  '2BSE_S1|L3': {
    prerequisites: [
      'النهايات والاتصال والاشتقاق (الدرسان السابقان)',
      'الفروع اللانهائية والمقاربات (السنة الأولى باكالوريا)',
      'حل المعادلات والمتراجحات ودراسة الإشارة',
    ],
    orientations: [
      'الهدف هو الدراسة الكاملة لدالة: مجموعة التعريف، النهايات، الفروع اللانهائية، التغيرات، التقعر، التمثيل',
      'التقعر ونقط الانعطاف تُحدد بإشارة المشتقة الثانية، دون الخوض في تعريف التحدب بصيغته العامة',
      'مركز التماثل ومحور التماثل يُثبتان بالعلاقتين $f(2a-x)+f(x)=2b$ و $f(2a-x)=f(x)$',
      'استغلال التمثيل المبياني لحل معادلات ومتراجحات مبيانيا ولتحديد عدد الحلول',
      'دراسة الدوال اللاجذرية والدوال المثلثية البسيطة وفق ما يسمح به البرنامج',
    ],
    extensions: [
      'المتتاليات $u_{n+1}=f(u_n)$ (استغلال تغيرات $f$ وتمثيلها)',
      'الدوال اللوغاريتمية والأسية: نفس منهجية الدراسة',
      'المسائل التوليفية في الامتحان الوطني',
    ],
    difficulties: [
      'الخلط بين المقارب المائل والاتجاه المقارب (فرع شلجمي)',
      'إغفال دراسة الوضع النسبي للمنحنى ومقاربه',
      'تمثيل مبياني غير منسجم مع جدول التغيرات (المماسات الأفقية، نقط الانعطاف)',
    ],
    remediation: [
      'خطاطة منهجية لدراسة الفروع اللانهائية في شكل شجرة قرار',
      'تمارين قراءة مبيانية: الانطلاق من منحنى لاستخراج النهايات والتغيرات والإشارة',
      'مقارنة التمثيل اليدوي بتمثيل GeoGebra وتصحيح التناقضات',
    ],
  },
  '2BSE_S1|L4': {
    prerequisites: [
      'المتتاليات الحسابية والهندسية، الحد العام والمجموع (السنة الأولى باكالوريا)',
      'الاستدلال بالترجع',
      'النهايات والاتصال ودراسة الدوال',
    ],
    orientations: [
      'تُقبل خاصية: كل متتالية تزايدية ومكبورة متقاربة (وكل متتالية تناقصية ومصغورة)',
      'التركيز على المتتاليات من نوع $u_{n+1}=f(u_n)$: التأطير بالترجع، الرتابة، التقارب، والنهاية عبر $f(\\ell)=\\ell$ مع اتصال $f$',
      'نهايات المتتاليات المرجعية ($n^p$ و $q^n$ و $\\sqrt{n}$) ومصاديق المقارنة والتأطير',
      'المتتالية المساعدة (حسابية أو هندسية) أداة أساسية لتحديد الحد العام والنهاية',
      'تمثيل الحدود الأولى على المحور انطلاقا من منحنى $f$ والمستقيم $y=x$',
    ],
    extensions: [
      'الدوال اللوغاريتمية والأسية: متتاليات من نوع $\\ln(u_n)$ و $e^{u_n}$',
      'الحساب التكاملي: متتاليات معرفة بتكامل',
      'النماذج الرياضية للنمو والتناقص (فوائد مركبة، تكاثر، تفكك إشعاعي)',
    ],
    difficulties: [
      'استنتاج النهاية من $f(\\ell)=\\ell$ دون إثبات التقارب أولا',
      'كتابة خاطئة لمرحلة الوراثة في الاستدلال بالترجع',
      'الخلط بين $q^n$ ونهايتها حسب قيم $q$ (خاصة $q=-1$ و $q$ سالب)',
    ],
    remediation: [
      'نموذج تحرير كامل للاستدلال بالترجع يُعتمد في القسم والفروض',
      'أمثلة مضادة: متتالية مكبورة غير رتيبة غير متقاربة',
      'تمثيل المتتالية بخطاطة «السلم/الحلزون» على GeoGebra لتخمين الرتابة والنهاية قبل البرهان',
    ],
  },
  '2BSE_S1|L5': {
    prerequisites: [
      'مشتقات الدوال الاعتيادية والعمليات على المشتقات ومشتقة مركب دالتين',
      'الاتصال على مجال',
    ],
    orientations: [
      'يُقبل وجود دالة أصلية لكل دالة متصلة على مجال',
      'التركيز على تحديد الدوال الأصلية انطلاقا من جدول المشتقات مقروءا عكسيا: $u^n u^{\\prime}$ و $\\dfrac{u^{\\prime}}{u^2}$ و $\\dfrac{u^{\\prime}}{\\sqrt{u}}$ ...',
      'الدالة الأصلية التي تأخذ قيمة معلومة في نقطة معلومة (وحدانيتها)',
      'تهيئ هذه الفقرة لتعريف الدالة $\\ln$ كدالة أصلية للدالة $x\\mapsto \\dfrac{1}{x}$',
    ],
    extensions: [
      'الدوال اللوغاريتمية (تعريف $\\ln$)',
      'الحساب التكاملي وحساب المساحات (الأسدس الثاني)',
      'المعادلات التفاضلية',
    ],
    difficulties: [
      'إغفال الثابت عند تحديد مجموعة الدوال الأصلية',
      'صعوبة التعرف على الشكل $u^{\\prime}\\cdot g(u)$ داخل التعبير',
      'الخلط بين دالة أصلية ومشتقة',
    ],
    remediation: [
      'التحقق المنهجي بالاشتقاق بعد كل حساب لدالة أصلية',
      'تمارين «إكمال التعبير» لإظهار المشتقة $u^{\\prime}$ (ضرب وقسمة بعدد)',
    ],
  },
  '2BSE_S1|L6': {
    prerequisites: [
      'الدوال الأصلية (الدرس السابق)',
      'النهايات والاتصال والاشتقاق ودراسة الدوال',
      'الدالة العكسية',
    ],
    orientations: [
      'تُعرَّف الدالة $\\ln$ كالدالة الأصلية للدالة $x\\mapsto \\dfrac{1}{x}$ على $]0,+\\infty[$ التي تنعدم في $1$',
      'تُستنتج الخاصيات الجبرية ($\\ln(ab)=\\ln a+\\ln b$ ...) والنهايات الأساسية وتُوظف في الحساب',
      'النهايات المرجعية: $\\dfrac{\\ln x}{x}$ و $x\\ln x$ و $\\dfrac{\\ln(1+x)}{x}$ تُستعمل لرفع الأشكال غير المحددة',
      'الدالة $\\ln|u|$ ومشتقتها $\\dfrac{u^{\\prime}}{u}$ على مجال لا تنعدم فيه $u$، والدالة اللوغاريتمية للأساس $a$ ($\\log_{10}$ في العلوم)',
      'الدراسة الكاملة لدوال لوغاريتمية وحل معادلات ومتراجحات لوغاريتمية مع الحرص على مجموعة التعريف',
    ],
    extensions: [
      'الدوال الأسية (الأسدس الثاني) كدالة عكسية للدالة $\\ln$',
      'المتتاليات: حل المتراجحات من نوع $q^n<\\varepsilon$',
      'السلم اللوغاريتمي في الكيمياء (pH) والفيزياء (الشدة الصوتية)',
    ],
    difficulties: [
      'إغفال شرط الوجود ($x>0$) عند حل المعادلات والمتراجحات',
      'أخطاء مثل $\\ln(a+b)=\\ln a+\\ln b$ أو $(\\ln a)^2=2\\ln a$',
      'تغيير اتجاه المتراجحة دون مبرر عند المرور إلى $\\ln$',
    ],
    remediation: [
      'البدء دائما بتحديد مجموعة التعريف وكتابتها في رأس الحل',
      'جدول «صحيح/خطأ» للخاصيات الجبرية مع أمثلة عددية مضادة',
      'تمارين قصيرة على المتراجحات مع التذكير برتابة $\\ln$',
    ],
  },
  '2BSE_S1|L7': {
    prerequisites: [
      'الحساب المتجهي والجداء السلمي والهندسة التحليلية في المستوى',
      'الحساب المثلثي ($\\cos$ و $\\sin$، الدائرة المثلثية والصيغ الأساسية)',
      'حساب المسافات في معلم متعامد ممنظم',
    ],
    orientations: [
      'يُقدم $\\mathbb{C}$ كمجموعة تمدد $\\mathbb{R}$ ويُقبل وجودها؛ يُركَّز على الحساب الجبري والتمثيل الهندسي للأعداد العقدية',
      'الشكل الجبري $z=a+ib$، اللّحق (نقطة، متجهة، منتصف قطعة)، المرافق والمعيار ($AB=|z_B-z_A|$)',
      'عمدة عدد عقدي غير منعدم، الشكل المثلثي، عمدة جداء وخارج وقوة وصيغة موافر',
      'يمهد هذا الجزء الأول لاستكمال الدرس في بداية الأسدس الثاني (الشكل الأسي، المعادلات والتحويلات)',
    ],
    extensions: [
      'الأعداد العقدية — الجزء الثاني (بداية الأسدس الثاني): الشكل الأسي، الإخطاط، المعادلات والتحويلات الهندسية',
      'الهندسة في المستوى (مجموعات النقط مثل الدائرة والواسط باستعمال المعيار واللّحق)',
      'الفيزياء: التمثيل العقدي للمقادير الجيبية',
    ],
    difficulties: [
      'الخلط بين الجزء الحقيقي والجزء التخيلي (اعتبار $i$ ضمن الجزء التخيلي)',
      'الخلط بين المعيار والعمدة أو بين عمدة $z$ وعمدة مرافقه $\\overline{z}$',
      'أخطاء في تحديد العمدة حسب الربع (إشارة $\\cos\\theta$ و $\\sin\\theta$)',
    ],
    remediation: [
      'تمثيل منهجي لكل عدد عقدي بنقطة في المستوى قبل حساب معياره وعمدته',
      'الانتقال المتدرج من الشكل الجبري إلى الشكل المثلثي عبر التعميل بالمعيار',
      'استعمال الدائرة المثلثية وتوظيف GeoGebra لربط المرافق والمقابل بالتماثلات',
    ],
  },
};

export const LESSON_DIDACTICS: Record<string, LessonDidactics> = nullProtoRecord(
  Object.entries({
    ...DIDACTICS_TCS,
    ...DIDACTICS_LSH,
    ...DIDACTICS_1BSE,
    ...DIDACTICS_2BSE_S1,
    ...DIDACTICS_2BSE_S2,
    ...DIDACTICS_SM_ECO,
  })
);

const SHARED_DIDACTIC_LEVEL_ALIASES: Record<string, string> = {
  TCT_S1: 'TCS_S1',
  TCT_S2: 'TCS_S2',
  '2BSTE_S1': '2BSE_S1',
  '2BSTE_S2': '2BSE_S2',
  '1BSTE_S1': '1BSE_S1',
  '1BSTE_S2': '1BSE_S2',
  '2BSGC_S1': '2BECO_S1',
  '2BSGC_S2': '2BECO_S2',
  TCO_S1: 'TCLSH_S1',
  TCO_S2: 'TCLSH_S2',
};

const SHARED_1BSM_CHAPTER_ALIASES: Record<string, string> = {
  '1BSM_S1|L3': '1BSE_S1|L2',
  '1BSM_S1|L4': '1BSE_S1|L3',
  '1BSM_S1|L5': '1BSE_S1|L4',
  '1BSM_S1|L6': '1BSE_S1|L6',
  '1BSM_S1|L7': '1BSE_S1|L5',
  '1BSM_S2|L1': '1BSE_S2|L1',
  '1BSM_S2|L2': '1BSE_S2|L2',
  '1BSM_S2|L3': '1BSE_S2|L3',
  '1BSM_S2|L6': '1BSE_S2|L5',
};

function lookupSemesterDidactics(semKey: string, chId: string): LessonDidactics | null {
  const direct = LESSON_DIDACTICS[`${semKey}|${chId}`];
  if (direct) return direct;
  const smAlias = SHARED_1BSM_CHAPTER_ALIASES[`${semKey}|${chId}`];
  if (smAlias && LESSON_DIDACTICS[smAlias]) return LESSON_DIDACTICS[smAlias];
  const levelAlias = SHARED_DIDACTIC_LEVEL_ALIASES[semKey];
  if (levelAlias && LESSON_DIDACTICS[`${levelAlias}|${chId}`]) {
    return LESSON_DIDACTICS[`${levelAlias}|${chId}`];
  }
  return null;
}

export function getLessonDidactics(levelKey: string, chapterId: string): LessonDidactics | null {
  const direct = lookupSemesterDidactics(levelKey, chapterId);
  if (direct) return direct;
  // الدفتر السنوي: دروس الأسدس الأول بمعرفاتها، ودروس الأسدس الثاني أعيد ترقيمها
  const src = ANNUAL_SOURCES[levelKey];
  if (!src) return null;
  const s2Id = Object.keys(src.chapterMap).find((k) => src.chapterMap[k] === chapterId);
  return s2Id
    ? lookupSemesterDidactics(src.s2, s2Id)
    : lookupSemesterDidactics(src.s1, chapterId);
}

/**
 * يبني معطيات ديداكتيكية فرنسية متخصصة (المسالك الدولية BIOF) لكل درس وفق مجاله الرياضي
 * والتوجيهات التربوية الرسمية (2007) والقدرات المنتظرة للدرس.
 */
export function getLessonDidacticsFR(
  chapter: IndexedChapter,
  prevChapter: IndexedChapter | null,
  nextChapter: IndexedChapter | null,
  levelNameFR: string,
  diagFrList: string[] = []
): LessonDidactics {
  const titleL = `${chapter.fr} ${chapter.sections.map((s) => s.fr).join(' ')}`.toLowerCase();
  const hasTice = chapter.items.some((it) => it.badge === 'TICE');
  const secSummary = chapter.sections
    .slice(0, 3)
    .map((s) => s.fr.replace(/^[IVX]+\.\s*/, '').trim())
    .filter(Boolean);

  const prerequisites: string[] = [];
  const orientations: string[] = [];
  const extensions: string[] = [];
  const difficulties: string[] = [];
  const remediation: string[] = [];

  if (prevChapter) {
    prerequisites.push(`Acquis structurants du chapitre précédent : « ${prevChapter.fr} »`);
  }
  if (diagFrList.length > 0) {
    prerequisites.push(...diagFrList.slice(0, 2));
  }

  if (/(continu|limite|dériv|étude de fonction|t\.a\.f|rolle)/.test(titleL)) {
    prerequisites.push(
      'Calcul algébrique, factorisation, étude de signe et fonctions de référence des niveaux antérieurs'
    );
    orientations.push(
      `Approcher les notions analytiques graphiquement avant leur institutionnalisation formelle (${levelNameFR})`,
      'Vérifier explicitement les hypothèses des théorèmes (continuité sur un intervalle, dérivabilité, monotonie stricte pour le T.V.I. ou la bijection)',
      'Articuler systématiquement le registre algébrique (calcul de limites / dérivées) et l’interprétation géométrique (asymptotes, demi-tangentes, concavité)'
    );
    difficulties.push(
      'Application du T.V.I. ou du théorème de la bijection sans vérifier toutes les hypothèses (continuité, monotonie stricte)',
      'Erreurs dans la levée des formes indéterminées ou l’oubli du facteur $u\'(x)$ lors de la dérivation d’une fonction composée',
      'Confusion entre branche parabolique et asymptote oblique ou incohérence entre tableau de variations et courbe $\\mathcal{C}_f$'
    );
    remediation.push(
      'Exiger un canevas rédactionnel fixe listant chaque hypothèse avant la conclusion du théorème',
      'Proposer des contre-exemples graphiques (fonctions discontinues ou non dérivables en un point) et valider les tracés sur GeoGebra'
    );
  } else if (/(logarithm|exponent|primitiv|intégral|différentiel)/.test(titleL)) {
    prerequisites.push(
      'Continuité, dérivabilité des fonctions composées et théorème de la fonction réciproque'
    );
    orientations.push(
      'Introduire les nouvelles fonctions et techniques de calcul intégral en s’appuyant sur la continuité et la lecture inverse des dérivées usuelles',
      'Mettre l’accent sur les limites de référence (croissances comparées), le domaine de validité et l’interprétation géométrique des aires et volumes'
    );
    difficulties.push(
      'Oubli de la condition d’existence ($u(x)>0$ pour $\\ln(u)$) lors de la résolution d’équations ou d’inéquations',
      'Confusion entre dérivée et primitive, oubli de la constante d’intégration ou du signe de $f(x)-g(x)$ dans un calcul d’aire'
    );
    remediation.push(
      'Imposer la détermination préalable du domaine d’étude en tête de toute résolution',
      'Systématiser la vérification par dérivation après chaque calcul de primitive ou d’intégration par parties'
    );
  } else if (/(suite)/.test(titleL)) {
    prerequisites.push(
      'Raisonnement par récurrence, encadrement dans $\\mathbb{R}$ et variations d’une fonction numérique'
    );
    orientations.push(
      'Exploiter les suites arithmétiques et géométriques auxiliaires ainsi que les critères de convergence monotone et d’encadrement',
      'Pour les suites récurrentes $u_{n+1}=f(u_n)$, articuler encadrement par récurrence, monotonie, convergence puis résolution de $f(\\ell)=\\ell$ sous continuité de $f$'
    );
    difficulties.push(
      'Passage direct à l’équation $f(\\ell)=\\ell$ sans avoir préalablement établi la convergence de la suite $(u_n)$',
      'Rédaction défectueuse de l’hérédité dans la récurrence ou erreur sur le nombre de termes $n-p+1$ d’une somme'
    );
    remediation.push(
      'Adopter une rédaction-type de la récurrence (initialisation, hypothèse fixée pour un $n$, hérédité, conclusion)',
      'Visualiser les premiers termes en escalier ou en escargot à l’aide de $\\mathcal{C}_f$ et de la droite $y=x$'
    );
  } else if (/(complexe)/.test(titleL)) {
    const isPart1 = /partie\s*i\b|الجزء الأول/i.test(chapter.fr + ' ' + chapter.ar);
    const isPart2 = /partie\s*ii\b|الجزء الثاني/i.test(chapter.fr + ' ' + chapter.ar);
    prerequisites.push(
      isPart2
        ? 'Nombres complexes — Partie I (forme algébrique, affixe, conjugué, module, argument, forme trigonométrique, formule de Moivre) et équations du 2nd degré dans $\\mathbb{R}$'
        : 'Calcul trigonométrique, produit scalaire, calcul vectoriel et géométrie analytique du plan'
    );
    if (isPart1) {
      orientations.push(
        'Construire les représentations algébrique et géométrique dans le plan complexe (affixe d’un point/vecteur, distance $AB=|z_B-z_A|$, alignement)',
        'Maîtriser conjugué, module, argument, forme trigonométrique et formule de Moivre en préparation de la Partie II (notation exponentielle et transformations)'
      );
      difficulties.push(
        'Confusion entre partie imaginaire et terme en $i$, ou entre argument de $z$ et de $\\overline{z}$',
        'Détermination erronée de l’argument selon le quadrant (signe de $\\cos\\theta$ et $\\sin\\theta$)'
      );
      remediation.push(
        'Placer systématiquement le point image dans le plan complexe avant tout calcul de module et d’argument',
        'S’appuyer sur le cercle trigonométrique et GeoGebra pour relier conjugué et opposé aux symétries'
      );
    } else if (isPart2) {
      orientations.push(
        'Maîtriser la notation exponentielle $re^{i\\theta}$, les formules d’Euler (linéarisation trigonométrique) et la résolution dans $\\mathbb{C}$ des équations du 2nd degré à coefficients réels',
        'Traduire translation, homothétie et rotation en écriture complexe et exploiter $\\frac{z_C-z_A}{z_B-z_A}$ (alignement, orthogonalité, nature d’un triangle, cocyclicité)'
      );
      difficulties.push(
        'Écriture abusive du radical $\\sqrt{\\Delta}$ pour $\\Delta<0$ au lieu d’utiliser $\\pm i\\sqrt{-\\Delta}$',
        'Inversion de l’ordre des affixes dans $\\frac{z_C-z_A}{z_B-z_A}$ associé à l’angle $(\\overrightarrow{AB},\\overrightarrow{AC})$'
      );
      remediation.push(
        'Dresser un tableau récapitulatif des formes algébrique, trigonométrique et exponentielle ainsi que des écritures complexes des transformations',
        'Exploiter GeoGebra pour visualiser l’image d’une figure par rotation ou homothétie'
      );
    } else {
      orientations.push(
        'Maîtriser le passage entre forme algébrique, trigonométrique et exponentielle $re^{i\\theta}$ (formules de Moivre et d’Euler)',
        'Traduire les configurations géométriques (distances, angles orientés, alignement, orthogonalité, transformations) en écritures complexes'
      );
      difficulties.push(
        'Détermination erronée de l’argument selon le quadrant ou écriture abusive du radical $\\sqrt{\\Delta}$ pour un complexe non réel positif',
        'Inversion de l’ordre des affixes dans le quotient $\\frac{z_C-z_A}{z_B-z_A}$ associé à l’angle $(\\overrightarrow{AB},\\overrightarrow{AC})$'
      );
      remediation.push(
        'Représenter systématiquement le point image dans le plan complexe avant tout calcul de module et d’argument',
        'Dresser un tableau de correspondance entre relations complexes et propriétés géométriques'
      );
    }
  } else if (/(arithmét|structure|algébrique|ensemble|logique)/.test(titleL)) {
    prerequisites.push(
      'Propriétés des entiers, divisibilité, connecteurs logiques et modes de raisonnement mathématique'
    );
    orientations.push(
      'Développer la rigueur démonstrative : quantificateurs $\\forall$ et $\\exists$, contraposée, absurde, disjonction des cas et récurrence',
      'Illustrer les concepts arithmétiques (division euclidienne, congruences, Bézout, Gauss) et algébriques par des exemples structurants'
    );
    difficulties.push(
      'Inversion de l’ordre des quantificateurs ou négation incorrecte d’une implication $P\\Rightarrow Q$',
      'Application du théorème de Gauss ou simplification d’une congruence sans vérifier l’hypothèse $\\mathrm{pgcd}(a,n)=1$'
    );
    remediation.push(
      'Vérifier explicitement les conditions de primalité ou de stabilité avant d’invoquer tout théorème arithmétique ou algébrique',
      'Recourir à des contre-exemples numériques ciblés pour corriger les représentations erronées'
    );
  } else if (/(probabil|dénombre|statist)/.test(titleL)) {
    prerequisites.push(
      'Opérations sur les ensembles finis, arbres de choix, pourcentages et sommes finies'
    );
    orientations.push(
      'Modéliser rigoureusement l’expérience aléatoire ou la situation de dénombrement (tirages simultanés, successifs avec ou sans remise)',
      'Exploiter les arbres pondérés, les probabilités conditionnelles, la formule des probabilités totales et les variables aléatoires (loi binomiale)'
    );
    difficulties.push(
      'Confusion entre tirage avec ordre ($A_n^p$, $n^p$) et sans ordre ($C_n^p$), ou entre événements incompatibles et événements indépendants',
      'Confusion entre probabilité conditionnelle $P_A(B)$ et probabilité de l’intersection $P(A\\cap B)$'
    );
    remediation.push(
      'Traduire systématiquement l’énoncé par un arbre pondéré en vérifiant que la somme des branches issues d’un nœud vaut $1$',
      'Utiliser un tableau comparatif des modèles d’urnes et vérifier la cohérence de la loi de probabilité ($\\sum p_i = 1$)'
    );
  } else {
    prerequisites.push(
      'Calcul vectoriel, repérage analytique, trigonométrie et configurations géométriques fondamentales'
    );
    orientations.push(
      `Respecter les orientations pédagogiques officielles (${levelNameFR}) en privilégiant une situation-problème de découverte`,
      'Articuler l’outil vectoriel, le produit scalaire / vectoriel et le repérage analytique pour caractériser droites, plans, cercles ou sphères'
    );
    difficulties.push(
      'Confusion entre représentation paramétrique et équation cartésienne, ou erreurs de signes dans les coordonnées vectorielles',
      'Difficulté de visualisation spatiale ou d’orientation des angles dans le plan'
    );
    remediation.push(
      'S’appuyer systématiquement sur une figure codée (et une simulation dynamique GeoGebra 2D/3D) avant la mise en équation',
      'Vérifier les résultats analytiques (appartenance d’un point, orthogonalité d’un vecteur normal) par substitution directe'
    );
  }

  if (secSummary.length > 0) {
    orientations.push(`Progression structurée autour des axes : ${secSummary.join(' · ')}`);
  }
  if (hasTice) {
    orientations.push(
      'Intégrer l’outil informatique (GeoGebra / Tableur / Calculatrice) pour conjecturer, visualiser et valider les résultats'
    );
  }

  if (nextChapter) {
    extensions.push(`Prolongement direct dans le programme : « ${nextChapter.fr} »`);
  }
  extensions.push(
    'Réinvestissement dans les problèmes de synthèse, les devoirs surveillés (Note 142-08) et les applications en Physique-Chimie / SVT / Économie'
  );

  return {
    prerequisites,
    orientations,
    extensions,
    difficulties,
    remediation,
  };
}

export function formatDidacticList(items: string[]): string {
  return items.map((t) => `• ${t}`).join('\n');
}
