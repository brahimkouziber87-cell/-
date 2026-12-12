import katex from 'katex';
import React, { useMemo } from 'react';

interface MathTextProps {
  text: string;
  className?: string;
}

/**
 * Offline-first inline & display math renderer using bundled KaTeX.
 * Splits text by $$...$$ and $...$ delimiters and renders math with strict LTR isolation inside RTL Arabic prose.
 */
export const MathText: React.FC<MathTextProps> = React.memo(({ text, className }) => {
  const html = useMemo(() => {
    const escapeHtml = (s: string) =>
      s
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

    return String(text ?? '')
      .split(/(\$\$[^$]+\$\$|\$[^$]+\$)/g)
      .map((part) => {
        if (part.length > 4 && part.startsWith('$$') && part.endsWith('$$')) {
          const expr = part.slice(2, -2).trim();
          try {
            const rendered = katex.renderToString(expr, {
              displayMode: true,
              throwOnError: false,
              strict: false,
            });
            return `<span class="ltr-inline block my-1.5 overflow-x-auto">${rendered}</span>`;
          } catch {
            return `<span class="ltr-inline block font-mono text-xs">${escapeHtml(expr)}</span>`;
          }
        }
        if (part.length > 2 && part.startsWith('$') && part.endsWith('$')) {
          const expr = part.slice(1, -1);
          try {
            const rendered = katex.renderToString(expr, {
              throwOnError: false,
              strict: false,
            });
            return `<span class="ltr-inline inline-block align-baseline">${rendered}</span>`;
          } catch {
            return `<span class="ltr-inline font-mono text-xs">${escapeHtml(expr)}</span>`;
          }
        }
        return escapeHtml(part);
      })
      .join('');
  }, [text]);

  return <span className={className} dangerouslySetInnerHTML={{ __html: html }} />;
});

MathText.displayName = 'MathText';
