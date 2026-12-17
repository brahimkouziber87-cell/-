import katex from 'katex';
import React, { useMemo } from 'react';

interface MathTextProps {
  text: string;
  className?: string;
}

const MAX_CACHE_ENTRIES = 800;
const katexExprCache = new Map<string, string>();
const mathHtmlCache = new Map<string, string>();

function setBoundedCache(cache: Map<string, string>, key: string, value: string): void {
  if (cache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey !== undefined) cache.delete(oldestKey);
  }
  cache.set(key, value);
}

function renderKatexCached(expr: string, displayMode: boolean): string {
  const key = `${displayMode ? 'D' : 'I'}:${expr}`;
  const hit = katexExprCache.get(key);
  if (hit !== undefined) return hit;
  const rendered = katex.renderToString(expr, {
    displayMode,
    throwOnError: false,
    strict: false,
  });
  setBoundedCache(katexExprCache, key, rendered);
  return rendered;
}

/**
 * Offline-first inline & display math renderer using bundled KaTeX.
 * Splits text by $$...$$ and $...$ delimiters and renders math with strict LTR isolation inside RTL Arabic prose.
 */
export const MathText: React.FC<MathTextProps> = React.memo(({ text, className }) => {
  const html = useMemo(() => {
    const source = String(text ?? '');
    const cachedFull = mathHtmlCache.get(source);
    if (cachedFull !== undefined) return cachedFull;

    const escapeHtml = (s: string) =>
      s
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

    const result = source
      .split(/(\$\$[^$]+\$\$|\$[^$]+\$)/g)
      .map((part) => {
        if (part.length > 4 && part.startsWith('$$') && part.endsWith('$$')) {
          const expr = part.slice(2, -2).trim();
          try {
            const rendered = renderKatexCached(expr, true);
            return `<span class="ltr-inline block my-1.5 overflow-x-auto">${rendered}</span>`;
          } catch {
            return `<span class="ltr-inline block font-mono text-xs">${escapeHtml(expr)}</span>`;
          }
        }
        if (part.length > 2 && part.startsWith('$') && part.endsWith('$')) {
          const expr = part.slice(1, -1);
          try {
            const rendered = renderKatexCached(expr, false);
            return `<span class="ltr-inline inline-block align-baseline">${rendered}</span>`;
          } catch {
            return `<span class="ltr-inline font-mono text-xs">${escapeHtml(expr)}</span>`;
          }
        }
        return escapeHtml(part);
      })
      .join('');

    setBoundedCache(mathHtmlCache, source, result);
    return result;
  }, [text]);

  return <span className={className} dangerouslySetInnerHTML={{ __html: html }} />;
});

MathText.displayName = 'MathText';
