// RFC 4180 CSV export (contracts/csv-format.md, research R7). Pure; the BOM is added by the caller.
import { COMPONENT_ORDER, PATTERNS } from './config';
import type { TitleIdea } from './types';

export const CSV_HEADER = [
  'Title',
  'Pattern',
  'Characters',
  'Curiosity',
  'Clarity',
  'Length',
  'Power Words',
  'Keyword Match',
  'Total',
] as const;

const CRLF = '\r\n';
const SLUG_MAX = 60;
const FORMULA_START = /^[=+\-@]/;
const PATTERN_LABEL = Object.fromEntries(PATTERNS.map((p) => [p.id, p.label])) as Record<string, string>;

function field(value: string): string {
  return /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

/** OWASP CSV-injection guard: neutralize leading formula characters. */
function safeText(text: string): string {
  return FORMULA_START.test(text) ? `'${text}` : text;
}

export function toCsv(ideas: readonly TitleIdea[]): string {
  const rows = ideas.map((idea) =>
    [
      safeText(idea.text),
      PATTERN_LABEL[idea.pattern] ?? idea.pattern,
      String(idea.score.characters),
      ...COMPONENT_ORDER.map((id) => String(idea.score.components[id].value)),
      String(idea.score.total),
    ]
      .map(field)
      .join(','),
  );
  return [CSV_HEADER.join(','), ...rows].map((line) => line + CRLF).join('');
}

export function exportFileName(topicRaw: string): string {
  const slug = topicRaw
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, SLUG_MAX)
    .replace(/-+$/g, '');
  return slug ? `title-ideas-${slug}.csv` : 'title-ideas.csv';
}
