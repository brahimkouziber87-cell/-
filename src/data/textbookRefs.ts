import type { LangMode } from '../types';

export interface TrackTextbookSpec {
  ar: string;
  biof: string;
}

/**
 * الكتب المدرسية الرسمية المعتمدة في التعليم الثانوي التأهيلي بالمغرب حسب كل مسلك،
 * تُدمج تلقائياً في الوسائط الديداكتيكية ومقترح التمارين داخل الجذاذات التربوية.
 */
export const OFFICIAL_TEXTBOOKS_BY_TRACK: Record<string, TrackTextbookSpec> = {
  '2BSE': {
    ar: 'في رحاب الرياضيات / المفيد في الرياضيات (2 باك ع.ت)',
    biof: 'Al Moufid en Mathématiques / Maxi Maths (2BAC PC-SVT BIOF)',
  },
  '2BSTE': {
    ar: 'في رحاب الرياضيات / المفيد في الرياضيات (2 باك ع.ت وتكنولوجية)',
    biof: 'Al Moufid en Mathématiques / Maxi Maths (2BAC STE-STM)',
  },
  '2BSM': {
    ar: 'في رحاب الرياضيات / المفيد في الرياضيات (2 باك ع.ر)',
    biof: 'Al Moufid en Mathématiques / Maxi Maths (2BAC SM BIOF)',
  },
  '2BECO': {
    ar: 'في رحاب الرياضيات / المسار في الرياضيات (2 باك علوم اقتصادية)',
    biof: 'Al Moufid / Al Massar en Mathématiques (2BAC Sc. Éco)',
  },
  '2BSGC': {
    ar: 'في رحاب الرياضيات / المسار في الرياضيات (2 باك علوم التدبير المحاسباتي)',
    biof: 'Al Moufid / Al Massar en Mathématiques (2BAC SGC)',
  },
  '2BLSH': {
    ar: 'الواضح في الرياضيات / الجديد في الرياضيات (2 باك آداب وعلوم إنسانية)',
    biof: 'Manuel officiel de Mathématiques (2BAC LSH)',
  },
  '1BSE': {
    ar: 'المفيد في الرياضيات / في رحاب الرياضيات (1 باك ع.ت)',
    biof: 'Al Moufid / Maxi Maths (1BAC SE BIOF)',
  },
  '1BSTE': {
    ar: 'المفيد في الرياضيات / في رحاب الرياضيات (1 باك علوم وتكنولوجيات)',
    biof: 'Al Moufid / Maxi Maths (1BAC STE-STM)',
  },
  '1BSM': {
    ar: 'المفيد في الرياضيات / في رحاب الرياضيات (1 باك ع.ر)',
    biof: 'Al Moufid / Maxi Maths (1BAC SM BIOF)',
  },
  '1BECO': {
    ar: 'المسار في الرياضيات / المفيد في الرياضيات (1 باك علوم اقتصادية)',
    biof: 'Al Massar / Al Moufid (1BAC Sc. Éco)',
  },
  '1BLSH': {
    ar: 'الواضح في الرياضيات / الجديد في الرياضيات (1 باك آداب وعلوم إنسانية)',
    biof: 'Manuel officiel de Mathématiques (1BAC LSH)',
  },
  TCS: {
    ar: 'المفيد في الرياضيات / النجاح في الرياضيات (جذع مشترك علمي)',
    biof: 'Al Moufid / Ennajah / Maxi Maths (TC Scientifique BIOF)',
  },
  TCT: {
    ar: 'المفيد في الرياضيات / النجاح في الرياضيات (جذع مشترك تكنولوجي)',
    biof: 'Al Moufid / Ennajah (TC Technologique)',
  },
  TCLSH: {
    ar: 'الواضح في الرياضيات / الجديد في الرياضيات (جذع مشترك آداب)',
    biof: 'Manuel officiel de Mathématiques (TC LSH)',
  },
  TCO: {
    ar: 'الواضح في الرياضيات / الجديد في الرياضيات (جذع مشترك تعليم أصيل)',
    biof: 'Manuel officiel de Mathématiques (TC Enseignement Originel)',
  },
};

/**
 * ملاحظة: الأسماء مراجع مقترحة شائعة الاستعمال ولم تُتحقَّق من اللوائح الوزارية الرسمية لكل مسلك؛
 * لذلك يُضاف تنبيه صريح يدعو الأستاذ إلى مطابقتها مع الكتاب المعتمد بمؤسسته.
 */
export function getOfficialTextbooksForTrack(trackCode: string, lang: LangMode): string {
  const entry = OFFICIAL_TEXTBOOKS_BY_TRACK[trackCode];
  const note =
    lang === 'biof'
      ? ' — référence indicative, à aligner sur le manuel adopté par l’établissement'
      : ' — مرجع مقترح، يُطابَق مع الكتاب المعتمد بالمؤسسة';
  if (!entry) {
    return (
      (lang === 'biof' ? 'Al Moufid / Maxi Maths (Manuel officiel)' : 'الكتاب المدرسي الرسمي المعتمد') +
      note
    );
  }
  return (lang === 'biof' ? entry.biof : entry.ar) + note;
}
