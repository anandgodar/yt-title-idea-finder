import { useId, type RefObject } from 'react';
import { PATTERNS } from '../../lib/config';
import type { PatternId } from '../../lib/types';
import type { SortMode } from '../../lib/view';
import type { PolishStatus } from '../App';

export const SORT_OPTIONS: ReadonlyArray<{ value: SortMode; label: string }> = [
  { value: 'generated', label: 'Generated order' },
  { value: 'score-desc', label: 'Score: high to low' },
  { value: 'score-asc', label: 'Score: low to high' },
];

export const POLISH_UNAVAILABLE_TEXT =
  'AI polish needs an API key configured locally. Everything else works without it.';

interface ToolbarProps {
  /** false before the first Generate: sort, filter and count are hidden and Export is disabled. */
  hasResults: boolean;
  sort: SortMode;
  filter: PatternId | 'all';
  shownCount: number;
  totalCount: number;
  onSortChange: (sort: SortMode) => void;
  onFilterChange: (filter: PatternId | 'all') => void;
  onExport: () => void;
  exportRef: RefObject<HTMLButtonElement | null>;
  polishAvailable: boolean;
  polishOn: boolean;
  polishStatus: PolishStatus;
  onPolishChange: (on: boolean) => void;
  notice: string | null;
  onDismissNotice: () => void;
}

export function Toolbar(props: ToolbarProps) {
  const {
    hasResults,
    sort,
    filter,
    shownCount,
    totalCount,
    onSortChange,
    onFilterChange,
    onExport,
    exportRef,
    polishAvailable,
    polishOn,
    polishStatus,
    onPolishChange,
    notice,
    onDismissNotice,
  } = props;
  const id = useId();
  const polishHelpId = `${id}-polish-help`;

  return (
    <div className="toolbar-wrap">
      <div className="toolbar" role="group" aria-label="Result options">
        {hasResults && (
          <>
            <div className="toolbar-field">
              <label htmlFor={`${id}-sort`}>Sort</label>
              <select id={`${id}-sort`} value={sort} onChange={(e) => onSortChange(e.target.value as SortMode)}>
                {SORT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="toolbar-field">
              <label htmlFor={`${id}-pattern`}>Pattern</label>
              <select
                id={`${id}-pattern`}
                value={filter}
                onChange={(e) => onFilterChange(e.target.value as PatternId | 'all')}
              >
                <option value="all">All patterns</option>
                {PATTERNS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
            <p className="match-count" data-testid="match-count">
              Showing {shownCount} of {totalCount}
            </p>
          </>
        )}
        <div className="toolbar-actions">
          <div className="switch-field">
            <input
              id={`${id}-polish`}
              type="checkbox"
              role="switch"
              className="switch"
              checked={polishAvailable && polishOn}
              disabled={!polishAvailable}
              aria-describedby={polishAvailable ? undefined : polishHelpId}
              onChange={(e) => onPolishChange(e.target.checked)}
            />
            <label htmlFor={`${id}-polish`}>AI polish</label>
            {polishStatus === 'loading' && (
              <span className="polish-loading">
                <span className="spinner" aria-hidden="true" /> Polishing…
              </span>
            )}
          </div>
          <button ref={exportRef} type="button" className="button" onClick={onExport} disabled={!hasResults}>
            Export CSV
          </button>
        </div>
      </div>
      {!polishAvailable && (
        <p id={polishHelpId} className="polish-help">
          {POLISH_UNAVAILABLE_TEXT}
        </p>
      )}
      {notice && (
        <div role="status" className="notice">
          <p>{notice}</p>
          <button type="button" className="button button-small" onClick={onDismissNotice}>
            Dismiss
          </button>
        </div>
      )}
    </div>
  );
}
