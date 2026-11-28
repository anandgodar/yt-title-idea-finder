import { describe, expect, it } from 'vitest';
import { CSV_HEADER, exportFileName, toCsv } from '../../src/lib/csv';
import { generateIdeas } from '../../src/lib/generator';
import { validateRequest } from '../../src/lib/request';
import { scoreTitle } from '../../src/lib/scorer';
import type { TitleIdea, TitleRequest } from '../../src/lib/types';

function req(topic: string, keyword?: string): TitleRequest {
  const r = validateRequest({ topic, keyword });
  if (!r.ok) throw new Error(r.error);
  return r.request;
}

/** Minimal RFC 4180 parser (CRLF rows, quoted fields with doubled quotes). */
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\r' && text[i + 1] === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
      i++;
    } else field += ch;
  }
  if (field !== '' || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

function withText(idea: TitleIdea, text: string, r: TitleRequest): TitleIdea {
  return { ...idea, text, score: scoreTitle(text, r) };
}

const HEADER_LINE = 'Title,Pattern,Characters,Curiosity,Clarity,Length,Power Words,Keyword Match,Total';

describe('toCsv', () => {
  const r = req('home espresso for beginners', 'espresso machine');
  const ideas = generateIdeas(r).ideas;

  it('1. header matches byte for byte', () => {
    expect(CSV_HEADER.join(',')).toBe(HEADER_LINE);
    expect(toCsv(ideas).startsWith(`${HEADER_LINE}\r\n`)).toBe(true);
  });

  it('2. has header, 20 rows and a trailing CRLF', () => {
    const parts = toCsv(ideas).split('\r\n');
    expect(parts).toHaveLength(22);
    expect(parts[21]).toBe('');
  });

  it('3. a title with "," and \'"\' round-trips through an RFC 4180 parser', () => {
    const tricky = 'Espresso "Rules" Nobody Tells You, Explained';
    const set = [withText(ideas[0]!, tricky, r), ...ideas.slice(1)];
    const csv = toCsv(set);
    expect(csv).toContain('"Espresso ""Rules"" Nobody Tells You, Explained"');
    const rows = parseCsv(csv);
    expect(rows).toHaveLength(21);
    expect(rows[1]![0]).toBe(tricky);
    for (const row of rows) expect(row).toHaveLength(9);
  });

  it('4. é, $, & and emoji survive, and there is no BOM', () => {
    const text = 'Café Crème & Espresso Under $200 👍🏽';
    const csv = toCsv([withText(ideas[0]!, text, r)]);
    expect(csv.charCodeAt(0)).not.toBe(0xfeff);
    expect(parseCsv(csv)[1]![0]).toBe(text);
  });

  it('uses the display label, grapheme count and integer scores', () => {
    const rows = parseCsv(toCsv(ideas));
    rows.slice(1).forEach((row, i) => {
      const idea = ideas[i]!;
      const s = idea.score;
      expect(row[0]).toBe(idea.text);
      expect(['Outcome + Constraint', 'Mistake + Fix', 'Number + Method', 'Versus', 'Question']).toContain(row[1]);
      expect(row[2]).toBe(String(s.characters));
      expect(row.slice(3)).toEqual(
        [s.components.curiosity, s.components.clarity, s.components.length, s.components.powerWords, s.components.keywordMatch]
          .map((c) => String(c.value))
          .concat(String(s.total)),
      );
      for (const n of row.slice(2)) expect(n).toMatch(/^\d+$/);
    });
    expect(rows[1]![1]).toBe('Outcome + Constraint');
    expect(rows[2]![1]).toBe('Mistake + Fix');
  });

  it('keeps the order it is given', () => {
    const reversed = [...ideas].reverse();
    expect(parseCsv(toCsv(reversed)).slice(1).map((row) => row[0])).toEqual(reversed.map((i) => i.text));
  });

  it.each(['=SUM(A1)', '+1 Trick', '-5 Mistakes', '@Home Espresso'])('prefixes %j with an apostrophe', (text) => {
    const rows = parseCsv(toCsv([withText(ideas[0]!, text, r)]));
    expect(rows[1]![0]).toBe(`'${text}`);
  });
});

describe('exportFileName', () => {
  it('5. slugs accents and punctuation', () => {
    expect(exportFileName('  Café   Crème!! ')).toBe('title-ideas-cafe-creme.csv');
    expect(exportFileName('home espresso for beginners')).toBe('title-ideas-home-espresso-for-beginners.csv');
  });
  it('falls back when the slug is empty', () => {
    expect(exportFileName('🎸 $ &')).toBe('title-ideas.csv');
    expect(exportFileName('')).toBe('title-ideas.csv');
  });
  it('caps the slug at 60 characters', () => {
    const name = exportFileName('word '.repeat(30));
    const slug = name.replace(/^title-ideas-/, '').replace(/\.csv$/, '');
    expect(slug.length).toBeLessThanOrEqual(60);
    expect(slug).not.toMatch(/^-|-$/);
  });
});
