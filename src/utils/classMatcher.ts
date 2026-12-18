import { CURRICULA } from '../data/curricula';
import type { LevelCurriculum } from '../types';

export type RecognitionConfidence = 'high' | 'medium' | 'ambiguous' | 'unknown';

export interface AssignedClassRecognition {
  id: string;
  rawInput: string;
  className: string;
  levelKey: string | null;
  trackCode: string | null;
  trackNameAR: string | null;
  weeklyHours: number | null;
  coefficient: number | null;
  isBiofHint: boolean;
  confidence: RecognitionConfidence;
  reason: string;
}

/**
 * ينقّي نص الإدخال (عربي/فرنسي/رموز مسار) لتسهيل المطابقة التلقائية.
 */
function normalizeMatchText(raw: string): string {
  return raw
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // remove French accents (é -> e, è -> e)
    .replace(/[أإآ]/g, 'ا')
    .replace(/[-_./\\()[\]]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toUpperCase();
}

function buildResult(
  id: string,
  rawInput: string,
  className: string,
  levelKey: string | null,
  isBiofHint: boolean,
  confidence: RecognitionConfidence,
  reason: string
): AssignedClassRecognition {
  const cur: LevelCurriculum | undefined = levelKey ? CURRICULA[levelKey] : undefined;
  return {
    id,
    rawInput,
    className,
    levelKey: cur ? cur.key : null,
    trackCode: cur ? cur.trackCode : null,
    trackNameAR: cur ? cur.cover : null,
    weeklyHours: cur ? cur.weeklyHours : null,
    coefficient: cur ? (cur.coefficient ?? null) : null,
    isBiofHint,
    confidence: cur ? confidence : 'unknown',
    reason: cur ? reason : reason,
  };
}

/**
 * يتعرف تلقائياً على المسلك/المستوى المعتمد (من بين 15 مسلكاً رسمياً بالسلك التأهيلي)
 * انطلاقاً من اسم القسم المسند بصيغة مسار أو الصيغ العربية أو الفرنسية المتداولة.
 */
export function recognizeTrackFromClassName(
  rawName: string,
  rowId = 'row'
): AssignedClassRecognition {
  const className = rawName.trim().replace(/\s+/g, ' ');
  if (!className) {
    return buildResult(rowId, rawName, '', null, false, 'unknown', 'اسم قسم فارغ');
  }

  const norm = normalizeMatchText(className);
  const tokens = norm.split(' ').filter(Boolean);
  const hasToken = (t: string) => tokens.includes(t);
  const hasSub = (s: string) => norm.includes(s);

  const isBiofHint =
    hasToken('F') ||
    hasToken('FR') ||
    hasToken('BIOF') ||
    hasSub('BIOF') ||
    hasSub('APCF') ||
    hasSub('BAPCF') ||
    hasSub('SF') ||
    hasSub('SMF') ||
    hasSub('SEF') ||
    hasSub('SPF') ||
    hasSub('SVTF') ||
    hasSub('TCSF') ||
    hasSub('TCTF') ||
    hasSub('خيار فرنس') ||
    hasSub('فرنسيه') ||
    hasSub('دولي');

  // 1) Exact code prefixes (e.g. 2BSE-1, 1BSM2, TCS-3, TCT1, TCLSH2, 2BSTE-1, 2BSGC-1...)
  const compact = norm.replace(/\s+/g, '');
  const exactPrefixRules: Array<{
    re: RegExp;
    key: string;
    reason: string;
  }> = [
    { re: /^2B?SGC/, key: '2BSGC_Y', reason: 'تطابق مباشر مع رمز مسلك التدبير المحاسباتي (2BSGC)' },
    { re: /^2B?(STE|STM)/, key: '2BSTE_Y', reason: 'تطابق مباشر مع رمز العلوم والتكنولوجيات (2BSTE/STM)' },
    { re: /^2B?ECO/, key: '2BECO_Y', reason: 'تطابق مباشر مع رمز العلوم الاقتصادية (2BECO)' },
    { re: /^2B?(LSH|L\d|SH\d)/, key: '2BLSH_Y', reason: 'تطابق مباشر مع رمز الآداب والعلوم الإنسانية (2BLSH)' },
    { re: /^2B?(SM|SMA|SMB)/, key: '2BSM_Y', reason: 'تطابق مباشر مع رمز العلوم الرياضية (2BSM)' },
    { re: /^2B?(SE|SP|SPC|PC|SVT|EXP|APCF)/, key: '2BSE_Y', reason: 'تطابق مباشر مع رمز العلوم التجريبية (2BSE)' },
    { re: /^1B?(STE|STM)/, key: '1BSTE_Y', reason: 'تطابق مباشر مع رمز الأولى باك تكنولوجيات (1BSTE/STM)' },
    { re: /^1B?(ECO|SGC)/, key: '1BECO_Y', reason: 'تطابق مباشر مع رمز الأولى باك اقتصاد وتدبير (1BECO)' },
    { re: /^1B?(LSH|L\d|SH\d)/, key: '1BLSH_Y', reason: 'تطابق مباشر مع رمز الأولى باك آداب وعلوم إنسانية (1BLSH)' },
    { re: /^1B?(SM)/, key: '1BSM_Y', reason: 'تطابق مباشر مع رمز الأولى باك علوم رياضية (1BSM)' },
    { re: /^1B?(SE|SEX|SP|SVT|EXP|APCF)/, key: '1BSE_Y', reason: 'تطابق مباشر مع رمز الأولى باك علوم تجريبية (1BSE)' },
    { re: /^TCO/, key: 'TCO_Y', reason: 'تطابق مباشر مع رمز جذع مشترك تعليم أصيل (TCO)' },
    { re: /^TCT/, key: 'TCT_Y', reason: 'تطابق مباشر مع رمز جذع مشترك تكنولوجي (TCT)' },
    { re: /^TC(LSH|L\d|SH|LET)/, key: 'TCLSH_Y', reason: 'تطابق مباشر مع رمز جذع مشترك آداب (TCLSH)' },
    { re: /^TC(S|SF|SCF|SC)/, key: 'TCS_Y', reason: 'تطابق مباشر مع رمز جذع مشترك علمي (TCS)' },
  ];

  for (const rule of exactPrefixRules) {
    if (rule.re.test(compact)) {
      return buildResult(rowId, rawName, className, rule.key, isBiofHint, 'high', rule.reason);
    }
  }

  // 2) Determine Cycle / Year Level (2BAC vs 1BAC vs Tronc Commun)
  // أولوية للصيغ الصريحة حتى لا يطغى رقم الفوج الأخير (مثل: أولى باك 2 أو جذع مشترك 1)
  const explicit1Bac =
    /(^|\s)(1ERE|1ER|1BAC|1B|1APCF|1BAPCF)(\s|$)/.test(norm) ||
    hasSub('1BAC') ||
    hasSub('1ERE') ||
    hasSub('الاولي باك') ||
    hasSub('اولي باك') ||
    hasSub('1 باك') ||
    hasSub('الاولي بكالوريا') ||
    hasSub('اولي بكالوريا');

  const explicit2Bac =
    /(^|\s)(2EME|2E|2BAC|2B|2APCF|2BAPCF|TLE)(\s|$)/.test(norm) ||
    hasSub('2BAC') ||
    hasSub('2EME') ||
    hasSub('الثانيه باك') ||
    hasSub('ثانيه باك') ||
    hasSub('2 باك') ||
    hasSub('الثانيه بكالوريا') ||
    hasSub('ثانيه بكالوريا');

  const explicitTC =
    /(^|\s)(TC|TCS|TCT|TCO|TCL|TCLSH|TRONC)(\s|$)/.test(norm) ||
    hasSub('جذع') ||
    hasSub('جدع') ||
    hasSub('ج م') ||
    hasSub('ترونك') ||
    hasSub('TRONC COMMUN');

  const is2Bac = explicit2Bac || (!explicit1Bac && !explicitTC && /^2\s+\S/.test(norm));
  const is1Bac = explicit1Bac || (!explicit2Bac && !explicitTC && /^1\s+\S/.test(norm));
  const isTC = explicitTC && !is2Bac && !is1Bac;

  // 3) Determine Stream / Specialty Keywords
  const isSGC =
    hasToken('SGC') ||
    hasToken('GC') ||
    hasSub('COMPTABLE') ||
    hasSub('GESTION COMPT') ||
    hasSub('تدبير محاسباتي') ||
    hasSub('محاسباتي');

  const isSTE =
    hasToken('STE') ||
    hasToken('STM') ||
    hasToken('TECH') ||
    hasToken('ST') ||
    hasSub('TECHNOLOG') ||
    hasSub('تكنولوج') ||
    hasSub('كهربائي') ||
    hasSub('ميكانيك');

  const isEco =
    !isSGC &&
    (hasToken('ECO') ||
      hasToken('SECO') ||
      hasToken('SCE') ||
      hasToken('SG') ||
      hasSub('ECONOM') ||
      hasSub('GESTION') ||
      hasSub('اقتصاد') ||
      hasSub('تدبير'));

  const isOriginel =
    hasToken('TCO') ||
    hasToken('ORIGINEL') ||
    hasSub('اصيل') ||
    hasSub('تعليم اصيل') ||
    hasSub('شرعي');

  const isLSH =
    hasToken('LSH') ||
    hasToken('SH') ||
    hasToken('LET') ||
    hasToken('LETTRES') ||
    hasToken('L') ||
    hasSub('اداب') ||
    hasSub('انسانيه') ||
    hasSub('علوم انسان') ||
    hasSub('LETTRES') ||
    hasSub('HUMAIN');

  const isSM =
    hasToken('SM') ||
    hasToken('SMA') ||
    hasToken('SMB') ||
    hasToken('SMF') ||
    hasSub('SC MATH') ||
    hasSub('SCIENCES MATH') ||
    hasSub('علوم رياضيه') ||
    hasSub('رياضيه');

  const isSE =
    hasToken('SE') ||
    hasToken('SEX') ||
    hasToken('SEF') ||
    hasToken('PC') ||
    hasToken('SPC') ||
    hasToken('SP') ||
    hasToken('SVT') ||
    hasToken('PCF') ||
    hasToken('SVTF') ||
    hasToken('AGRO') ||
    hasToken('SC') ||
    hasToken('EXP') ||
    hasSub('PHYSIQUE') ||
    hasSub('VIE ET TERRE') ||
    hasSub('EXPERIMENT') ||
    hasSub('S EX') ||
    hasSub('SC EX') ||
    hasSub('فيزيائي') ||
    hasSub('فيزياء') ||
    hasSub('الحياه والارض') ||
    hasSub('حياه وارض') ||
    hasSub('تجريبي') ||
    hasSub('زراعي');

  if (is2Bac) {
    if (isSGC) {
      return buildResult(rowId, rawName, className, '2BSGC_Y', isBiofHint, 'high', 'ثانية باك علوم التدبير المحاسباتي (2BAC SGC)');
    }
    if (isSTE) {
      return buildResult(rowId, rawName, className, '2BSTE_Y', isBiofHint, 'high', 'ثانية باك علوم وتكنولوجيات (2BAC STE/STM)');
    }
    if (isEco) {
      return buildResult(rowId, rawName, className, '2BECO_Y', isBiofHint, 'high', 'ثانية باك علوم اقتصادية (2BAC ÉCO)');
    }
    if (isLSH) {
      return buildResult(rowId, rawName, className, '2BLSH_Y', isBiofHint, 'high', 'ثانية باك آداب وعلوم إنسانية (2BAC LSH)');
    }
    if (isSM) {
      return buildResult(rowId, rawName, className, '2BSM_Y', isBiofHint, 'high', 'ثانية باك علوم رياضية (2BAC SM)');
    }
    if (isSE) {
      return buildResult(
        rowId,
        rawName,
        className,
        '2BSE_Y',
        isBiofHint,
        'high',
        'مسلك (PC / SVT / SE) يتبع برنامج الثانية باك علوم تجريبية (2BAC SE)'
      );
    }
    return buildResult(
      rowId,
      rawName,
      className,
      '2BSE_Y',
      isBiofHint,
      'ambiguous',
      'تم رصد السنة الثانية باكالوريا دون تحديد الشعبة (افتراضياً: علوم تجريبية — يرجى التحقق)'
    );
  }

  if (is1Bac) {
    if (isSTE) {
      return buildResult(rowId, rawName, className, '1BSTE_Y', isBiofHint, 'high', 'أولى باك علوم وتكنولوجيات (1BAC STE/STM)');
    }
    if (isEco || isSGC) {
      return buildResult(rowId, rawName, className, '1BECO_Y', isBiofHint, 'high', 'أولى باك علوم اقتصادية والتدبير (1BAC ÉCO)');
    }
    if (isLSH) {
      return buildResult(rowId, rawName, className, '1BLSH_Y', isBiofHint, 'high', 'أولى باك آداب وعلوم إنسانية (1BAC LSH)');
    }
    if (isSM) {
      return buildResult(rowId, rawName, className, '1BSM_Y', isBiofHint, 'high', 'أولى باك علوم رياضية (1BAC SM)');
    }
    if (isSE) {
      return buildResult(rowId, rawName, className, '1BSE_Y', isBiofHint, 'high', 'أولى باك علوم تجريبية (1BAC SE)');
    }
    return buildResult(
      rowId,
      rawName,
      className,
      '1BSE_Y',
      isBiofHint,
      'ambiguous',
      'تم رصد السنة الأولى باكالوريا دون تحديد الشعبة (افتراضياً: علوم تجريبية — يرجى التحقق)'
    );
  }

  if (isTC) {
    if (isOriginel) {
      return buildResult(rowId, rawName, className, 'TCO_Y', isBiofHint, 'high', 'جذع مشترك التعليم الأصيل (TCO)');
    }
    if (isSTE) {
      return buildResult(rowId, rawName, className, 'TCT_Y', isBiofHint, 'high', 'جذع مشترك تكنولوجي (TCT)');
    }
    if (isLSH) {
      return buildResult(rowId, rawName, className, 'TCLSH_Y', isBiofHint, 'high', 'جذع مشترك آداب وعلوم إنسانية (TC LSH)');
    }
    if (isSE || hasToken('S') || hasSub('علمي') || hasSub('علوم') || hasSub('SC')) {
      return buildResult(rowId, rawName, className, 'TCS_Y', isBiofHint, 'high', 'جذع مشترك علمي (TCS)');
    }
    return buildResult(
      rowId,
      rawName,
      className,
      'TCS_Y',
      isBiofHint,
      'ambiguous',
      'تم رصد الجذع المشترك دون تحديد الشعبة (افتراضياً: جذع مشترك علمي — يرجى التحقق)'
    );
  }

  // Fallback inference when only stream name is present (e.g. "PC 1", "SVT 2", "SGC 1")
  if (isSGC) {
    return buildResult(rowId, rawName, className, '2BSGC_Y', isBiofHint, 'medium', 'شعبة SGC خاصة بالثانية باكالوريا تدبير محاسباتي');
  }
  if (hasToken('PC') || hasToken('SVT') || hasSub('فيزيائي') || hasSub('الحياه والارض')) {
    return buildResult(rowId, rawName, className, '2BSE_Y', isBiofHint, 'medium', 'مسلك PC / SVT يتبع برنامج الثانية باكالوريا علوم تجريبية');
  }

  return buildResult(
    rowId,
    rawName,
    className,
    null,
    isBiofHint,
    'unknown',
    'تعذر تحديد المسلك المعتمد تلقائياً — اختر المسلك يدوياً من القائمة'
  );
}

/**
 * يقطع النص المدخل (أسطر، فواصل، فواصل منقوطة) إلى لائحة أقسام ويتعرف على مسلك كل قسم.
 */
export function parseAssignedClassesInput(rawText: string): AssignedClassRecognition[] {
  const parts = rawText
    .split(/[\n\r،,;]+/)
    .map((p) => p.trim().replace(/\s+/g, ' '))
    .filter(Boolean);

  const seen = new Set<string>();
  const uniqueParts: string[] = [];
  for (const p of parts) {
    const k = p.toLowerCase();
    if (!seen.has(k)) {
      seen.add(k);
      uniqueParts.push(p);
    }
  }

  return uniqueParts.map((part, idx) =>
    recognizeTrackFromClassName(part, `assigned-${idx}`)
  );
}
