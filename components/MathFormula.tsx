'use client';

import React, { useMemo } from 'react';
import katex from 'katex';

interface MathFormulaProps {
  latex: string;
  block?: boolean;
  className?: string;
}

export function MathFormula({ latex, block = false, className = '' }: MathFormulaProps) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(latex, {
        throwOnError: false,
        displayMode: block,
        strict: false,
      });
    } catch {
      return latex;
    }
  }, [latex, block]);

  return (
    <span
      className={`${block ? 'block my-2 overflow-x-auto py-1' : 'inline-block mx-0.5'} ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

/**
 * Renders a Polish text string that may contain inline $...$ LaTeX segments.
 */
export function MathText({ text, className = '' }: { text: string; className?: string }) {
  const parts = useMemo(() => {
    if (!text) return [];
    const tokens = text.split(/(\$[^$]+\$)/g);
    return tokens.map((token, idx) => {
      if (token.startsWith('$') && token.endsWith('$') && token.length > 2) {
        const formula = token.slice(1, -1);
        return { id: idx, isMath: true, content: formula };
      }
      return { id: idx, isMath: false, content: token };
    });
  }, [text]);

  return (
    <span className={className}>
      {parts.map((part) =>
        part.isMath ? (
          <MathFormula key={part.id} latex={part.content} />
        ) : (
          <React.Fragment key={part.id}>{part.content}</React.Fragment>
        )
      )}
    </span>
  );
}
