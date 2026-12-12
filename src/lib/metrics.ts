/** Deterministic facts about how technical an article is. Shown to the owner and handed to the AI as facts, not guesses. */
export type Metrics = { words: number; codeBlocks: number; inlineCode: number; codeShare: number; headings: number };

export function articleMetrics(md: string): Metrics {
  let codeChars = 0;
  let codeBlocks = 0;
  // Fenced blocks (``` or ~~~), closed or running to the end of the text.
  const prose = md.replace(/^(```|~~~)[^\n]*\n([\s\S]*?)(?:^\1[ \t]*$|(?![\s\S]))/gm, (_m, _f, body: string) => { codeBlocks++; codeChars += body.length; return ' '; });
  const inline = prose.match(/`[^`\n]+`/g) ?? [];
  const words = prose.replace(/`[^`\n]+`/g, ' ').trim().split(/\s+/).filter(Boolean).length;
  const total = md.length || 1;
  return {
    words,
    codeBlocks,
    inlineCode: inline.length,
    codeShare: Math.round((codeChars / total) * 100) / 100,
    headings: (prose.match(/^#{1,6}\s/gm) ?? []).length,
  };
}

export const describeMetrics = (m: Metrics) =>
  `${m.words.toLocaleString()} words of prose, ${m.codeBlocks} code block${m.codeBlocks === 1 ? '' : 's'}, ${Math.round(m.codeShare * 100)}% code, ${m.inlineCode} inline code snippet${m.inlineCode === 1 ? '' : 's'}`;
