import type { IndexedItem, ItemBadge } from '../types';

/** نوع الحصة كما يظهر في دفتر النصوص الرقمي بمنظومة «مسار» */
export type MassarSessionType =
  | 'درس نظري'
  | 'أعمال تطبيقية / حصة تمرن'
  | 'تقويم ودعم'
  | 'فرض محروس'
  | 'تصحيح فرض';

const GREEK: Record<string, string> = {
  alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', varepsilon: 'ε', epsilon: 'ε',
  theta: 'θ', lambda: 'λ', mu: 'μ', pi: 'π', rho: 'ρ', sigma: 'σ', phi: 'φ',
  omega: 'ω', Delta: 'Δ', Omega: 'Ω', Sigma: 'Σ', Pi: 'Π', Gamma: 'Γ',
};

const SYMBOLS: Record<string, string> = {
  le: '≤', leq: '≤', ge: '≥', geq: '≥', ne: '≠', neq: '≠', in: '∈', notin: '∉',
  subset: '⊂', subseteq: '⊆', cup: '∪', cap: '∩', emptyset: '∅', varnothing: '∅',
  forall: '∀', exists: '∃', Rightarrow: '⇒', Leftrightarrow: '⇔', Longleftrightarrow: '⇔',
  Longrightarrow: '⇒', rightarrow: '→', to: '→', mapsto: '↦', infty: '∞', pm: '±',
  times: '×', div: '÷', cdot: '·', circ: '∘', approx: '≈', equiv: '≡', sim: '∼',
  sum: 'Σ', prod: 'Π', int: '∫', partial: '∂', ldots: '…', dots: '…', cdots: '…',
  langle: '⟨', rangle: '⟩', neg: '¬', land: '∧', lor: '∨', perp: '⊥', parallel: '∥',
  vee: '∨', wedge: '∧', quad: ' ', qquad: '  ',
};

const BB: Record<string, string> = { N: 'ℕ', Z: 'ℤ', Q: 'ℚ', R: 'ℝ', C: 'ℂ', D: '𝔻' };
const SUP: Record<string, string> = {
  '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸',
  '9': '⁹', '+': '⁺', '-': '⁻', n: 'ⁿ', '*': '*',
};
const SUB: Record<string, string> = {
  '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈',
  '9': '₉', '+': '₊', '-': '₋', n: 'ₙ', p: 'ₚ', k: 'ₖ', i: 'ᵢ', m: 'ₘ',
};

const mapAll = (s: string, table: Record<string, string>): string | null => {
  let out = '';
  for (const ch of s) {
    if (!table[ch]) return null;
    out += table[ch];
  }
  return out;
};

/** يقرأ وسيطاً بين أقواس معقوفة ابتداء من الموضع pos (يشير إلى '{'). */
function readBraced(src: string, pos: number): { body: string; end: number } | null {
  if (src[pos] !== '{') return null;
  let depth = 0;
  for (let i = pos; i < src.length; i++) {
    if (src[i] === '{') depth++;
    else if (src[i] === '}') {
      depth--;
      if (depth === 0) return { body: src.slice(pos + 1, i), end: i + 1 };
    }
  }
  return null;
}

/** تحويل تعبير LaTeX رياضي (داخل $...$) إلى نص Unicode مقروء في خانات مسار. */
export function latexExprToUnicode(expr: string): string {
  let s = expr;

  const replaceCmd1 = (name: string, fn: (a: string) => string) => {
    let guard = 0;
    for (;;) {
      const idx = s.indexOf(`\\${name}`);
      if (idx < 0 || guard++ > 200) break;
      const arg = readBraced(s, idx + name.length + 1);
      if (!arg) {
        s = s.slice(0, idx) + s.slice(idx + name.length + 1);
        continue;
      }
      s = s.slice(0, idx) + fn(arg.body) + s.slice(arg.end);
    }
  };
  const replaceCmd2 = (name: string, fn: (a: string, b: string) => string) => {
    let guard = 0;
    for (;;) {
      const idx = s.indexOf(`\\${name}`);
      if (idx < 0 || guard++ > 200) break;
      const a = readBraced(s, idx + name.length + 1);
      const b = a ? readBraced(s, a.end) : null;
      if (!a || !b) {
        s = s.slice(0, idx) + s.slice(idx + name.length + 1);
        continue;
      }
      s = s.slice(0, idx) + fn(a.body, b.body) + s.slice(b.end);
    }
  };

  const wrap = (t: string) => (/^[\p{L}\p{N}.]+$/u.test(t) ? t : `(${t})`);
  replaceCmd2('dfrac', (a, b) => `${wrap(latexExprToUnicode(a))}/${wrap(latexExprToUnicode(b))}`);
  replaceCmd2('frac', (a, b) => `${wrap(latexExprToUnicode(a))}/${wrap(latexExprToUnicode(b))}`);
  replaceCmd1('sqrt', (a) => `√(${latexExprToUnicode(a)})`);
  replaceCmd1('vec', (a) => `${latexExprToUnicode(a)}⃗`);
  replaceCmd1('overrightarrow', (a) => `${latexExprToUnicode(a)}⃗`);
  replaceCmd1('overline', (a) => `${latexExprToUnicode(a)}̄`);
  replaceCmd1('mathbb', (a) => BB[a] || a);
  replaceCmd1('mathrm', (a) => a);
  replaceCmd1('text', (a) => a);
  replaceCmd1('textbf', (a) => a);
  replaceCmd1('mathcal', (a) => a);

  s = s.replace(/\\lim_\{([^}]*)\}/g, (_m, a) => `lim(${latexExprToUnicode(a)}) `);
  s = s.replace(/\\(?:left|right)\s*([()[\]|.])/g, (_m, d) => (d === '.' ? '' : d));
  s = s.replace(/\\([A-Za-z]+)/g, (_m, name: string) => {
    if (GREEK[name]) return GREEK[name];
    if (SYMBOLS[name]) return SYMBOLS[name];
    return name; // ln, cos, sin, exp, lim, max, min ... تبقى كما هي
  });
  s = s.replace(/\\([{}%$&#_])/g, '$1');
  s = s.replace(/\\\\/g, ' ');

  // الأسس والأدلة
  s = s.replace(/\^\{([^}]*)\}/g, (_m, a: string) => mapAll(a, SUP) ?? `^(${a})`);
  s = s.replace(/\^([A-Za-z0-9+\-])/g, (_m, a: string) => SUP[a] ?? `^${a}`);
  s = s.replace(/_\{([^}]*)\}/g, (_m, a: string) => mapAll(a, SUB) ?? `_(${a})`);
  s = s.replace(/_([A-Za-z0-9])/g, (_m, a: string) => SUB[a] ?? `_${a}`);

  return s.replace(/[{}]/g, '').replace(/[ \t]{2,}/g, ' ').trim();
}

/** يحوّل نصاً يحتوي مقاطع $...$ و$$...$$ إلى نص Unicode عادي صالح للصق في «مسار». */
export function latexTextToPlain(text: string): string {
  return String(text ?? '')
    .replace(/\$\$([^$]+)\$\$/g, (_m, e: string) => latexExprToUnicode(e))
    .replace(/\$([^$]+)\$/g, (_m, e: string) => latexExprToUnicode(e))
    .replace(/[ \t]+\n/g, '\n')
    .trim();
}

/** استنتاج نوع الحصة في «مسار» من شارات الفقرات المنجزة في الحصة. */
export function inferMassarSessionType(
  items: ReadonlyArray<Pick<IndexedItem, 'badge'>>,
  opts: { isEval?: boolean; isCorrection?: boolean; isSupport?: boolean } = {}
): MassarSessionType {
  if (opts.isEval) return 'فرض محروس';
  if (opts.isCorrection) return 'تصحيح فرض';
  if (opts.isSupport) return 'تقويم ودعم';
  if (!items.length) return 'أعمال تطبيقية / حصة تمرن';
  const theory: ItemBadge[] = ['تعريف', 'خاصية', 'مبرهنة', 'نشاط بنائي', 'تذكير', 'طريقة'];
  const theoryCount = items.filter((i) => theory.includes(i.badge)).length;
  const appCount = items.filter((i) => i.badge === 'تطبيق' || i.badge === 'TICE').length;
  return theoryCount >= appCount && theoryCount > 0
    ? 'درس نظري'
    : 'أعمال تطبيقية / حصة تمرن';
}

export interface MassarSessionCard {
  sessionType: MassarSessionType;
  content: string;
  homework: string;
  nextDate: string;
}

/** يبني الحقول الأربعة المطابقة لواجهة دفتر النصوص الرقمي بمسار. */
export function buildMassarSessionCard(args: {
  chapterTitle: string;
  items: ReadonlyArray<Pick<IndexedItem, 'badge' | 'ar'>>;
  exercises: string;
  homework: string;
  nextDateLabel?: string;
  opts?: { isEval?: boolean; isCorrection?: boolean; isSupport?: boolean };
}): MassarSessionCard {
  const lines: string[] = [];
  if (args.chapterTitle) lines.push(`الدرس: ${latexTextToPlain(args.chapterTitle)}`);
  args.items.forEach((it) => lines.push(`• [${it.badge}] ${latexTextToPlain(it.ar)}`));
  if (args.exercises.trim()) lines.push(`التمارين المنجزة: ${latexTextToPlain(args.exercises)}`);
  return {
    sessionType: inferMassarSessionType(args.items, args.opts),
    content: lines.join('\n'),
    homework: latexTextToPlain(args.homework),
    nextDate: args.nextDateLabel || '',
  };
}

export function formatMassarSessionCard(card: MassarSessionCard): string {
  return [
    `نوع الحصة: ${card.sessionType}`,
    `مضمون الحصة:\n${card.content || '—'}`,
    `العمل المطلوب: ${card.homework || '—'}`,
    card.nextDate ? `تاريخ التسليم / الحصة المقبلة: ${card.nextDate}` : '',
  ]
    .filter(Boolean)
    .join('\n\n');
}

/** مراجع التمارين الأكثر تداولاً بالمغرب. */
export const TEXTBOOK_REFS: Array<{ group: string; refs: string[] }> = [
  { group: 'عربي', refs: ['في رحاب الرياضيات', 'المفيد في الرياضيات', 'النجاح في الرياضيات'] },
  { group: 'BIOF', refs: ['Al Moufid', 'Maxi Maths', 'Étincelle', 'Dima Dima'] },
  { group: 'إشهادي', refs: ['وطني', 'جهوي'] },
];

export const MATH_SNIPPETS: Array<{ label: string; tex: string }> = [
  { label: 'x/y', tex: '\\frac{}{}' },
  { label: '√', tex: '\\sqrt{}' },
  { label: 'lim', tex: '\\lim_{x\\to }' },
  { label: '∫', tex: '\\int_{a}^{b}' },
  { label: 'uₙ₊₁', tex: 'u_{n+1}' },
  { label: 'ℝ', tex: '\\mathbb{R}' },
  { label: '⇔', tex: '\\Longleftrightarrow ' },
  { label: '≤', tex: '\\le ' },
  { label: 'vec(u)', tex: '\\vec{u}' },
  { label: '∞', tex: '\\infty' },
];

/** صياغة موحدة لمرجع تمرين: «Maxi Maths : Ex. 14, 17 p. 68». */
export function formatExerciseRef(book: string, ex: string, page: string): string {
  const exs = ex.trim();
  const p = page.trim();
  if (!exs && !p) return book;
  return `${book} : Ex. ${exs}${p ? ` p. ${p}` : ''}`.replace(/Ex\.\s*$/, '').trim();
}
