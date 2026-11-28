import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PATTERNS } from '../lib/config';
import { exportFileName, toCsv } from '../lib/csv';
import { generateIdeas } from '../lib/generator';
import { isPolishAvailable, polishIdeas } from '../lib/polish';
import { validateRequest, type RequestError } from '../lib/request';
import type { IdeaSet, PatternId, TitleIdea } from '../lib/types';
import { filterIdeas, sortIdeas, type SortMode } from '../lib/view';
import { copyText } from './clipboard';
import { CsvFallbackDialog } from './components/CsvFallbackDialog';
import { IdeaList } from './components/IdeaList';
import { LiveRegion } from './components/LiveRegion';
import { TitleForm, TOPIC_ERROR } from './components/TitleForm';
import { Toolbar } from './components/Toolbar';
import { downloadCsv } from './download';

export type PolishStatus = 'idle' | 'loading' | 'done' | 'failed';

export interface ViewState {
  sort: SortMode;
  filter: PatternId | 'all';
  expandedId: string | null;
  polishOn: boolean;
  polishStatus: PolishStatus;
  notice: string | null;
  announcement: string;
}

export const DEFAULT_VIEW: ViewState = {
  sort: 'generated',
  filter: 'all',
  expandedId: null,
  polishOn: false,
  polishStatus: 'idle',
  notice: null,
  announcement: '',
};

const ERROR_TEXT: Record<RequestError, string> = {
  'topic-empty': TOPIC_ERROR,
  'topic-too-long': 'Keep the topic to 100 characters or fewer.',
  'keyword-too-long': 'Keep the keyword to 60 characters or fewer.',
};

const SORT_KEY = 'yt-title-idea-finder:sort';
const SORT_MODES: readonly SortMode[] = ['generated', 'score-desc', 'score-asc'];
const SORT_ANNOUNCEMENT: Record<SortMode, string> = {
  generated: 'Sorted in generated order',
  'score-desc': 'Sorted by score, high to low',
  'score-asc': 'Sorted by score, low to high',
};
/** Checked once at startup (research R9). */
const POLISH_AVAILABLE = isPolishAvailable();

const PATTERN_LABEL = Object.fromEntries(PATTERNS.map((p) => [p.id, p.label])) as Record<PatternId, string>;

/** Remembered sort (research R11). Storage can be missing or throw; invalid values are ignored. */
function readStoredSort(): SortMode {
  try {
    const v = window.localStorage.getItem(SORT_KEY);
    return SORT_MODES.includes(v as SortMode) ? (v as SortMode) : DEFAULT_VIEW.sort;
  } catch {
    return DEFAULT_VIEW.sort;
  }
}

function storeSort(sort: SortMode): void {
  try {
    window.localStorage.setItem(SORT_KEY, sort);
  } catch {
    // Ignore: remembering the sort is a convenience only.
  }
}

export function App() {
  const [view, setView] = useState<ViewState>(() => ({ ...DEFAULT_VIEW, sort: readStoredSort() }));
  const [original, setOriginal] = useState<IdeaSet | null>(null);
  const [polished, setPolished] = useState<IdeaSet | null>(null);
  const [formError, setFormError] = useState<{ text: string; nonce: number } | null>(null);
  const [announceNonce, setAnnounceNonce] = useState(0);
  const [fallbackCsv, setFallbackCsv] = useState<string | null>(null);
  const exportRef = useRef<HTMLButtonElement>(null);

  const shown = view.polishOn && polished ? polished : original;

  const visibleIdeas = useMemo(
    () => (shown ? sortIdeas(filterIdeas(shown.ideas, view.filter), view.sort) : []),
    [shown, view.filter, view.sort],
  );

  const announce = useCallback((announcement: string) => {
    setView((v) => ({ ...v, announcement }));
    setAnnounceNonce((n) => n + 1);
  }, []);

  const handleGenerate = useCallback(
    (input: { topic: string; keyword: string }) => {
      const result = validateRequest(input);
      if (!result.ok) {
        setFormError((prev) => ({ text: ERROR_TEXT[result.error], nonce: (prev?.nonce ?? 0) + 1 }));
        return;
      }
      setFormError(null);
      setOriginal(generateIdeas(result.request));
      setPolished(null);
      // Sort and filter persist; ids change, so the open panel resets.
      setView((v) => ({ ...v, expandedId: null }));
      announce('20 title ideas generated');
    },
    [announce],
  );

  // One panel open at a time; toggling the same id closes it (US2 scenario 2).
  const toggleExpanded = useCallback((id: string) => {
    setView((v) => ({ ...v, expandedId: v.expandedId === id ? null : id }));
  }, []);

  const handleSort = useCallback(
    (sort: SortMode) => {
      setView((v) => ({ ...v, sort }));
      storeSort(sort);
      announce(SORT_ANNOUNCEMENT[sort]);
    },
    [announce],
  );

  const handleFilter = useCallback(
    (filter: PatternId | 'all') => {
      setView((v) => ({ ...v, filter }));
      if (!shown) return;
      const n = filterIdeas(shown.ideas, filter).length;
      announce(filter === 'all' ? `Showing all ${n} ideas` : `Showing ${n} ${PATTERN_LABEL[filter]} ideas`);
    },
    [announce, shown],
  );

  const handleCopy = useCallback(
    async (idea: TitleIdea) => {
      const { ok } = await copyText(idea.text);
      announce(ok ? `Copied: ${idea.text}` : 'Copy failed. The title is selected so you can copy it manually.');
      return ok;
    },
    [announce],
  );

  // Run AI polish when it is on and there is no polished set for the current ideas yet.
  // A new Generate (new `original`) or toggling off aborts the in-flight request.
  useEffect(() => {
    if (!POLISH_AVAILABLE || !view.polishOn || !original || polished) return;
    const controller = new AbortController();
    setView((v) => ({ ...v, polishStatus: 'loading', notice: null }));
    void polishIdeas(original, { signal: controller.signal }).then((result) => {
      if (controller.signal.aborted) return;
      if (result.ok) {
        setPolished(result.set);
        setView((v) => ({ ...v, polishStatus: 'done' }));
        announce('AI polish applied');
      } else {
        const notice = `AI polish unavailable: ${result.message}. Showing the original ideas.`;
        setView((v) => ({ ...v, polishStatus: 'failed', polishOn: false, notice }));
        announce(notice);
      }
    });
    return () => controller.abort();
  }, [announce, original, polished, view.polishOn]);

  const handlePolish = useCallback(
    (on: boolean) => {
      if (!POLISH_AVAILABLE) return;
      // Turning off shows `original` again with no recomputation (FR-029).
      setView((v) => ({ ...v, polishOn: on, polishStatus: on ? v.polishStatus : 'idle', notice: on ? null : v.notice }));
      if (!on) announce('AI polish off. Showing the original ideas.');
    },
    [announce],
  );

  const dismissNotice = useCallback(() => setView((v) => ({ ...v, notice: null })), []);

  // Export ignores the filter but keeps the current sort (FR-021, data-model "Derived").
  const handleExport = useCallback(() => {
    if (!shown) return;
    const csv = toCsv(sortIdeas(shown.ideas, view.sort));
    const { ok } = downloadCsv(csv, exportFileName(shown.request.topicRaw));
    if (ok) announce(`Exported ${shown.ideas.length} ideas to CSV`);
    else setFallbackCsv(csv);
  }, [announce, shown, view.sort]);

  return (
    <main className="app">
      <header className="app-header">
        <h1>YouTube Title Idea Finder</h1>
        <p>Enter a topic to get 20 scored title ideas. Works offline, no account needed.</p>
      </header>
      <TitleForm onGenerate={handleGenerate} error={formError?.text ?? null} errorNonce={formError?.nonce} />
      <Toolbar
        hasResults={shown !== null}
        sort={view.sort}
        filter={view.filter}
        shownCount={visibleIdeas.length}
        totalCount={shown?.ideas.length ?? 0}
        onSortChange={handleSort}
        onFilterChange={handleFilter}
        onExport={handleExport}
        exportRef={exportRef}
        polishAvailable={POLISH_AVAILABLE}
        polishOn={view.polishOn}
        polishStatus={view.polishStatus}
        onPolishChange={handlePolish}
        notice={view.notice}
        onDismissNotice={dismissNotice}
      />
      {shown && (
        <section className="results" aria-labelledby="results-heading">
          <h2 id="results-heading" className="results-heading">
            Ideas for “{shown.request.topicRaw.trim()}”
          </h2>
          <IdeaList
            ideas={visibleIdeas}
            expandedId={view.expandedId}
            onToggle={toggleExpanded}
            onCopy={handleCopy}
            onShowAll={() => handleFilter('all')}
          />
        </section>
      )}
      <CsvFallbackDialog
        csv={fallbackCsv}
        fileName={shown ? exportFileName(shown.request.topicRaw) : 'title-ideas.csv'}
        onClose={() => setFallbackCsv(null)}
        returnFocusTo={exportRef}
      />
      <LiveRegion message={view.announcement} nonce={announceNonce} />
    </main>
  );
}
