const BB_MAP: Record<string, string> = {
  'ℕ': 'N',
  'ℤ': 'Z',
  '𝔻': 'D',
  'ℚ': 'Q',
  'ℝ': 'R',
  'ℂ': 'C',
};

const UNICODE_MATH_MAP: Record<string, string> = {
  '≤': '\\le ',
  '≥': '\\ge ',
  '≠': '\\ne ',
  '∈': '\\in ',
  '∉': '\\notin ',
  '⊂': '\\subset ',
  '⊆': '\\subseteq ',
  '∪': '\\cup ',
  '∩': '\\cap ',
  '∅': '\\emptyset ',
  '∀': '\\forall ',
  '∃': '\\exists ',
  '⇒': '\\Rightarrow ',
  '⇔': '\\Leftrightarrow ',
  '→': '\\to ',
  '↦': '\\mapsto ',
  '∞': '\\infty ',
  '±': '\\pm ',
  '×': '\\times ',
  '÷': '\\div ',
  '·': '\\cdot ',
  '∘': '\\circ ',
  '°': '^\\circ ',
  '∆': '\\Delta ',
  'Δ': '\\Delta ',
  'π': '\\pi ',
  'θ': '\\theta ',
  'α': '\\alpha ',
  'β': '\\beta ',
  'λ': '\\lambda ',
  '√': '\\sqrt{}',
};

/**
 * Escapes plain text for LaTeX outside of $...$ / $$...$$ math blocks.
 */
export function escapePlainTex(s: unknown): string {
  return String(s ?? '')
    .replace(/[\\{}$&#^_%~]/g, (c) => {
      const m: Record<string, string> = {
        '\\': '\\textbackslash{}',
        '{': '\\{',
        '}': '\\}',
        $: '\\$',
        '&': '\\&',
        '#': '\\#',
        '^': '\\^{}',
        _: '\\_',
        '%': '\\%',
        '~': '\\~{}',
      };
      return m[c] || c;
    })
    .replace(/\r?\n/g, ' \\newline ');
}

/**
 * أوامر TeX تقرأ أو تكتب ملفات، أو تعيد تعريف أوامر، أو تنفذ أوامر النظام: لا مكان لها في صيغة رياضية.
 * صيغة مستوردة (ورقة فرض، نسخة احتياطية من مصدر آخر) قد تحملها؛ تُعرض حرفيا ولا تُنفَّذ.
 */
const UNSAFE_TEX_COMMANDS =
  /\\(input|include|InputIfFileExists|IfFileExists|openin|openout|read|readline|write|write18|immediate|closein|closeout|catcode|def|edef|gdef|xdef|let|futurelet|csname|expandafter|special|directlua|latelua|luaexec|ShellEscape|usepackage|RequirePackage|documentclass|newcommand|renewcommand|providecommand|DeclareRobustCommand|newenvironment|renewenvironment|includegraphics|verbatiminput|lstinputlisting|end\s*\{document\}|outer|jobname|pdffiledump|pdfshellescape|output|everypar|everymath|shipout)(?![A-Za-z])/g;

export function neutralizeUnsafeTex(expr: string): string {
  return expr.replace(UNSAFE_TEX_COMMANDS, (_m, name: string) => `\\backslash\\mathrm{${name.replace(/[{}\s]/g, '')}}`);
}

function normalizeMathFragment(expr: string): string {
  return neutralizeUnsafeTex(expr)
    .replace(/[ℕℤ𝔻ℚℝℂ]/gu, (ch) => `\\mathbb{${BB_MAP[ch] || ch}}`)
    .replace(/[≤≥≠∈∉⊂⊆∪∩∅∀∃⇒⇔→↦∞±×÷·∘°∆Δπθαβλ]/gu, (ch) => UNICODE_MATH_MAP[ch] || ch);
}

/**
 * Math-aware LaTeX escaper: preserves $$...$$ and $...$ math expressions untouched
 * (converting Unicode blackboard-bold / operators inside or outside math to valid AMS LaTeX),
 * while safely escaping plain-text characters (&, %, #, _, ^, {, }, \, ~) outside math delimiters.
 */
export function texifyMathAware(s: unknown): string {
  const input = String(s ?? '');
  if (!input) return '';

  return input
    .split(/(\$\$[^$]+\$\$|\$[^$]+\$)/g)
    .map((part) => {
      if (part.length > 4 && part.startsWith('$$') && part.endsWith('$$')) {
        const inner = normalizeMathFragment(part.slice(2, -2).trim());
        return `\\[${inner}\\]`;
      }
      if (part.length > 2 && part.startsWith('$') && part.endsWith('$')) {
        const inner = normalizeMathFragment(part.slice(1, -1));
        return `$${inner}$`;
      }
      // Outside math delimiters: convert Unicode math symbols to inline math, then escape plain text
      return part
        .split(/([ℕℤ𝔻ℚℝℂ≤≥≠∈∉⊂⊆∪∩∅∀∃⇒⇔∞])/gu)
        .map((chunk) => {
          if (!chunk) return '';
          if (BB_MAP[chunk]) return `$\\mathbb{${BB_MAP[chunk]}}$`;
          if (UNICODE_MATH_MAP[chunk]) return `$${UNICODE_MATH_MAP[chunk].trim()}$`;
          return escapePlainTex(chunk);
        })
        .join('');
    })
    .join('');
}

/**
 * Simple inline math-safe LaTeX conversion used inside existing macro arguments
 * (replaces $$...$$ with inline $...$ so longtable cells never break).
 */
export function texifyInlineMath(s: unknown): string {
  const input = String(s ?? '').replace(/\$\$([^$]+)\$\$/g, '$$$1$$');
  return texifyMathAware(input);
}

/**
 * Wraps French / Latin text safely for XeLaTeX polyglossia inside Arabic documents
 * while preserving $...$ math expressions cleanly.
 */
export function wrapFrenchWithMath(s: unknown): string {
  const converted = texifyInlineMath(s);
  return `\\textfrench{${converted}}`;
}
